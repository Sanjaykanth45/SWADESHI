// Standardized API response helpers and custom operational error class.

class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const buildPagination = ({ page = 1, limit = 12, total = 0 }) => {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 12));
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  return {
    page: safePage,
    limit: safeLimit,
    total,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
};

const sendSuccess = (
  res,
  { statusCode = 200, message = "Success", data = null, pagination = undefined } = {}
) => {
  const payload = {
    success: true,
    message,
    data,
  };

  if (pagination !== undefined) {
    payload.pagination = pagination;
  }

  return res.status(statusCode).json(payload);
};

const sendError = (
  res,
  { statusCode = 500, message = "Internal server error", errors = undefined } = {}
) => {
  const payload = {
    success: false,
    message,
  };

  if (errors !== undefined && errors !== null) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
};

module.exports = {
  AppError,
  buildPagination,
  sendSuccess,
  sendError,
};
