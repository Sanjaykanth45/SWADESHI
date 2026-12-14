// Express routes for customer delivery addresses.

const express = require("express");
const {
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} = require("../controllers/addressController");
const { verifyJWT, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(verifyJWT, requireRole("customer"));

router.get("/", getAddresses);
router.post("/", createAddress);
router.put("/:id", updateAddress);
router.patch("/:id/default", setDefaultAddress);
router.delete("/:id", deleteAddress);

module.exports = router;
