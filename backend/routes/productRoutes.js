// Express routes for products and product moderation.

const express = require("express");
const {
  getProducts,
  getProductByIdOrSlug,
  getArtisanOwnProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  reportProduct,
} = require("../controllers/productController");
const { verifyJWT, optionalAuth, requireRole } = require("../middleware/authMiddleware");
const { uploadPublicImage, verifyUploadedFileSignatures } = require("../middleware/uploadMiddleware");

const router = express.Router();

// Artisan's own products (must appear before /:idOrSlug)
router.get("/artisan/mine", verifyJWT, requireRole("artisan", "admin"), getArtisanOwnProducts);

// Public discovery & product details
router.get("/", getProducts);
router.get("/:idOrSlug", optionalAuth, getProductByIdOrSlug);

// Artisan/Admin product CRUD
router.post(
  "/",
  verifyJWT,
  requireRole("artisan", "admin"),
  uploadPublicImage.array("images", 6),
  verifyUploadedFileSignatures,
  createProduct
);
router.put(
  "/:id",
  verifyJWT,
  requireRole("artisan", "admin"),
  uploadPublicImage.array("images", 6),
  verifyUploadedFileSignatures,
  updateProduct
);
router.delete("/:id", verifyJWT, requireRole("artisan", "admin"), deleteProduct);

// Report product
router.post("/:id/report", verifyJWT, reportProduct);

module.exports = router;
