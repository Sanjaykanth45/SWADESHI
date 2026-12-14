// Express routes for customer orders, invoices, cancellations, and returns.

const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  requestOrderReturn,
} = require("../controllers/orderController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyJWT);

router.post("/", requireRole("customer"), createOrder);
router.get("/", requireRole("customer"), getMyOrders);
router.get("/:id", requireRole("customer", "admin"), getOrderById);
router.post("/:id/cancel", requireRole("customer"), cancelOrder);
router.post("/:id/return", requireRole("customer"), requestOrderReturn);

module.exports = router;
