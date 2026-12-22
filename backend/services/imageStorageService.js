import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { uploadToS3 } from './s3Service.js';

// Images are kept in Cloudinary and the database stores only their address, so a
// redeploy (which clears backend/uploads) cannot lose them. Without the CLOUDINARY_*
// variables everything falls back to the old storage.

const SLIPS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads', 'slips');
const SLIP_REF = /^cloudinary:(image|raw)\/(.+)$/;
const LOCAL_SLIP_REF = /^slip-file:([\w.-]+)$/;
const DELIVERY = 'c_limit,w_1200/f_auto,q_auto'; // the frontend swaps the width (utils/imageUtils.js)

export class UploadError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
};

const upload = (buffer, options) => new Promise((resolve, reject) => {
  cloudinary.uploader.upload_stream({ timeout: 60000, ...options }, (error, result) => {
    if (!error) return resolve(result);
    console.error('Cloudinary upload failed:', error.http_code || '', error.message);
    // Never fall back to the server folder here: the file would vanish at the next redeploy
    return reject(error.http_code === 400
      ? new UploadError('This image could not be used. Please choose a JPG or PNG under 10 MB.', 400)
      : new UploadError('The file could not be saved right now. Please try again.', 502));
  }).end(buffer);
});

/** Saves an image anyone may see (teacher photo, class cover) and returns its optimized URL. */
export const saveImage = async (file) => {
  if (!isCloudinaryConfigured() || !String(file.mimetype).startsWith('image/')) {
    return uploadToS3(file.buffer, file.originalname, file.mimetype);
  }
  const result = await upload(file.buffer, {
    folder: 'edvora/images',
    transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto:good' }],
  });
  return result.secure_url.replace('/image/upload/', `/image/upload/${DELIVERY}/`);
};

/** Removes an image saved by saveImage. Other addresses are left alone. */
export const deleteImage = async (url) => {
  const publicId = String(url || '').match(/^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/.*?(edvora\/images\/\w+)/);
  if (!publicId || !isCloudinaryConfigured() || publicId[1] !== process.env.CLOUDINARY_CLOUD_NAME) return;
  try {
    await cloudinary.uploader.destroy(publicId[2], { invalidate: true });
  } catch (error) {
    console.error('Old image could not be removed:', error.message);
  }
};

/**
 * Saves a payment slip privately and returns the reference to store. The reference is not
 * a link: slips can only be read through readSlip, behind a login.
 */
export const saveSlip = async (file) => {
  const isPdf = file.mimetype === 'application/pdf';
  if (isPdf && !file.buffer.subarray(0, 1024).includes('%PDF-')) {
    throw new UploadError('This PDF could not be read. Please attach the slip again.', 400);
  }
  if (!isCloudinaryConfigured()) {
    fs.mkdirSync(SLIPS_DIR, { recursive: true });
    const extension = isPdf ? '.pdf' : (path.extname(file.originalname || '').match(/^\.(jpe?g|png|webp)$/i)?.[0].toLowerCase());
    if (!extension) throw new UploadError('Please attach the slip as a JPG, PNG, WEBP or PDF file.', 400);
    const name = `${crypto.randomUUID()}${extension}`;
    fs.writeFileSync(path.join(SLIPS_DIR, name), file.buffer);
    return `slip-file:${name}`;
  }
  if (isPdf) {
    const result = await upload(file.buffer, {
      resource_type: 'raw',
      type: 'authenticated',
      public_id: `edvora/slips/${crypto.randomUUID()}.pdf`,
    });
    return `cloudinary:raw/${result.public_id}`;
  }
  const result = await upload(file.buffer, {
    type: 'authenticated',
    folder: 'edvora/slips',
    format: 'jpg',
    transformation: [{ width: 1800, height: 2400, crop: 'limit', quality: 'auto:good' }],
  });
  return `cloudinary:image/${result.public_id}`;
};

const TYPES = { '.pdf': 'application/pdf', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg' };
const missing = () => new UploadError('This slip file is no longer on the server. Please ask the student to upload it again.', 404);

/** Reads a slip for someone already allowed to see it. */
export const readSlip = async (slipUrl) => {
  const stored = String(slipUrl || '');

  const ref = stored.match(SLIP_REF);
  if (ref) {
    if (!isCloudinaryConfigured()) throw new UploadError('Slip storage is not set up on the server.', 503);
    const isPdf = ref[1] === 'raw';
    const url = cloudinary.utils.private_download_url(ref[2], isPdf ? '' : 'jpg', {
      resource_type: ref[1],
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (response.status === 404) throw missing();
    if (!response.ok) throw new UploadError('The slip could not be opened right now. Please try again.', 502);
    return { buffer: Buffer.from(await response.arrayBuffer()), contentType: isPdf ? 'application/pdf' : 'image/jpeg' };
  }

  // Slips saved before Cloudinary, or while it is not set up
  if (/^https:\/\/[^/]+\.amazonaws\.com\//.test(stored)) {
    const response = await fetch(stored, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw missing();
    const type = TYPES[path.extname(new URL(stored).pathname).toLowerCase()];
    if (!type) throw missing();
    return { buffer: Buffer.from(await response.arrayBuffer()), contentType: type };
  }
  const local = stored.match(LOCAL_SLIP_REF);
  const file = local ? path.join(SLIPS_DIR, local[1]) : path.join(SLIPS_DIR, '..', path.basename(stored));
  const contentType = TYPES[path.extname(file).toLowerCase()];
  if (!contentType || !fs.existsSync(file)) throw missing();
  return { buffer: fs.readFileSync(file), contentType };
};
