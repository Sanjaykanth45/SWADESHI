// Controller for promotional coupons (public validation + admin CRUD).

const Coupon = require("../models/Coupon");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const { evaluateCoupon } = require("../services/pricingService");

// POST /api/v1/coupons/validate (Authenticated)
exports.validateCouponCode = async (req, res, next) => {
  try {
    const { code, subtotalPaise = 0 } = req.body;
    const result = await evaluateCoupon({
      code,
      userId: req.user._id,
      items: [],
      subtotalPaise: Number(subtotalPaise) || 0,
    });

    if (!result.valid) {
      return next(new AppError(result.reason || "Invalid coupon code.", 400));
    }

    return sendSuccess(res, {
      message: "Coupon is valid!",
      data: {
        code: result.coupon.code,
        description: result.coupon.description,
        discountType: result.coupon.discountType,
        discountValue: result.coupon.discountValue,
        discountPaise: result.discountPaise,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/coupons/active (Public - active promotional coupons for discovery)
exports.getActiveCoupons = async (_req, res, next) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      validUntil: { $gt: now },
    })
      .select("code description discountType discountValue minOrderPaise maxDiscountPaise validUntil")
      .sort({ validUntil: 1 })
      .limit(10);

    return sendSuccess(res, {
      message: "Active coupons fetched.",
      data: coupons,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/coupons (Admin)
exports.getAllCoupons = async (_req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return sendSuccess(res, {
      message: "Coupons fetched successfully.",
      data: coupons,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/coupons (Admin)
exports.createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderPaise = 0,
      maxDiscountPaise = null,
      usageLimit = null,
      perUserLimit = 1,
      validFrom,
      validUntil,
      isActive = true,
    } = req.body;

    if (!code || !discountType || !discountValue || !validUntil) {
      return next(new AppError("Code, discount type, value, and expiry date are required.", 400));
    }

    const coupon = await Coupon.create({
      code: String(code).trim().toUpperCase(),
      description: String(description || "").trim(),
      discountType,
      discountValue: Math.round(Number(discountValue)),
      minOrderPaise: Math.max(0, Math.round(Number(minOrderPaise) || 0)),
      maxDiscountPaise: maxDiscountPaise ? Math.round(Number(maxDiscountPaise)) : null,
      usageLimit: usageLimit ? Math.round(Number(usageLimit)) : null,
      perUserLimit: Math.max(1, Math.round(Number(perUserLimit) || 1)),
      validFrom: validFrom ? new Date(validFrom) : new Date(),
      validUntil: new Date(validUntil),
      isActive: Boolean(isActive),
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Coupon created successfully.",
      data: coupon,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/coupons/:id (Admin)
exports.updateCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid coupon ID.", 400));

    const coupon = await Coupon.findById(id);
    if (!coupon) return next(new AppError("Coupon not found.", 404));

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderPaise,
      maxDiscountPaise,
      usageLimit,
      perUserLimit,
      validFrom,
      validUntil,
      isActive,
      applicableCategories,
    } = req.body;

    if (code !== undefined) coupon.code = String(code).trim().toUpperCase();
    if (description !== undefined) coupon.description = String(description).trim();
    if (discountType !== undefined && ["percentage", "flat_paise"].includes(discountType)) {
      coupon.discountType = discountType;
    }
    if (discountValue !== undefined) coupon.discountValue = Math.round(Number(discountValue));
    if (minOrderPaise !== undefined) coupon.minOrderPaise = Math.max(0, Math.round(Number(minOrderPaise) || 0));
    if (maxDiscountPaise !== undefined) {
      coupon.maxDiscountPaise = maxDiscountPaise === null ? null : Math.round(Number(maxDiscountPaise));
    }
    if (usageLimit !== undefined) coupon.usageLimit = usageLimit === null ? null : Math.round(Number(usageLimit));
    if (perUserLimit !== undefined) coupon.perUserLimit = Math.max(1, Math.round(Number(perUserLimit) || 1));
    if (validFrom !== undefined) coupon.validFrom = new Date(validFrom);
    if (validUntil !== undefined) coupon.validUntil = new Date(validUntil);
    if (isActive !== undefined) coupon.isActive = Boolean(isActive);
    if (Array.isArray(applicableCategories)) {
      coupon.applicableCategories = applicableCategories.filter(isValidObjectId);
    }

    await coupon.save();

    return sendSuccess(res, {
      message: "Coupon updated successfully.",
      data: coupon,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/coupons/:id (Admin)
exports.deleteCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid coupon ID.", 400));

    const coupon = await Coupon.findByIdAndDelete(id);
    if (!coupon) return next(new AppError("Coupon not found.", 404));

    return sendSuccess(res, {
      message: "Coupon deleted successfully.",
      data: { deletedId: id },
    });
  } catch (error) {
    return next(error);
  }
};
