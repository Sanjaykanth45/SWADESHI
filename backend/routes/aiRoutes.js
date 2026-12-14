// Express routes for Swadeshi Assistant.

const express = require("express");
const { chatWithAssistant } = require("../controllers/aiController");
const { optionalAuth } = require("../middleware/authMiddleware");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");

const router = express.Router();

router.post("/assistant", sensitiveLimiter, optionalAuth, chatWithAssistant);

module.exports = router;
