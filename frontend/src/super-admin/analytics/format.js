export const num = (v) => Number(v || 0).toLocaleString('en-US');
export const money = (v) => `LKR ${num(Math.round(Number(v) || 0))}`;
export const percent = (v) => (v === null || v === undefined ? '—' : `${v}%`);

export const compact = (v) => {
  const n = Number(v) || 0;
  const short = (x) => String(Math.round(x * 10) / 10);
  if (n >= 1e6) return `${short(n / 1e6)}M`;
  if (n >= 1e4) return `${short(n / 1e3)}K`;
  return num(Math.round(n * 10) / 10);
};

export const watchTime = (seconds) => {
  const minutes = Math.round((Number(seconds) || 0) / 60);
  return minutes >= 60 ? `${num(Math.floor(minutes / 60))}h ${minutes % 60}m` : `${minutes}m`;
};

const show = (d, options) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo', ...options });
export const date = (d) => (d ? show(d, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

// "2026-12-31" or "2026-12", as sent by the server
export const keyLabel = (key, long = false) => {
  const [y, m, d] = key.split('-').map(Number);
  const at = Date.UTC(y, m - 1, d || 1);
  if (d) return show(at, { day: 'numeric', month: 'short', ...(long ? { year: 'numeric' } : {}) });
  return show(at, { month: long ? 'long' : 'short', year: long ? 'numeric' : '2-digit' });
};

// Text typed by students must not run as a formula when the file is opened in Excel
const csvCell = (v) => {
  const text = String(v ?? '');
  const safe = typeof v === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const downloadCsv = (name, columns, rows) => {
  const lines = [columns.map((c) => c.label), ...rows.map((r) => columns.map((c) => (c.csv ? c.csv(r) : c.value(r))))];
  const blob = new Blob([`\uFEFF${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
