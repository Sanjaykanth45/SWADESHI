// Authenticated image upload endpoint for product & artisan media.

const express = require("express");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");
const { uploadPublicImage, verifyUploadedFileSignatures } = require("../middleware/uploadMiddleware");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");
const { uploadBuffer } = require("../config/cloudinary");
const { sendSuccess, AppError } = require("../utils/apiResponse");

const router = express.Router();

router.post(
  "/images",
  verifyJWT,
  requireRole("artisan", "admin"),
  sensitiveLimiter,
  uploadPublicImage.array("images", 6),
  verifyUploadedFileSignatures,
  async (req, res, next) => {
    try {
      const files = req.files || [];
      if (files.length === 0) {
        return next(new AppError("Please select at least one image file to upload.", 400));
      }

      const folder = req.body.folder === "artisans" ? "swadeshi/artisans" : "swadeshi/products";
      const uploaded = await Promise.all(
        files.map((file) =>
          uploadBuffer(file.buffer, {
            folder,
            originalName: file.originalname,
            isPrivate: false,
          })
        )
      );

      return sendSuccess(res, {
        statusCode: 201,
        message: "Images uploaded successfully.",
        data: uploaded,
      });
    } catch (error) {
      return next(error);
    }
  }
);

module.exports = router;
