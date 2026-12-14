// Express routes for Admin Control Panel (all endpoints strictly admin-authorized).

const express = require("express");
const {
  getAdminDashboard,
  getUsers,
  updateUserStatus,
  getAdminArtisans,
  toggleArtisanFeatured,
  getVerificationRequests,
  getVerificationById,
  reviewVerification,
  getAdminProducts,
  moderateProduct,
  getAdminOrders,
  updateAdminOrder,
  getAdminReturns,
  reviewReturnRequest,
  getAdminPayouts,
  createPayout,
  updatePayoutStatus,
  getReports,
  exportOrdersCsv,
  getAuditLogs,
} = require("../controllers/adminController");
const { verifyJWT, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyJWT, requireAdmin);

router.get("/dashboard", getAdminDashboard);

router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);

router.get("/artisans", getAdminArtisans);
router.patch("/artisans/:id/featured", toggleArtisanFeatured);

router.get("/verifications", getVerificationRequests);
router.get("/verifications/:id", getVerificationById);
router.patch("/verifications/:id", reviewVerification);

router.get("/products", getAdminProducts);
router.patch("/products/:id/moderate", moderateProduct);

router.get("/orders", getAdminOrders);
router.patch("/orders/:id", updateAdminOrder);

router.get("/returns", getAdminReturns);
router.patch("/returns/:id", reviewReturnRequest);

router.get("/payouts", getAdminPayouts);
router.post("/payouts", createPayout);
router.patch("/payouts/:id", updatePayoutStatus);

router.get("/reports", getReports);
router.get("/reports/export", exportOrdersCsv);
router.get("/audit-logs", getAuditLogs);

module.exports = router;
