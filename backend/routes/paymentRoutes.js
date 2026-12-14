// Express routes for Razorpay & COD payments.

const express = require("express");
const {
  getPaymentGatewayConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordRazorpayFailure,
  handleRazorpayWebhook,
  getMyPayments,
} = require("../controllers/paymentController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Public gateway capability check (exposes no secrets) & signed Razorpay webhook
router.get("/config", getPaymentGatewayConfig);
router.post("/razorpay/webhook", handleRazorpayWebhook);

router.use(verifyJWT, requireRole("customer"));
router.get("/my", getMyPayments);
router.post("/razorpay/create-order", createRazorpayOrder);
router.post("/razorpay/verify", verifyRazorpayPayment);
router.post("/razorpay/failed", recordRazorpayFailure);

module.exports = router;
