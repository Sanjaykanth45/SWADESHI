// Express routes for private artisan verification submissions & secure document access.

const express = require("express");
const {
  getMyVerification,
  uploadVerificationDocument,
  deleteVerificationDocument,
  getPrivateVerificationFile,
} = require("../controllers/verificationController");
const { verifyJWT, requireArtisan, requireRole } = require("../middleware/authMiddleware");
const {
  uploadVerificationDocument: uploadDocMiddleware,
  verifyUploadedFileSignatures,
} = require("../middleware/uploadMiddleware");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");

const router = express.Router();

router.use(verifyJWT);

router.get("/me", requireArtisan, getMyVerification);
router.post(
  "/me/documents",
  requireArtisan,
  sensitiveLimiter,
  uploadDocMiddleware.single("document"),
  verifyUploadedFileSignatures,
  uploadVerificationDocument
);
router.delete("/me/documents/:docId", requireArtisan, deleteVerificationDocument);

// Secure private document download (admin or owning artisan only)
router.get("/files/:fileName", requireRole("artisan", "admin"), getPrivateVerificationFile);

module.exports = router;
