// JWT access/refresh token generation, verification, validation, and HttpOnly cookie helpers.

const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const WEAK_SECRET_PATTERNS = [
  /replace_with/i,
  /your_jwt_secret/i,
  /change_to/i,
  /example/i,
  /changeme/i,
  /^dev[-_]?secret/i,
];

const validateJwtSecretValue = (secret, name) => {
  if (!secret || typeof secret !== "string") {
    throw new Error(`${name} is missing in environment configuration.`);
  }
  if (secret.length < 32) {
    throw new Error(`${name} must be at least 32 characters long.`);
  }
  if (process.env.NODE_ENV === "production") {
    for (const pattern of WEAK_SECRET_PATTERNS) {
      if (pattern.test(secret)) {
        throw new Error(`${name} appears to be a placeholder or predictable value.`);
      }
    }
    if (/swadeshi/i.test(secret)) {
      throw new Error(`${name} must not contain predictable application identifiers in production.`);
    }
  }
};

const validateSecurityEnv = () => {
  validateJwtSecretValue(process.env.JWT_SECRET, "JWT_SECRET");

  if (process.env.NODE_ENV === "production") {
    validateJwtSecretValue(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET");
    if (process.env.JWT_REFRESH_SECRET === process.env.JWT_SECRET) {
      throw new Error("JWT_REFRESH_SECRET must be distinct from JWT_SECRET in production.");
    }
    const corsOrigin = (process.env.CORS_ORIGIN || "").trim();
    if (!corsOrigin || corsOrigin === "*") {
      throw new Error("CORS_ORIGIN must specify explicit allowed origin(s) in production.");
    }
  } else if (process.env.JWT_REFRESH_SECRET) {
    validateJwtSecretValue(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET");
  }
};

const getAccessSecret = () => {
  validateJwtSecretValue(process.env.JWT_SECRET, "JWT_SECRET");
  return process.env.JWT_SECRET;
};

const getRefreshSecret = () => {
  if (process.env.JWT_REFRESH_SECRET) {
    validateJwtSecretValue(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET");
    return process.env.JWT_REFRESH_SECRET;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_REFRESH_SECRET is required in production.");
  }
  // Domain-separated HKDF-like HMAC from validated strong JWT_SECRET when optional refresh secret is omitted in local dev/test
  return crypto
    .createHmac("sha256", getAccessSecret())
    .update("swadeshi-refresh-token-domain-v1")
    .digest("hex");
};

const generateAccessToken = (user) => {
  const userId = user._id ? user._id.toString() : String(user.id || user);
  const role = user.accountType || user.role || "customer";

  return jwt.sign(
    {
      id: userId,
      role,
      type: "access",
    },
    getAccessSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );
};

const generateRefreshToken = (user) => {
  const userId = user._id ? user._id.toString() : String(user.id || user);
  const tokenId = crypto.randomBytes(16).toString("hex");

  return jwt.sign(
    {
      id: userId,
      jti: tokenId,
      type: "refresh",
    },
    getRefreshSecret(),
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
    }
  );
};

const verifyAccessToken = (token) => {
  const decoded = jwt.verify(token, getAccessSecret());
  if (!decoded || decoded.type !== "access" || !decoded.id) {
    throw new Error("Invalid access token payload.");
  }
  return decoded;
};

const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, getRefreshSecret());
  if (!decoded || decoded.type !== "refresh" || !decoded.id) {
    throw new Error("Invalid refresh token payload.");
  }
  return decoded;
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
};

const getCookieOptions = (maxAgeMs) => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: maxAgeMs,
    path: "/",
  };
};

const setAuthCookies = (res, accessToken, refreshToken, { rememberMe = true } = {}) => {
  res.cookie("accessToken", accessToken, getCookieOptions(24 * 60 * 60 * 1000));
  if (refreshToken) {
    const refreshMaxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    res.cookie("refreshToken", refreshToken, getCookieOptions(refreshMaxAge));
  }
};

const clearAuthCookies = (res) => {
  const isProd = process.env.NODE_ENV === "production";
  const clearOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
  res.clearCookie("accessToken", clearOpts);
  res.clearCookie("refreshToken", clearOpts);
};

module.exports = {
  validateSecurityEnv,
  generateToken: generateAccessToken,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
};
