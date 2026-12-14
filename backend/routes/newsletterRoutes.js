// Express routes for newsletter subscriptions.

const express = require("express");
const {
  subscribeNewsletter,
  unsubscribeNewsletter,
} = require("../controllers/newsletterController");
const { sensitiveLimiter } = require("../middleware/securityMiddleware");

const router = express.Router();

router.post("/subscribe", sensitiveLimiter, subscribeNewsletter);
router.post("/unsubscribe", sensitiveLimiter, unsubscribeNewsletter);

module.exports = router;
