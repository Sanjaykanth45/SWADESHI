// Authoritative backend pricing, coupon, tax, and shipping calculator (integer paise).

const Coupon = require("../models/Coupon");
const { getBusinessConfig } = require("../config/constants");

const evaluateCoupon = async ({ code, userId, items, subtotalPaise }) => {
  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, coupon: null, discountPaise: 0, reason: "" };
  }

  const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });
  if (!coupon) {
    return { valid: false, coupon: null, discountPaise: 0, reason: "Invalid or inactive coupon code." };
  }

  const now = new Date();
  if (coupon.validFrom && now < coupon.validFrom) {
    return { valid: false, coupon: null, discountPaise: 0, reason: "This coupon is not active yet." };
  }
  if (coupon.validUntil && now > coupon.validUntil) {
    return { valid: false, coupon: null, discountPaise: 0, reason: "This coupon has expired." };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, coupon: null, discountPaise: 0, reason: "Coupon usage limit reached." };
  }
  if (userId && coupon.perUserLimit) {
    const userUsage = (coupon.usedBy || []).find(
      (entry) => String(entry.user) === String(userId)
    );
    if (userUsage && userUsage.count >= coupon.perUserLimit) {
      return {
        valid: false,
        coupon: null,
        discountPaise: 0,
        reason: "You have already used this coupon the maximum number of times.",
      };
    }
  }
  if (subtotalPaise < (coupon.minOrderPaise || 0)) {
    return {
      valid: false,
      coupon: null,
      discountPaise: 0,
      reason: `Minimum order of ₹${Math.ceil(coupon.minOrderPaise / 100)} required for this coupon.`,
    };
  }

  let eligibleSubtotalPaise = subtotalPaise;
  if (Array.isArray(coupon.applicableCategories) && coupon.applicableCategories.length > 0) {
    const allowedCats = new Set(coupon.applicableCategories.map((c) => String(c)));
    eligibleSubtotalPaise = items
      .filter((i) => allowedCats.has(String(i.categoryId)))
      .reduce((sum, i) => sum + i.lineTotalPaise, 0);

    if (eligibleSubtotalPaise <= 0) {
      return {
        valid: false,
        coupon: null,
        discountPaise: 0,
        reason: "Coupon does not apply to items in your cart.",
      };
    }
  }

  let discountPaise = 0;
  if (coupon.discountType === "percentage") {
    discountPaise = Math.round((eligibleSubtotalPaise * coupon.discountValue) / 100);
    if (coupon.maxDiscountPaise && discountPaise > coupon.maxDiscountPaise) {
      discountPaise = coupon.maxDiscountPaise;
    }
  } else {
    discountPaise = Math.min(eligibleSubtotalPaise, coupon.discountValue);
  }

  discountPaise = Math.max(0, Math.min(subtotalPaise, discountPaise));
  return { valid: true, coupon, discountPaise, reason: "" };
};

const calculateOrderTotals = async ({
  cartItems,
  userId = null,
  couponCode = "",
  shippingMethod = "standard",
  paymentMethod = "razorpay",
}) => {
  const config = getBusinessConfig();
  const normalizedItems = [];
  const stockIssues = [];

  for (const entry of cartItems) {
    const product = entry.product;
    if (!product || product.status !== "approved") {
      stockIssues.push({
        productId: entry.product?._id || entry.product,
        title: product?.title || "Unavailable product",
        reason: "Product is no longer available.",
      });
      continue;
    }

    let selectedVariant = null;
    if (entry.variantId && Array.isArray(product.variants)) {
      selectedVariant = product.variants.find(
        (v) => String(v._id) === String(entry.variantId) && v.isActive !== false
      );
    }

    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    const quantity = Math.max(1, Number.parseInt(entry.quantity, 10) || 1);

    if (!product.madeToOrder && availableStock < quantity) {
      stockIssues.push({
        productId: product._id,
        title: product.title,
        availableStock,
        requestedQuantity: quantity,
        reason:
          availableStock === 0
            ? `${product.title} is currently out of stock.`
            : `Only ${availableStock} unit(s) of ${product.title} available.`,
      });
    }

    const basePricePaise =
      product.discountPricePaise !== null &&
      product.discountPricePaise !== undefined &&
      product.discountPricePaise > 0 &&
      product.discountPricePaise < product.pricePaise
        ? product.discountPricePaise
        : product.pricePaise;

    const unitPricePaise =
      selectedVariant && Number.isInteger(selectedVariant.pricePaise) && selectedVariant.pricePaise > 0
        ? selectedVariant.pricePaise
        : basePricePaise;

    const lineTotalPaise = unitPricePaise * quantity;

    normalizedItems.push({
      productId: product._id,
      product,
      artisanId: product.artisan?._id || product.artisan,
      artisanName: product.artisan?.businessName || "Swadeshi Artisan",
      commissionRateBps: product.artisan?.commissionRateBps ?? config.defaultCommissionBps,
      categoryId: product.category?._id || product.category,
      variantId: selectedVariant ? selectedVariant._id : null,
      variantLabel: selectedVariant
        ? `${selectedVariant.name}: ${selectedVariant.option}`
        : entry.variantLabel || "",
      unitPricePaise,
      quantity,
      lineTotalPaise,
      availableStock,
      madeToOrder: Boolean(product.madeToOrder),
    });
  }

  const subtotalPaise = normalizedItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const couponResult = await evaluateCoupon({
    code: couponCode,
    userId,
    items: normalizedItems,
    subtotalPaise,
  });

  const discountPaise = couponResult.valid ? couponResult.discountPaise : 0;
  const discountedSubtotalPaise = Math.max(0, subtotalPaise - discountPaise);

  let shippingPaise = 0;
  if (normalizedItems.length > 0) {
    if (shippingMethod === "express") {
      shippingPaise = config.expressShippingPaise;
    } else {
      shippingPaise =
        discountedSubtotalPaise >= config.freeShippingThresholdPaise
          ? 0
          : config.standardShippingPaise;
    }
  }

  const codEligible = discountedSubtotalPaise <= config.codMaxOrderPaise;
  const codFeePaise =
    paymentMethod === "cod" && normalizedItems.length > 0 ? config.codFeePaise : 0;

  const taxPaise = Math.round((discountedSubtotalPaise * config.taxRateBps) / 10000);
  const totalPaise =
    normalizedItems.length > 0
      ? discountedSubtotalPaise + shippingPaise + codFeePaise + taxPaise
      : 0;

  return {
    items: normalizedItems,
    stockIssues,
    summary: {
      itemCount: normalizedItems.reduce((sum, i) => sum + i.quantity, 0),
      subtotalPaise,
      discountPaise,
      couponCode: couponResult.valid ? couponResult.coupon.code : "",
      couponValid: couponResult.valid,
      couponMessage: couponResult.reason || (couponResult.valid ? "Coupon applied!" : ""),
      shippingMethod,
      shippingPaise,
      freeShippingThresholdPaise: config.freeShippingThresholdPaise,
      codFeePaise,
      codEligible,
      taxRateBps: config.taxRateBps,
      gstRatePercent: config.gstRatePercent,
      taxPaise,
      totalPaise,
    },
    couponDoc: couponResult.valid ? couponResult.coupon : null,
  };
};

module.exports = {
  evaluateCoupon,
  calculateOrderTotals,
};
