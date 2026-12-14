// Admin-only authorization middleware.

const { requireAdmin } = require("./authMiddleware");

module.exports = requireAdmin;
