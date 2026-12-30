// fetch() for loading data: gives up on a request that gets no answer and tries it once more,
// so a page never waits forever on one lost request. Only GET requests are tried again;
// anything that saves data is sent once, as before.
const TIMEOUT_MS = 20000;
const RETRY_DELAY_MS = 800;
const RETRY_STATUSES = [502, 503, 504];

const fetchOnce = async (url, options) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

export const resilientFetch = async (url, options = {}) => {
  if ((options.method || 'GET').toUpperCase() !== 'GET' || options.signal) return fetch(url, options);
  try {
    const res = await fetchOnce(url, options);
    if (!RETRY_STATUSES.includes(res.status)) return res;
  } catch {
    // no answer: try again below
  }
  await new Promise((resolve) => { setTimeout(resolve, RETRY_DELAY_MS); });
  return fetchOnce(url, options);
};
