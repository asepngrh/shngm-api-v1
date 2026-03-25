const rateLimitMap = new Map();

/**
 * Simple in-memory rate limiter
 * @param {number} maxRequests - max request per window
 * @param {number} windowMs - window dalam milidetik
 */
function rateLimiter(maxRequests = 60, windowMs = 60 * 1000) {
  return (req, res, next) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const now = Date.now();

    if (!rateLimitMap.has(ip)) {
      rateLimitMap.set(ip, { count: 1, start: now });
      return next();
    }

    const entry = rateLimitMap.get(ip);

    // Reset jika window sudah lewat
    if (now - entry.start > windowMs) {
      rateLimitMap.set(ip, { count: 1, start: now });
      return next();
    }

    if (entry.count >= maxRequests) {
      const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
      res.setHeader("Retry-After", retryAfter);
      return res.status(429).json({
        status: "error",
        message: `Too Many Requests. Coba lagi dalam ${retryAfter} detik.`,
        retryAfter,
      });
    }

    entry.count++;
    next();
  };
}

// Bersihkan map secara berkala (setiap 5 menit)
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap.entries()) {
    if (now - entry.start > 5 * 60 * 1000) {
      rateLimitMap.delete(ip);
    }
  }
}, 5 * 60 * 1000);

module.exports = rateLimiter;
