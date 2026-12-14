// Centralized Express error handling & async wrapper middleware.

const { sendError } = require("../utils/apiResponse");

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors;

  if (err.name === "ValidationError") {
    statusCode = 400;
    const validationErrors = Object.values(err.errors || {}).map((e) => e.message);
    message = validationErrors[0] || "Validation failed.";
    errors = validationErrors;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path || "resource"}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "record";
    message = `A ${field} with this value already exists.`;
  } else if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "Uploaded file exceeds the maximum allowed size limit.";
  } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
    statusCode = 400;
    message = "Unexpected file upload field or too many files.";
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error("Backend Error:", err);
  }

  // Never leak stack traces or internal DB details in production
  if (statusCode >= 500 && process.env.NODE_ENV === "production") {
    message = "An unexpected server error occurred. Please try again later.";
    errors = undefined;
  }

  return sendError(res, { statusCode, message, errors });
};

module.exports = {
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
