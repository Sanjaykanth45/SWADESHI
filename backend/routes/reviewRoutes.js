// Express routes for customer reviews.

const express = require("express");
const {
  getProductReviews,
  getMyReviews,
  createOrUpdateReview,
  deleteReview,
} = require("../controllers/reviewController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/product/:productId", getProductReviews);

router.use(verifyJWT);
router.get("/my", requireRole("customer"), getMyReviews);
router.post("/", requireRole("customer"), createOrUpdateReview);
router.delete("/:id", requireRole("customer", "admin"), deleteReview);

module.exports = router;
