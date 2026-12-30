// Keeps the answers of public catalog pages (subjects, classes, teachers, settings) in
// memory for a short time, so visitors do not wait for the same database queries again.
// Any change made through the API empties it, so edits show at once. Only for routes whose
// answer is the same for everyone: never put it on a route that depends on who is logged in.
const TTL_MS = 60 * 1000;
const MAX_ENTRIES = 200;
const entries = new Map(); // url -> { expires, body }
let version = 0;

const clear = () => {
  version += 1;
  entries.clear();
};

// Writes that never change the catalog, and happen often
const UNRELATED = /^\/api\/(students\/(videos|auth\/sign(in|out)|live-classes)|admin\/auth\/log(in|out))(\/|\?|$)/;

export const clearCatalogCacheOnWrite = (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !UNRELATED.test(req.originalUrl)) {
    res.once('finish', clear);
    res.once('close', clear);
  }
  next();
};

export const catalogCache = (req, res, next) => {
  if (req.method !== 'GET') return next();
  const key = req.originalUrl;
  const hit = entries.get(key);
  if (hit && hit.expires > Date.now()) return res.type('json').send(hit.body);

  const startedAt = version;
  const sendJson = res.json.bind(res);
  res.json = (data) => {
    if (res.statusCode !== 200) return sendJson(data);
    const body = JSON.stringify(data);
    // Not kept when something was changed while this was being read
    if (startedAt === version) {
      if (entries.size >= MAX_ENTRIES) entries.delete(entries.keys().next().value);
      entries.set(key, { expires: Date.now() + TTL_MS, body });
    }
    return res.type('json').send(body);
  };
  return next();
};
