const GOOGLE_HOSTS = ['drive.google.com', 'docs.google.com'];
const MAX_LINKS = 50;

const parseDriveUrl = (raw) => {
  const text = String(raw || '').trim();
  try {
    const url = new URL(/^[a-z]+:/i.test(text) ? text : `https://${text}`);
    return url.protocol === 'https:' && GOOGLE_HOSTS.includes(url.hostname) ? url.href : '';
  } catch {
    return '';
  }
};

// Google Drive links staff add to a class. Rows without a link are left out.
export const parseClassMaterials = (raw) => {
  const rows = (Array.isArray(raw) ? raw : []).filter((m) => String(m?.url || '').trim());
  if (rows.length > MAX_LINKS) return { error: `A class can have up to ${MAX_LINKS} material links.` };
  const materials = rows.map((m, i) => ({
    name: String(m.name || '').trim().slice(0, 120) || `Class Material ${i + 1}`,
    url: parseDriveUrl(m.url)
  }));
  const bad = materials.find((m) => !m.url);
  return bad
    ? { error: `The link for "${bad.name}" is not a Google Drive link. Please copy it from Google Drive again.` }
    : { materials };
};
