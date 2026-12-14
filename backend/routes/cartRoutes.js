// Express routes for persistent shopping cart.

const express = require("express");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  mergeGuestCart,
  applyCartCoupon,
  previewCartTotals,
} = require("../controllers/cartController");
const { verifyJWT, optionalAuth, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/preview", optionalAuth, previewCartTotals);

router.use(verifyJWT, requireRole("customer"));

router.get("/", getCart);
router.post("/items", addToCart);
router.put("/items/:itemId", updateCartItem);
router.delete("/items/:itemId", removeCartItem);
router.delete("/", clearCart);
router.post("/merge", mergeGuestCart);
router.post("/coupon", applyCartCoupon);

module.exports = router;
