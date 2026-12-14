// Controller for customer profile, saved artisans, and account deletion requests.

const User = require("../models/User");
const Artisan = require("../models/Artisan");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidIndianPhone, isValidObjectId } = require("../validators/commonValidators");
const { uploadBuffer, deleteAsset } = require("../config/cloudinary");
const { logAudit } = require("../services/auditService");
const { createNotification } = require("../services/notificationService");

// GET /api/v1/users/profile
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "savedArtisans",
      "businessName slug craftSpecialization state district profileImage ratingAverage verificationStatus"
    );
    return sendSuccess(res, {
      message: "Profile fetched successfully.",
      data: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/users/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, phone, notificationPreferences } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found.", 404));
    }

    if (fullName !== undefined) {
      const cleanName = String(fullName).trim();
      if (cleanName.length < 2) {
        return next(new AppError("Full name must be at least 2 characters.", 400));
      }
      user.fullName = cleanName;
    }

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (!isValidIndianPhone(cleanPhone)) {
        return next(new AppError("Please enter a valid 10-digit phone number.", 400));
      }
      user.phone = cleanPhone;
    }

    if (notificationPreferences && typeof notificationPreferences === "object") {
      user.notificationPreferences = {
        orderUpdates:
          notificationPreferences.orderUpdates !== undefined
            ? Boolean(notificationPreferences.orderUpdates)
            : user.notificationPreferences.orderUpdates,
        promotions:
          notificationPreferences.promotions !== undefined
            ? Boolean(notificationPreferences.promotions)
            : user.notificationPreferences.promotions,
        emailAlerts:
          notificationPreferences.emailAlerts !== undefined
            ? Boolean(notificationPreferences.emailAlerts)
            : user.notificationPreferences.emailAlerts,
      };
    }

    await user.save();

    return sendSuccess(res, {
      message: "Profile updated successfully.",
      data: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/users/avatar
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError("Please select an image file to upload.", 400));
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found.", 404));
    }

    if (user.avatar?.publicId) {
      await deleteAsset(user.avatar.publicId, { storage: user.avatar.storage || "local" });
    }

    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: "swadeshi/avatars",
      originalName: req.file.originalname,
      isPrivate: false,
    });

    user.avatar = {
      url: uploaded.url,
      publicId: uploaded.publicId,
      storage: uploaded.storage,
    };
    await user.save();

    return sendSuccess(res, {
      message: "Profile picture updated successfully.",
      data: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/users/saved-artisans
exports.getSavedArtisans = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedArtisans",
      match: { isActive: true },
      select: "businessName slug tagline craftSpecialization state district profileImage ratingAverage ratingCount verificationStatus experienceYears",
    });

    return sendSuccess(res, {
      message: "Saved artisans fetched successfully.",
      data: user?.savedArtisans || [],
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/users/saved-artisans/:artisanId
exports.toggleSavedArtisan = async (req, res, next) => {
  try {
    const { artisanId } = req.params;
    if (!isValidObjectId(artisanId)) {
      return next(new AppError("Invalid artisan ID.", 400));
    }

    const artisan = await Artisan.findById(artisanId);
    if (!artisan) {
      return next(new AppError("Artisan not found.", 404));
    }

    const user = await User.findById(req.user._id);
    const exists = user.savedArtisans.some((id) => id.toString() === artisanId);

    if (exists) {
      user.savedArtisans = user.savedArtisans.filter((id) => id.toString() !== artisanId);
    } else {
      user.savedArtisans.push(artisan._id);
    }

    await user.save();

    return sendSuccess(res, {
      message: exists ? "Artisan removed from saved makers." : "Artisan saved to your list.",
      data: {
        saved: !exists,
        savedArtisans: user.savedArtisans,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/users/deletion-request
exports.requestAccountDeletion = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found.", 404));
    }

    user.deletionRequestedAt = new Date();
    await user.save();

    await createNotification({
      userId: user._id,
      type: "system",
      title: "Account Deletion Request Received",
      message:
        "We have recorded your account deletion request. Our team will process it after verifying any active orders or pending settlements.",
      link: "/profile",
      sendEmailNotification: true,
    });

    await logAudit({
      actor: user._id,
      actorRole: user.accountType,
      action: "ACCOUNT_DELETION_REQUESTED",
      targetModel: "User",
      targetId: user._id,
      summary: `Account deletion requested by ${user.email}`,
      req,
    });

    return sendSuccess(res, {
      message: "Account deletion request submitted.",
      data: { deletionRequestedAt: user.deletionRequestedAt },
    });
  } catch (error) {
    return next(error);
  }
};
