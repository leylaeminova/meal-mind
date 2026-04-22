'use strict';
const { checkRateLimit } = require('../services/cache');

function rateLimit(limit, windowSec = 60) {
  return async (req, res, next) => {
    if (!req.user) return next();
    const endpoint = req.path.split('/')[2] || 'global';
    const { allowed, remaining } = await checkRateLimit(req.user.id, endpoint, limit, windowSec);
    res.set('X-RateLimit-Remaining', remaining);
    if (!allowed) return res.status(429).json({ error: 'Rate limit exceeded' });
    next();
  };
}

module.exports = { rateLimit };
