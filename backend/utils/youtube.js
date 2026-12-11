// Helpers for YouTube-hosted lesson videos.

const ID_RE = /^[a-zA-Z0-9_-]{11}$/;

// Accepts a YouTube URL (watch, youtu.be, embed, shorts, live) or a bare
// 11-character video id and returns the id, or '' if it is not valid.
export const extractYouTubeId = (input = '') => {
  const str = String(input || '').trim();
  if (!str) return '';
  if (ID_RE.test(str)) return str;
  try {
    const u = new URL(str);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0] || '';
      return ID_RE.test(id) ? id : '';
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = u.searchParams.get('v');
      if (v && ID_RE.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => ['embed', 'shorts', 'live', 'v'].includes(p));
      if (idx !== -1 && ID_RE.test(parts[idx + 1] || '')) return parts[idx + 1];
    }
  } catch {
    // not a URL
  }
  return '';
};

export const youTubeThumbnailUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
