// Authentication, role-based authorization, and object ownership middleware.

const User = require("../models/User");
const Artisan = require("../models/Artisan");
const { verifyAccessToken } = require("../utils/generateToken");
const { AppError } = require("../utils/apiResponse");

const extractToken = (req) => {
  // Primary: HttpOnly cookie
  if (req.cookies && typeof req.cookies.accessToken === "string" && req.cookies.accessToken.trim()) {
    return req.cookies.accessToken.trim();
  }

  // Secondary: Authorization Bearer header (for API clients & automated tests)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && token !== "null" && token !== "undefined") {
      return token;
    }
  }

  return null;
};

const verifyJWT = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError("Authentication required. Please sign in.", 401));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      const msg =
        err?.name === "TokenExpiredError"
          ? "Session expired. Please sign in again."
          : "Invalid authentication token.";
      return next(new AppError(msg, 401));
    }

    const user = await User.findById(decoded.id).select(
      "-password -refreshTokens -passwordResetToken -passwordResetExpires -emailVerificationToken -emailVerificationExpires"
    );

    if (!user) {
      return next(new AppError("Account no longer exists.", 401));
    }

    if (!user.isActive) {
      return next(new AppError("Your account has been deactivated. Contact support.", 403));
    }

    if (user.isSuspended) {
      return next(
        new AppError(
          `Your account is suspended${user.suspensionReason ? `: ${user.suspensionReason}` : "."}`,
          403
        )
      );
    }

    req.user = user;

    if (user.accountType === "artisan") {
      const artisan = await Artisan.findOne({ user: user._id });
      req.artisan = artisan || null;
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

const optionalAuth = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select(
      "-password -refreshTokens -passwordResetToken -passwordResetExpires -emailVerificationToken -emailVerificationExpires"
    );

    if (user && user.isActive && !user.isSuspended) {
      req.user = user;
      if (user.accountType === "artisan") {
        req.artisan = (await Artisan.findOne({ user: user._id })) || null;
      }
    }
  } catch {
    // Ignore invalid optional token for public routes
  }
  return next();
};

const requireRole = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }

    if (!allowedRoles.includes(req.user.accountType)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }

    return next();
  };
};

const requireAdmin = requireRole("admin");
const requireArtisan = requireRole("artisan");

// Reusable object-level ownership guard: resolver(req) -> { ownerUserId, allowAdmin }
const requireOwnership = (resolver) => {
  return async (req, _res, next) => {
    try {
      if (!req.user) {
        return next(new AppError("Authentication required.", 401));
      }

      const result = await resolver(req);
      if (!result) {
        return next(new AppError("Requested resource not found.", 404));
      }

      const { ownerUserId, allowAdmin = true, resource } = result;
      if (allowAdmin && req.user.accountType === "admin") {
        if (resource) req.ownedResource = resource;
        return next();
      }

      if (!ownerUserId || String(ownerUserId) !== String(req.user._id)) {
        return next(new AppError("Access denied. You do not own this resource.", 403));
      }

      if (resource) req.ownedResource = resource;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};

module.exports = {
  verifyJWT,
  requireAuth: verifyJWT,
  protect: verifyJWT,
  optionalAuth,
  requireRole,
  authorize: requireRole,
  requireAdmin,
  requireArtisan,
  requireOwnership,
  extractToken,
};
