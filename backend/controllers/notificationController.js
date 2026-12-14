// Controller for in-app notifications.

const Notification = require("../models/Notification");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");

// GET /api/v1/notifications
exports.getMyNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(40),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    return sendSuccess(res, {
      message: "Notifications fetched successfully.",
      data: { notifications, unreadCount },
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/notifications/:id/read
exports.markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid notification ID.", 400));

    const notification = await Notification.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) return next(new AppError("Notification not found.", 404));

    return sendSuccess(res, {
      message: "Notification marked as read.",
      data: notification,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/notifications/read-all
exports.markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return sendSuccess(res, {
      message: "All notifications marked as read.",
      data: { unreadCount: 0 },
    });
  } catch (error) {
    return next(error);
  }
};
