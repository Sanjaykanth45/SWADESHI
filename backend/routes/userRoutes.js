// Express routes for user profile, saved artisans, and account deletion requests.

const express = require("express");
const {
  getProfile,
  updateProfile,
  uploadAvatar,
  getSavedArtisans,
  toggleSavedArtisan,
  requestAccountDeletion,
} = require("../controllers/userController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");
const { uploadPublicImage, verifyUploadedFileSignatures } = require("../middleware/uploadMiddleware");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");

const router = express.Router();

router.use(verifyJWT);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.post(
  "/avatar",
  sensitiveLimiter,
  uploadPublicImage.single("avatar"),
  verifyUploadedFileSignatures,
  uploadAvatar
);
router.get("/saved-artisans", requireRole("customer"), getSavedArtisans);
router.post("/saved-artisans/:artisanId", requireRole("customer"), toggleSavedArtisan);
router.post("/deletion-request", sensitiveLimiter, requestAccountDeletion);

module.exports = router;
