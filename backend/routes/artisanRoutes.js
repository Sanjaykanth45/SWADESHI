// Express routes for public artisan discovery and private artisan seller portal.

const express = require("express");
const {
  getArtisans,
  getRegionalCraftSummary,
  getArtisanProfilePublic,
  getArtisanDashboard,
  getMyArtisanProfile,
  updateMyArtisanProfile,
  getArtisanOrders,
  updateArtisanOrderItem,
  getArtisanEarnings,
} = require("../controllers/artisanController");
const { verifyJWT, requireArtisan } = require("../middleware/authMiddleware");
const { uploadPublicImage, verifyUploadedFileSignatures } = require("../middleware/uploadMiddleware");

const router = express.Router();

// Private artisan portal routes (must come before /:idOrSlug)
router.get("/me/dashboard", verifyJWT, requireArtisan, getArtisanDashboard);
router.get("/me/profile", verifyJWT, requireArtisan, getMyArtisanProfile);
router.put(
  "/me/profile",
  verifyJWT,
  requireArtisan,
  uploadPublicImage.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
    { name: "businessGallery", maxCount: 6 },
  ]),
  verifyUploadedFileSignatures,
  updateMyArtisanProfile
);
router.get("/me/orders", verifyJWT, requireArtisan, getArtisanOrders);
router.patch(
  "/me/orders/:orderId/items/:itemId",
  verifyJWT,
  requireArtisan,
  updateArtisanOrderItem
);
router.get("/me/earnings", verifyJWT, requireArtisan, getArtisanEarnings);

// Public artisan routes
router.get("/regions", getRegionalCraftSummary);
router.get("/", getArtisans);
router.get("/:idOrSlug", getArtisanProfilePublic);

module.exports = router;
