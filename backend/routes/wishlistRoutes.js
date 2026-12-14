// Express routes for customer wishlist.

const express = require("express");
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
  mergeWishlist,
  moveToCart,
} = require("../controllers/wishlistController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyJWT, requireRole("customer"));

router.get("/", getWishlist);
router.post("/merge", mergeWishlist);
router.post("/:productId", addToWishlist);
router.post("/:productId/move-to-cart", moveToCart);
router.delete("/:productId", removeFromWishlist);
router.delete("/", clearWishlist);

module.exports = router;
