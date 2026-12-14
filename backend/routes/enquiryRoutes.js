// Express routes for marketplace enquiries.

const express = require("express");
const {
  createEnquiry,
  getEnquiries,
  replyToEnquiry,
} = require("../controllers/enquiryController");
const { verifyJWT, optionalAuth, requireRole } = require("../middleware/authMiddleware");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");

const router = express.Router();

router.post("/", sensitiveLimiter, optionalAuth, createEnquiry);
router.get("/", verifyJWT, getEnquiries);
router.patch("/:id/reply", verifyJWT, requireRole("artisan", "admin"), replyToEnquiry);

module.exports = router;
