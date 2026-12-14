// Express routes for product categories.

const express = require("express");
const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
} = require("../controllers/categoryController");
const { protect, optionalAuth, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", optionalAuth, getCategories);
router.get("/:idOrSlug", optionalAuth, getCategory);

router.post("/", protect, authorize("admin"), createCategory);
router.put("/:id", protect, authorize("admin"), updateCategory);
router.patch("/:id/status", protect, authorize("admin"), toggleCategoryStatus);

module.exports = router;
