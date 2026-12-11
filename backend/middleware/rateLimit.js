// Small in-memory sliding-window rate limiter (no extra dependency).
// Fine for a single Node process (Hostinger single app). If you ever run
// several instances, move this to Redis.

const buckets = new Map();

// Periodically drop empty buckets so memory stays bounded.
setInterval(() => {
  const now = Date.now();
  for (const [key, hits] of buckets) {
    while (hits.length && hits[0] <= now - 60 * 60 * 1000) hits.shift();
    if (!hits.length) buckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

/**
 * @param {object} opts
 * @param {string} opts.name       bucket name (e.g. 'video-session')
 * @param {number} opts.windowMs   window length
 * @param {number} opts.max        max hits per window
 * @param {(req) => string} opts.key  identity (defaults to student/user id, then IP)
 */
export const rateLimit = ({ name, windowMs, max, key }) => (req, res, next) => {
  const id = (key && key(req))
    || (req.student && String(req.student._id))
    || (req.user && String(req.user._id))
    || req.ip;
  const bucketKey = `${name}:${id}`;
  const now = Date.now();
  let hits = buckets.get(bucketKey);
  if (!hits) {
    hits = [];
    buckets.set(bucketKey, hits);
  }
  while (hits.length && hits[0] <= now - windowMs) hits.shift();
  if (hits.length >= max) {
    const retryAfter = Math.ceil((hits[0] + windowMs - now) / 1000);
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({
      success: false,
      code: 'RATE_LIMITED',
      message: 'Too many video requests. Please wait a moment and try again.',
      retryAfter
    });
  }
  hits.push(now);
  next();
};
