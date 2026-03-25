const NodeCache = require("node-cache");

// TTL dalam detik
const TTL = {
  terbaru: 5 * 60,    // 5 menit
  populer: 15 * 60,   // 15 menit
  search: 10 * 60,    // 10 menit
  detail: 30 * 60,    // 30 menit
  chapter: 60 * 60,   // 1 jam
  genre: 60 * 60,     // 1 jam
};

const cache = new NodeCache({ stdTTL: 300, checkperiod: 120 });

/**
 * Middleware cache untuk Express
 * @param {string} type - jenis cache (terbaru, detail, dll)
 * @param {Function} keyFn - function(req) => string kunci unik
 */
function cacheMiddleware(type, keyFn) {
  return (req, res, next) => {
    const key = keyFn(req);
    const cached = cache.get(key);

    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    // Patch res.json untuk menyimpan ke cache
    const originalJson = res.json.bind(res);
    res.json = (data) => {
      if (data.status === "success") {
        cache.set(key, data, TTL[type] || 300);
      }
      return originalJson(data);
    };

    next();
  };
}

/**
 * Invalidate semua cache
 */
function clearCache() {
  cache.flushAll();
}

/**
 * Stats cache
 */
function cacheStats() {
  return cache.getStats();
}

module.exports = { cacheMiddleware, clearCache, cacheStats };
