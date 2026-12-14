// Controller for persistent MongoDB shopping cart & guest cart merging.

const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const { calculateOrderTotals } = require("../services/pricingService");

const populateAndBuildCartResponse = async (cart, userId, options = {}) => {
  await cart.populate({
    path: "items.product",
    populate: [
      { path: "artisan", select: "businessName slug state verificationStatus commissionRateBps" },
      { path: "category", select: "name slug" },
    ],
  });

  const totals = await calculateOrderTotals({
    cartItems: cart.items,
    userId,
    couponCode: options.couponCode ?? cart.couponCode ?? "",
    shippingMethod: options.shippingMethod || "standard",
    paymentMethod: options.paymentMethod || "razorpay",
  });

  return {
    _id: cart._id,
    items: totals.items.map((item) => {
      const rawItem = cart.items.find(
        (ci) =>
          String(ci.product?._id || ci.product) === String(item.productId) &&
          String(ci.variantId || "") === String(item.variantId || "")
      );
      return {
        _id: rawItem?._id,
        product: item.product,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        unitPricePaise: item.unitPricePaise,
        lineTotalPaise: item.lineTotalPaise,
        availableStock: item.availableStock,
        madeToOrder: item.madeToOrder,
      };
    }),
    stockIssues: totals.stockIssues,
    summary: totals.summary,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

// GET /api/v1/cart
exports.getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    const data = await populateAndBuildCartResponse(cart, req.user._id, {
      shippingMethod: req.query.shippingMethod,
      paymentMethod: req.query.paymentMethod,
    });

    return sendSuccess(res, {
      message: "Cart fetched successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/cart/items
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, variantId = null, quantity = 1 } = req.body;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Valid product ID is required.", 400));
    }

    const qty = Number.parseInt(quantity, 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return next(new AppError("Quantity must be between 1 and 50.", 400));
    }

    const product = await Product.findById(productId);
    if (!product || product.status !== "approved") {
      return next(new AppError("Product is unavailable for purchase.", 404));
    }

    let selectedVariant = null;
    if (variantId) {
      selectedVariant = (product.variants || []).find(
        (v) => String(v._id) === String(variantId) && v.isActive !== false
      );
      if (!selectedVariant) {
        return next(new AppError("Selected product variant is unavailable.", 400));
      }
    }

    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    const cart = await getOrCreateCart(req.user._id);

    const existingIndex = cart.items.findIndex(
      (item) =>
        String(item.product) === String(productId) &&
        String(item.variantId || "") === String(selectedVariant?._id || "")
    );

    const newQuantity =
      existingIndex >= 0 ? cart.items[existingIndex].quantity + qty : qty;

    if (!product.madeToOrder && newQuantity > availableStock) {
      return next(
        new AppError(
          availableStock === 0
            ? "This product is currently out of stock."
            : `Only ${availableStock} unit(s) available in stock.`,
          409
        )
      );
    }

    if (existingIndex >= 0) {
      cart.items[existingIndex].quantity = newQuantity;
    } else {
      cart.items.push({
        product: product._id,
        variantId: selectedVariant ? selectedVariant._id : null,
        variantLabel: selectedVariant
          ? `${selectedVariant.name}: ${selectedVariant.option}`
          : "",
        quantity: qty,
      });
    }

    await cart.save();
    const data = await populateAndBuildCartResponse(cart, req.user._id);

    return sendSuccess(res, {
      statusCode: 201,
      message: "Added to cart successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/cart/items/:itemId
exports.updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { quantity, variantId } = req.body;

    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.id(itemId);
    if (!item) {
      return next(new AppError("Cart item not found.", 404));
    }

    const product = await Product.findById(item.product);
    if (!product || product.status !== "approved") {
      item.deleteOne();
      await cart.save();
      return next(new AppError("Product is no longer available and was removed from cart.", 404));
    }

    let targetVariantId = item.variantId;
    let targetVariantLabel = item.variantLabel;
    let selectedVariant = null;

    if (variantId !== undefined) {
      if (variantId === null || variantId === "") {
        targetVariantId = null;
        targetVariantLabel = "";
      } else {
        selectedVariant = (product.variants || []).find(
          (v) => String(v._id) === String(variantId) && v.isActive !== false
        );
        if (!selectedVariant) {
          return next(new AppError("Selected variant is unavailable.", 400));
        }
        targetVariantId = selectedVariant._id;
        targetVariantLabel = `${selectedVariant.name}: ${selectedVariant.option}`;
      }
    } else if (item.variantId) {
      selectedVariant = (product.variants || []).find(
        (v) => String(v._id) === String(item.variantId)
      );
    }

    const nextQuantity =
      quantity !== undefined ? Number.parseInt(quantity, 10) : item.quantity;

    if (!Number.isInteger(nextQuantity) || nextQuantity < 0) {
      return next(new AppError("Quantity must be a valid integer.", 400));
    }

    if (nextQuantity === 0) {
      item.deleteOne();
    } else {
      const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
      if (!product.madeToOrder && nextQuantity > availableStock) {
        return next(
          new AppError(
            availableStock === 0
              ? "This product is out of stock."
              : `Only ${availableStock} unit(s) available in stock.`,
            409
          )
        );
      }
      item.quantity = Math.min(50, nextQuantity);
      item.variantId = targetVariantId;
      item.variantLabel = targetVariantLabel;
    }

    await cart.save();
    const data = await populateAndBuildCartResponse(cart, req.user._id);

    return sendSuccess(res, {
      message: "Cart updated successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/cart/items/:itemId
exports.removeCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.id(itemId);
    if (!item) {
      return next(new AppError("Cart item not found.", 404));
    }

    item.deleteOne();
    await cart.save();
    const data = await populateAndBuildCartResponse(cart, req.user._id);

    return sendSuccess(res, {
      message: "Item removed from cart.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/cart
exports.clearCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    cart.couponCode = "";
    await cart.save();

    const data = await populateAndBuildCartResponse(cart, req.user._id);
    return sendSuccess(res, {
      message: "Cart cleared successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/cart/merge (Merge guest local cart safely into MongoDB cart after login)
exports.mergeGuestCart = async (req, res, next) => {
  try {
    const guestItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user._id);

    for (const guestItem of guestItems) {
      const productId = guestItem?.productId || guestItem?.product?._id || guestItem?.product;
      if (!isValidObjectId(productId)) continue;

      const product = await Product.findById(productId);
      if (!product || product.status !== "approved") continue;

      const qty = Math.max(1, Math.min(50, Number.parseInt(guestItem.quantity ?? 1, 10) || 1));
      const variantId = guestItem.variantId || null;
      const selectedVariant = variantId
        ? (product.variants || []).find(
            (v) => String(v._id) === String(variantId) && v.isActive !== false
          )
        : null;

      const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
      const existingIndex = cart.items.findIndex(
        (item) =>
          String(item.product) === String(product._id) &&
          String(item.variantId || "") === String(selectedVariant?._id || "")
      );

      if (existingIndex >= 0) {
        const mergedQty = cart.items[existingIndex].quantity + qty;
        cart.items[existingIndex].quantity = product.madeToOrder
          ? Math.min(50, mergedQty)
          : Math.max(1, Math.min(availableStock, mergedQty));
      } else if (product.madeToOrder || availableStock > 0) {
        cart.items.push({
          product: product._id,
          variantId: selectedVariant ? selectedVariant._id : null,
          variantLabel: selectedVariant
            ? `${selectedVariant.name}: ${selectedVariant.option}`
            : "",
          quantity: product.madeToOrder ? qty : Math.min(availableStock, qty),
        });
      }
    }

    await cart.save();
    const data = await populateAndBuildCartResponse(cart, req.user._id);

    return sendSuccess(res, {
      message: "Guest cart merged successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/cart/coupon
exports.applyCartCoupon = async (req, res, next) => {
  try {
    const { couponCode = "" } = req.body;
    const cart = await getOrCreateCart(req.user._id);
    cart.couponCode = String(couponCode).trim().toUpperCase();
    await cart.save();

    const data = await populateAndBuildCartResponse(cart, req.user._id, {
      couponCode: cart.couponCode,
    });

    if (cart.couponCode && !data.summary.couponValid) {
      cart.couponCode = "";
      await cart.save();
      return next(new AppError(data.summary.couponMessage || "Invalid coupon.", 400));
    }

    return sendSuccess(res, {
      message: cart.couponCode ? "Coupon applied successfully." : "Coupon removed.",
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/cart/preview (Guest & Authenticated authoritative total preview)
exports.previewCartTotals = async (req, res, next) => {
  try {
    const { items = [], couponCode = "", shippingMethod = "standard", paymentMethod = "razorpay" } =
      req.body;

    const productIds = items
      .map((i) => i.productId || i.product?._id || i.product)
      .filter(isValidObjectId);

    const products = await Product.find({ _id: { $in: productIds } })
      .populate("artisan", "businessName slug state verificationStatus commissionRateBps")
      .populate("category", "name slug");

    const productMap = new Map(products.map((p) => [String(p._id), p]));
    const mappedItems = items
      .map((i) => {
        const pid = String(i.productId || i.product?._id || i.product || "");
        const prod = productMap.get(pid);
        if (!prod) return null;
        return {
          product: prod,
          variantId: i.variantId || null,
          variantLabel: i.variantLabel || "",
          quantity: Number.parseInt(i.quantity ?? 1, 10) || 1,
        };
      })
      .filter(Boolean);

    const totals = await calculateOrderTotals({
      cartItems: mappedItems,
      userId: req.user?._id || null,
      couponCode,
      shippingMethod,
      paymentMethod,
    });

    return sendSuccess(res, {
      message: "Totals calculated successfully.",
      data: totals,
    });
  } catch (error) {
    return next(error);
  }
};
