// Express routes for aggregated public marketplace data.

const express = require("express");
const { getHomepageData } = require("../controllers/publicController");

const router = express.Router();

router.get("/homepage", getHomepageData);

module.exports = router;
