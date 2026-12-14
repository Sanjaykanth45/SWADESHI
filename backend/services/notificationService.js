// In-app notification + optional email dispatch helper.

const Notification = require("../models/Notification");
const User = require("../models/User");
const { sendEmail } = require("./emailService");

const createNotification = async ({
  userId,
  type = "system",
  title,
  message,
  link = "",
  metadata = {},
  sendEmailNotification = false,
}) => {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (sendEmailNotification) {
    try {
      const user = await User.findById(userId).select("email fullName notificationPreferences");
      if (user && user.email && user.notificationPreferences?.emailAlerts !== false) {
        await sendEmail({
          to: user.email,
          subject: `Swadeshi: ${title}`,
          text: `Namaste ${user.fullName},\n\n${message}\n\nWarm regards,\nTeam Swadeshi`,
          html: `<div style="font-family:sans-serif;color:#242A25;max-width:560px">
            <h2 style="color:#164C3A">${title}</h2>
            <p>Namaste ${user.fullName},</p>
            <p>${message}</p>
            <p style="color:#73796F;font-size:13px">Warm regards,<br/>Team Swadeshi</p>
          </div>`,
        });
      }
    } catch (err) {
      console.error("Notification email dispatch error:", err.message);
    }
  }

  return notification;
};

module.exports = {
  createNotification,
};
