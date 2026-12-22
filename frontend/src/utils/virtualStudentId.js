import qrcode from 'qrcode-generator';

// Draws the virtual student ID on a canvas. The same drawing is shown on the
// page and saved as the PNG, so the download always matches the screen.

export const CARD_WIDTH = 1012;
export const CARD_HEIGHT = 638;
const SCALE = 2; // drawn at double size so the download is sharp enough to print

const FONT = '"Segoe UI", "Noto Sans Sinhala", "Iskoola Pota", system-ui, sans-serif';
const GOLD = '#F5C542';
const PURPLE = '#5B21B6';
const INK = '#1E0F38';
const MUTED = '#6B5F80';

const loadImage = (src) => new Promise((resolve) => {
  if (!src) {
    resolve(null);
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous'; // without this a photo from another host blocks the download
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

const fitText = (ctx, text, maxWidth) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length && ctx.measureText(`${chars.join('')}…`).width > maxWidth) chars.pop();
  return `${chars.join('').trimEnd()}…`;
};

// Up to two lines; anything longer ends with an ellipsis
const wrapName = (ctx, name, maxWidth) => {
  const words = name.split(/\s+/).filter(Boolean);
  let first = words.shift() || '';
  while (words.length && ctx.measureText(`${first} ${words[0]}`).width <= maxWidth) first += ` ${words.shift()}`;
  const lines = [fitText(ctx, first, maxWidth)];
  if (words.length) lines.push(fitText(ctx, words.join(' '), maxWidth));
  return lines;
};

export const getInitials = (name) => String(name || '')
  .split(/\s+/).filter(Boolean).slice(0, 2)
  .map((w) => Array.from(w)[0].toUpperCase()).join('') || 'ST';

// White panel with the QR code. Modules are whole pixels so it scans cleanly.
const drawQr = (ctx, text, x, y, size) => {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const module = Math.floor((size * SCALE) / (count + 8)) / SCALE; // 4 modules of quiet space per side
  const offset = Math.round(((size - module * count) / 2) * SCALE) / SCALE;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 12);
  ctx.fill();
  ctx.strokeStyle = '#D9CDEE';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (qr.isDark(r, c)) ctx.fillRect(x + offset + c * module, y + offset + r * module, module, module);
    }
  }
};

export const drawVirtualStudentId = async (canvas, student, { photoUrl = '', logoUrl = '', defaultLogoUrl = '' } = {}) => {
  const [logo, photo] = await Promise.all([
    loadImage(logoUrl).then((img) => img || loadImage(defaultLogoUrl)),
    loadImage(photoUrl),
  ]);

  canvas.width = CARD_WIDTH * SCALE;
  canvas.height = CARD_HEIGHT * SCALE;
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'alphabetic';
  ctx.imageSmoothingQuality = 'high';
  const right = CARD_WIDTH - 48;

  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, 34);
  ctx.clip();
  ctx.fillStyle = '#FDFCFF';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Fine wave lines behind the details, like a printed ID
  ctx.strokeStyle = 'rgba(109,40,217,0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i += 1) {
    ctx.beginPath();
    for (let x = 0; x <= CARD_WIDTH; x += 8) {
      const y = 170 + i * 16 + Math.sin(x / 95 + i * 0.32) * 24;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Header
  const header = ctx.createLinearGradient(0, 0, CARD_WIDTH, 0);
  header.addColorStop(0, '#1E0F38');
  header.addColorStop(1, '#4C1D95');
  ctx.fillStyle = header;
  ctx.fillRect(0, 0, CARD_WIDTH, 136);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 136, CARD_WIDTH, 5);
  if (logo) {
    // Fitted inside the square, because an uploaded logo can be any shape
    const fit = Math.min(104 / logo.width, 104 / logo.height);
    const lw = logo.width * fit;
    const lh = logo.height * fit;
    ctx.drawImage(logo, 48 + (104 - lw) / 2, 16 + (104 - lh) / 2, lw, lh);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText('EDVORA', 174, 74);
  ctx.fillStyle = GOLD;
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('The Aura of Learning', 176, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText('STUDENT ID', right, 70);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText('Virtual card', right, 100);
  ctx.textAlign = 'left';

  // Photo, or initials when the student has no photo
  const px = 48;
  const py = 178;
  const pw = 230;
  const ph = 280;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fillStyle = '#EDE5F5';
  ctx.fill();
  ctx.clip();
  if (photo) {
    const scale = Math.max(pw / photo.width, ph / photo.height);
    const w = photo.width * scale;
    const h = photo.height * scale;
    ctx.drawImage(photo, px + (pw - w) / 2, py + (ph - h) / 2, w, h);
  } else {
    ctx.fillStyle = PURPLE;
    ctx.font = `800 92px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(getInitials(student.name), px + pw / 2, py + ph / 2 + 32);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.strokeStyle = PURPLE;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Status under the photo
  ctx.fillStyle = '#047857';
  ctx.beginPath();
  ctx.roundRect(px, 474, pw, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('ACTIVE STUDENT', px + pw / 2, 503);
  ctx.textAlign = 'left';

  // QR code
  const qrSize = 200;
  const qrX = right - qrSize;
  if (student.verifyUrl) {
    drawQr(ctx, student.verifyUrl, qrX, 178, qrSize);
    ctx.fillStyle = MUTED;
    ctx.font = `600 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Scan to verify', qrX + qrSize / 2, 405);
    ctx.textAlign = 'left';
  }

  // Name and ID number
  const tx = 310;
  const tw = (student.verifyUrl ? qrX - 28 : right) - tx;
  ctx.fillStyle = INK;
  ctx.font = `700 36px ${FONT}`;
  const lines = wrapName(ctx, student.name || 'Student', tw);
  lines.forEach((line, i) => ctx.fillText(line, tx, 212 + i * 46));
  const idTop = 212 + (lines.length - 1) * 46 + 22;
  ctx.font = '700 30px Consolas, "Courier New", monospace';
  const idText = fitText(ctx, student.studentId || '-', tw - 32);
  ctx.fillStyle = PURPLE;
  ctx.beginPath();
  ctx.roundRect(tx, idTop, ctx.measureText(idText).width + 32, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(idText, tx + 16, idTop + 34);

  // Details. Phone, address, NIC and birthday stay off the card because
  // students may share the picture.
  const since = student.approvedAt || student.createdAt;
  const details = [
    ['GRADE', student.grade],
    ['STREAM', student.stream],
    ['MEMBER SINCE', since ? new Date(since).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : ''],
    ['SCHOOL', student.school],
  ].filter(([, value]) => value);
  const colWidth = (tw - 20) / 2;
  let column = 0;
  let y = 378;
  details.forEach(([label, value]) => {
    const wide = label === 'SCHOOL'; // school names are long, so they get the full row
    if (wide && column) {
      column = 0;
      y += 68;
    }
    const x = tx + column * (colWidth + 20);
    ctx.fillStyle = MUTED;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(label, x, y);
    ctx.fillStyle = INK;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText(fitText(ctx, String(value), wide ? right - tx : colWidth), x, y + 29);
    column = wide ? 2 : column + 1;
    if (column > 1) {
      column = 0;
      y += 68;
    }
  });

  // Footer
  ctx.fillStyle = header;
  ctx.fillRect(0, CARD_HEIGHT - 58, CARD_WIDTH, 58);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('edvora.lk', 48, CARD_HEIGHT - 22);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `500 18px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('Valid while the student is active on Edvora', right, CARD_HEIGHT - 22);
  ctx.textAlign = 'left';
};
