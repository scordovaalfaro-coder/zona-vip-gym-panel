// Limitador simple en memoria para el login: frena ataques de fuerza bruta
// sin añadir dependencias. Suficiente para una sola instancia del servidor.
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 10 } = {}) {
  const hits = new Map();

  return function rateLimit(req, res, next) {
    const key = req.ip;
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retrySeconds = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retrySeconds));
      return res.status(429).json({ error: 'Demasiados intentos. Intenta de nuevo en unos minutos.' });
    }
    next();
  };
}

module.exports = { createRateLimiter };
