// Basic protection that needs no extra packages.

// Safe default headers on every response
const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "same-origin");
    next();
  };
  
  // Allows `max` requests per `windowMs` from one IP address, then answers 429.
  // Used on login and register to slow down password guessing. Counts live in memory,
  // so they reset when the server restarts (fine for a single server).
  const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20, message = "Too many attempts. Please wait a few minutes and try again." } = {}) => {
    const hits = new Map(); // ip -> { count, resetAt }
  
    // Forget old entries now and then so the map cannot grow forever
    const sweep = setInterval(() => {
      const now = Date.now();
      for (const [ip, entry] of hits) if (entry.resetAt <= now) hits.delete(ip);
    }, windowMs);
    if (sweep.unref) sweep.unref();
  
    return (req, res, next) => {
      const now = Date.now();
      const ip = req.ip || "unknown";
      let entry = hits.get(ip);
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + windowMs };
        hits.set(ip, entry);
      }
      entry.count += 1;
  
      if (entry.count > max) {
        res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
        return res.status(429).json({ message });
      }
      next();
    };
  };
  
  module.exports = { securityHeaders, rateLimit };