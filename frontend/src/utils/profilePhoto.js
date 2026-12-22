// Turns any photo the student picks into a small JPEG data URL with the same
// shape as the photo box on the ID card.
const WIDTH = 345;
const HEIGHT = 420;
const MAX_CHARS = 56000; // the server accepts up to 60,000

export const makeProfilePhoto = async (file) => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('unreadable image'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.imageSmoothingQuality = 'high';
    const scale = Math.max(WIDTH / img.width, HEIGHT / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    // Centred, but a tall photo keeps more of its top so the head is not cut
    ctx.drawImage(img, (WIDTH - w) / 2, (HEIGHT - h) * 0.3, w, h);
    for (let quality = 0.85; quality >= 0.25; quality -= 0.15) {
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length <= MAX_CHARS) return data;
    }
    throw new Error('image too large');
  } finally {
    URL.revokeObjectURL(url);
  }
};
