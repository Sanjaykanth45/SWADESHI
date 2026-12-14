// Security middleware: NoSQL injection & prototype pollution sanitization, plus scoped rate limiters.

const { rateLimit } = require("express-rate-limit");

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// Recursively strip keys starting with '$', containing '.', or prototype-pollution keys
const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".") || DANGEROUS_KEYS.has(key)) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
};

const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = sanitizeValue(req.params);
  }
  next();
};

const isTestEnv = () => process.env.NODE_ENV === "test";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: (req) => {
    // Allow explicit header-less burst tests or stricter test limit if X-Test-RateLimit is enabled
    if (isTestEnv() && req.headers["x-test-ratelimit"] !== "true") return 1000;
    return isTestEnv() ? 5 : 30;
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests to this endpoint. Please try again shortly.",
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv() ? 5000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Rate limit exceeded. Please slow down your requests.",
  },
});

module.exports = {
  sanitizeRequest,
  sanitizeValue,
  authLimiter,
  sensitiveLimiter,
  apiLimiter,
};
