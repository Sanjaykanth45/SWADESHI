// Cloudinary image & private document storage configuration with local secure fallback.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cloudinary = require("cloudinary").v2;

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      !process.env.CLOUDINARY_CLOUD_NAME.includes("your_") &&
      !process.env.CLOUDINARY_API_KEY.includes("your_")
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const PUBLIC_UPLOAD_DIR = path.join(__dirname, "..", "uploads", "public");
const PRIVATE_UPLOAD_DIR = path.join(__dirname, "..", "uploads", "private");

fs.mkdirSync(PUBLIC_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });

const uploadBuffer = async (buffer, { folder = "swadeshi/products", originalName = "file.jpg", isPrivate = false, resourceType = "image" } = {}) => {
  if (isCloudinaryConfigured()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          type: isPrivate ? "authenticated" : "upload",
          transformation:
            !isPrivate && resourceType === "image"
              ? [{ quality: "auto", fetch_format: "auto" }]
              : undefined,
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            storage: "cloudinary",
            isPrivate,
          });
        }
      );
      stream.end(buffer);
    });
  }

  // Local storage fallback (public files served at /uploads/public, private files never exposed statically)
  const ext = path.extname(originalName).toLowerCase() || ".bin";
  const safeFileName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
  const targetDir = isPrivate ? PRIVATE_UPLOAD_DIR : PUBLIC_UPLOAD_DIR;
  const fullPath = path.join(targetDir, safeFileName);
  await fs.promises.writeFile(fullPath, buffer);

  return {
    url: isPrivate ? `/api/v1/verifications/files/${safeFileName}` : `/uploads/public/${safeFileName}`,
    publicId: safeFileName,
    storage: "local",
    isPrivate,
  };
};

const deleteAsset = async (publicId, { storage = "cloudinary", isPrivate = false, resourceType = "image" } = {}) => {
  if (!publicId) return;

  try {
    if (storage === "cloudinary" && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type: isPrivate ? "authenticated" : "upload",
      });
      return;
    }

    const baseDir = isPrivate ? PRIVATE_UPLOAD_DIR : PUBLIC_UPLOAD_DIR;
    const targetPath = path.join(baseDir, path.basename(publicId));
    if (fs.existsSync(targetPath)) {
      await fs.promises.unlink(targetPath);
    }
  } catch (error) {
    console.error("Failed to cleanup asset:", publicId, error.message);
  }
};

const getSignedPrivateUrl = (publicId, resourceType = "image") => {
  if (!publicId) return null;
  if (isCloudinaryConfigured()) {
    return cloudinary.url(publicId, {
      type: "authenticated",
      resource_type: resourceType,
      sign_url: true,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
  }
  return null;
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadBuffer,
  deleteAsset,
  getSignedPrivateUrl,
  PUBLIC_UPLOAD_DIR,
  PRIVATE_UPLOAD_DIR,
};
