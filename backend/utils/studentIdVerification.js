import crypto from 'crypto';

// The QR code on a virtual student ID opens /verify/<code>. The code is the
// student's record id plus a signature, so it cannot be made up from a
// Student ID number. Same secret order as the video tokens. Changing the
// secret stops the QR codes on cards that were already downloaded.
const SIGNATURE_LENGTH = 16;

const sign = (id) => {
  const secret = process.env.VIDEO_TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret) return '';
  return crypto.createHmac('sha256', secret).update(`student-id-card:${id}`).digest('base64url').slice(0, SIGNATURE_LENGTH);
};

// '' when the server has no secret: the card is then shown without a QR code
export const studentVerifyUrl = (id) => {
  const signature = sign(String(id));
  if (!signature) return '';
  const base = (process.env.FRONTEND_URL || 'https://edvora.lk').replace(/\/+$/, '');
  return `${base}/verify/${id}${signature}`;
};

// Returns the student's record id, or '' when the code is not genuine
export const readVerifyCode = (code) => {
  const match = String(code || '').match(/^([a-f0-9]{24})([\w-]{16})$/);
  if (!match) return '';
  const expected = sign(match[1]);
  if (!expected) return '';
  return crypto.timingSafeEqual(Buffer.from(match[2]), Buffer.from(expected)) ? match[1] : '';
};
