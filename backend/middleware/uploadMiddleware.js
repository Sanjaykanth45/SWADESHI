// Secure Multer file upload validation with MIME, extension, size, and magic-byte verification.

const path = require("path");
const multer = require("multer");
const { AppError } = require("../utils/apiResponse");

const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const ALLOWED_DOC_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_DOC_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

const hasValidMagicBytes = (buffer, mimetype) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  if (mimetype === "image/jpeg" || mimetype === "image/jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimetype === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }
  if (mimetype === "application/pdf") {
    return buffer.toString("ascii", 0, 4) === "%PDF";
  }
  return false;
};

const createFileFilter = (allowedMime, allowedExt, label) => {
  return (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!allowedMime.has(file.mimetype) || !allowedExt.has(ext)) {
      return cb(
        new AppError(
          `Invalid ${label} file format. Allowed formats: ${Array.from(allowedExt).join(", ")}`,
          400
        )
      );
    }
    return cb(null, true);
  };
};

// Middleware run after multer parses buffers into memory to verify magic bytes
const verifyUploadedFileSignatures = (req, _res, next) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) files.push(...req.files);
  else if (req.files && typeof req.files === "object") {
    Object.values(req.files).forEach((arr) => {
      if (Array.isArray(arr)) files.push(...arr);
    });
  }

  for (const f of files) {
    if (!hasValidMagicBytes(f.buffer, f.mimetype)) {
      return next(
        new AppError(
          `File "${f.originalname}" failed content signature verification.`,
          400
        )
      );
    }
  }
  return next();
};

const uploadPublicImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 6,
  },
  fileFilter: createFileFilter(ALLOWED_IMAGE_MIME, ALLOWED_IMAGE_EXT, "image"),
});

const uploadVerificationDocument = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
    files: 5,
  },
  fileFilter: createFileFilter(ALLOWED_DOC_MIME, ALLOWED_DOC_EXT, "verification document"),
});

module.exports = {
  uploadPublicImage,
  uploadVerificationDocument,
  verifyUploadedFileSignatures,
  hasValidMagicBytes,
};
