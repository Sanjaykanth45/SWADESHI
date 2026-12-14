// Controller for authentication, registration, refresh tokens, password reset, and email verification.

const crypto = require("crypto");
const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Verification = require("../models/Verification");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies,
} = require("../utils/generateToken");
const {
  isValidEmail,
  isValidIndianPhone,
  isValidIndianPincode,
  isStrongPassword,
  slugify,
} = require("../validators/commonValidators");
const { sendEmail } = require("../services/emailService");
const { logAudit } = require("../services/auditService");
const { createNotification } = require("../services/notificationService");

const createUniqueArtisanSlug = async (businessName) => {
  const base = slugify(businessName) || `artisan-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (await Artisan.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

const issueSession = async (user, res, { rememberMe = true } = {}) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);
  const activeTokens = (user.refreshTokens || []).filter(
    (entry) => entry.expiresAt > new Date()
  );
  activeTokens.push({ tokenHash, expiresAt });
  // Keep at most 5 active sessions per user
  user.refreshTokens = activeTokens.slice(-5);
  user.lastLoginAt = new Date();
  await user.save();

  setAuthCookies(res, accessToken, refreshToken, { rememberMe });
  return { accessToken, refreshToken };
};

// POST /api/v1/auth/register
exports.registerUser = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      phone,
      mobile,
      password,
      confirmPassword,
      accountType,
      agreeTerms,
      // Optional artisan onboarding fields
      businessName,
      businessDescription,
      description,
      craftSpecialization,
      category,
      state,
      district,
      address,
      pincode,
      experienceYears,
      tagline,
      story,
    } = req.body;

    if (typeof fullName !== "string" || typeof email !== "string" || typeof password !== "string") {
      return next(new AppError("Name, email, and password must be valid strings.", 400));
    }

    const cleanPhone = String(phone || mobile || "").trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanName || cleanName.length < 2) {
      return next(new AppError("Please enter your full name (at least 2 characters).", 400));
    }

    if (!isValidEmail(cleanEmail)) {
      return next(new AppError("Please enter a valid email address.", 400));
    }

    if (!isValidIndianPhone(cleanPhone)) {
      return next(new AppError("Please enter a valid 10-digit phone number.", 400));
    }

    if (!isStrongPassword(password)) {
      return next(
        new AppError(
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
          400
        )
      );
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return next(new AppError("Passwords do not match.", 400));
    }

    if (agreeTerms !== true && agreeTerms !== "true") {
      return next(new AppError("Please accept the Terms and Conditions.", 400));
    }

    const selectedAccountType = accountType || "customer";
    if (!["customer", "artisan"].includes(selectedAccountType)) {
      return next(
        new AppError(
          "Invalid account type. Public registration is only allowed for customer or artisan accounts.",
          403
        )
      );
    }

    if (selectedAccountType === "artisan") {
      if (!businessName || !String(businessName).trim()) {
        return next(new AppError("Business or workshop name is required for artisan registration.", 400));
      }
      if (!address || !String(address).trim() || !state || !String(state).trim()) {
        return next(new AppError("Workshop address and state are required for artisan registration.", 400));
      }
      if (!isValidIndianPincode(pincode)) {
        return next(new AppError("Please enter a valid 6-digit Indian PIN code.", 400));
      }
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return next(new AppError("An account with this email already exists.", 409));
    }

    const rawVerificationToken = crypto.randomBytes(24).toString("hex");
    const user = await User.create({
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password,
      accountType: selectedAccountType,
      emailVerificationToken: hashToken(rawVerificationToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    let artisanProfile = null;
    if (selectedAccountType === "artisan") {
      const slug = await createUniqueArtisanSlug(businessName);
      artisanProfile = await Artisan.create({
        user: user._id,
        businessName: String(businessName).trim(),
        slug,
        tagline: String(tagline || "").trim(),
        bio: String(businessDescription || description || "").trim(),
        story: String(story || businessDescription || description || "").trim(),
        craftSpecialization: String(craftSpecialization || category || "Traditional Handicrafts").trim(),
        state: String(state).trim(),
        district: String(district || "").trim(),
        address: String(address).trim(),
        pincode: String(pincode).trim(),
        experienceYears: Number(experienceYears) >= 0 ? Number(experienceYears) : 5,
        verificationStatus: "pending",
      });

      await Verification.create({
        artisan: artisanProfile._id,
        user: user._id,
        status: "pending",
        history: [
          {
            status: "pending",
            notes: "Artisan account registered; awaiting document upload and admin review.",
          },
        ],
      });

      await createNotification({
        userId: user._id,
        type: "artisan_verification",
        title: "Welcome to Swadeshi Seller Portal",
        message:
          "Your artisan account has been created and is pending verification. Upload your craft or identity documents to speed up approval.",
        link: "/artisan/dashboard",
      });
    }

    const { accessToken } = await issueSession(user, res);

    await sendEmail({
      to: user.email,
      subject: "Verify your Swadeshi account",
      text: `Namaste ${user.fullName}, welcome to Swadeshi! Your verification token is: ${rawVerificationToken}`,
    });

    await logAudit({
      actor: user._id,
      actorRole: user.accountType,
      action: "USER_REGISTERED",
      targetModel: "User",
      targetId: user._id,
      summary: `Registered ${user.accountType} account (${user.email})`,
      req,
    });

    const responsePayload = {
      success: true,
      message: "Your Swadeshi account has been created successfully!",
      token: accessToken,
      user: user.toSafeObject(),
      artisan: artisanProfile,
    };

    if (process.env.NODE_ENV === "test") {
      responsePayload.emailVerificationToken = rawVerificationToken;
    }

    return res.status(201).json(responsePayload);
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/login
exports.loginUser = async (req, res, next) => {
  try {
    const { email, password, rememberMe = true } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return next(new AppError("Please enter valid email and password strings.", 400));
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      return next(new AppError("Please enter your email and password.", 400));
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return next(new AppError("Invalid email or password.", 401));
    }

    if (!user.isActive) {
      return next(new AppError("This account has been deactivated.", 403));
    }

    if (user.isSuspended) {
      return next(
        new AppError(
          `Your account is suspended${user.suspensionReason ? `: ${user.suspensionReason}` : "."}`,
          403
        )
      );
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return next(new AppError("Invalid email or password.", 401));
    }

    const { accessToken } = await issueSession(user, res, { rememberMe: Boolean(rememberMe) });

    let artisan = null;
    if (user.accountType === "artisan") {
      artisan = await Artisan.findOne({ user: user._id });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      token: accessToken,
      user: user.toSafeObject(),
      artisan,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/refresh
exports.refreshAccessToken = async (req, res, next) => {
  try {
    const incomingRefresh = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingRefresh) {
      return next(new AppError("Refresh token is missing.", 401));
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingRefresh);
    } catch {
      clearAuthCookies(res);
      return next(new AppError("Refresh token expired or invalid.", 401));
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive || user.isSuspended) {
      clearAuthCookies(res);
      return next(new AppError("User account is unavailable.", 401));
    }

    const incomingHash = hashToken(incomingRefresh);
    const matchingToken = (user.refreshTokens || []).find(
      (entry) => entry.tokenHash === incomingHash && entry.expiresAt > new Date()
    );

    if (!matchingToken) {
      clearAuthCookies(res);
      return next(new AppError("Refresh session revoked. Please sign in again.", 401));
    }

    // Rotate refresh token: remove used token and issue new pair
    user.refreshTokens = user.refreshTokens.filter((entry) => entry.tokenHash !== incomingHash);
    const { accessToken } = await issueSession(user, res);

    return sendSuccess(res, {
      message: "Session refreshed successfully.",
      data: {
        token: accessToken,
        user: user.toSafeObject(),
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/logout
exports.logoutUser = async (req, res, next) => {
  try {
    const incomingRefresh = req.cookies?.refreshToken || req.body?.refreshToken;
    if (incomingRefresh) {
      const incomingHash = hashToken(incomingRefresh);
      await User.updateOne(
        { "refreshTokens.tokenHash": incomingHash },
        { $pull: { refreshTokens: { tokenHash: incomingHash } } }
      );
    }

    clearAuthCookies(res);

    return sendSuccess(res, {
      message: "Logged out successfully.",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new AppError("User not found.", 404));
    }

    let artisan = null;
    if (user.accountType === "artisan") {
      artisan = await Artisan.findOne({ user: user._id }).populate("categories", "name slug");
    }

    return sendSuccess(res, {
      message: "Current user profile fetched.",
      data: {
        user: user.toSafeObject(),
        artisan,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/verify-email
exports.verifyEmail = async (req, res, next) => {
  try {
    const token = req.body?.token || req.params?.token;
    if (!token) {
      return next(new AppError("Verification token is required.", 400));
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      emailVerificationToken: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return next(new AppError("Invalid or expired email verification token.", 400));
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    return sendSuccess(res, {
      message: "Email verified successfully.",
      data: { user: user.toSafeObject() },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return next(new AppError("Please enter a valid email address.", 400));
    }

    const user = await User.findOne({ email: cleanEmail });
    let resetTokenPreview = undefined;

    if (user && user.isActive) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      user.passwordResetToken = hashToken(rawToken);
      user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/forgot-password?token=${rawToken}`;
      await sendEmail({
        to: user.email,
        subject: "Swadeshi Password Reset Request",
        text: `Use this token to reset your Swadeshi password (valid for 30 minutes): ${rawToken}\nOr open: ${resetUrl}`,
      });

      if (process.env.NODE_ENV === "test") {
        resetTokenPreview = rawToken;
      }
    }

    return sendSuccess(res, {
      message: "If an account with that email exists, password reset instructions have been sent.",
      data: resetTokenPreview ? { resetTokenPreview } : null,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;
    if (!token || !newPassword) {
      return next(new AppError("Reset token and new password are required.", 400));
    }

    if (!isStrongPassword(newPassword)) {
      return next(
        new AppError(
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
          400
        )
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return next(new AppError("Passwords do not match.", 400));
    }

    const user = await User.findOne({
      passwordResetToken: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return next(new AppError("Invalid or expired password reset token.", 400));
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = [];
    await user.save();

    await logAudit({
      actor: user._id,
      actorRole: user.accountType,
      action: "PASSWORD_RESET",
      targetModel: "User",
      targetId: user._id,
      summary: `Password reset completed for ${user.email}`,
      req,
    });

    return sendSuccess(res, {
      message: "Password reset successful. Please sign in with your new password.",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return next(new AppError("Current password and new password are required.", 400));
    }

    if (!isStrongPassword(newPassword)) {
      return next(
        new AppError(
          "New password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
          400
        )
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return next(new AppError("Passwords do not match.", 400));
    }

    const user = await User.findById(req.user._id);
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new AppError("Current password is incorrect.", 400));
    }

    user.password = newPassword;
    user.refreshTokens = [];
    await user.save();

    await issueSession(user, res);

    return sendSuccess(res, {
      message: "Password updated successfully.",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};
