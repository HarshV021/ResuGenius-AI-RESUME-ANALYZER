const requestCounts = new Map();
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT) || 100;

const rateLimiter = (req, res, next) => {
  // Skip rate limiting in development
  if (process.env.NODE_ENV === 'development') {
    return next();
  }

  const key = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  
  // Get or create request log for this IP
  if (!requestCounts.has(key)) {
    requestCounts.set(key, []);
  }
  
  const requests = requestCounts.get(key);
  
  // Remove old requests outside the time window
  const recentRequests = requests.filter(time => now - time < WINDOW_MS);
  
  // Check if limit exceeded
  if (recentRequests.length >= MAX_REQUESTS) {
    return res.status(429).json({
      message: 'Too many requests. Please try again later.',
      retryAfter: Math.ceil(WINDOW_MS / 1000) + ' seconds'
    });
  }
  
  // Add current request
  recentRequests.push(now);
  requestCounts.set(key, recentRequests);
  
  next();
};

// Cleanup old entries every hour
setInterval(() => {
  const now = Date.now();
  for (const [key, requests] of requestCounts.entries()) {
    const recentRequests = requests.filter(time => now - time < WINDOW_MS);
    if (recentRequests.length === 0) {
      requestCounts.delete(key);
    } else {
      requestCounts.set(key, recentRequests);
    }
  }
}, 60 * 60 * 1000);

export default rateLimiter;

