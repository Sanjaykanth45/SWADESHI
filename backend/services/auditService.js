// Audit logging helper for sensitive security & administrative actions.

const AuditLog = require("../models/AuditLog");

const logAudit = async ({
  actor = null,
  actorRole = "system",
  action,
  targetModel = "",
  targetId = "",
  summary,
  metadata = {},
  req = null,
}) => {
  try {
    const ipAddress =
      req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req?.ip ||
      "";

    await AuditLog.create({
      actor: actor?._id || actor || null,
      actorRole,
      action,
      targetModel,
      targetId: targetId ? String(targetId) : "",
      summary,
      metadata,
      ipAddress,
    });
  } catch (error) {
    console.error("Audit log error:", error.message);
  }
};

module.exports = {
  logAudit,
};
