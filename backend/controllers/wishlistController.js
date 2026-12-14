// Controller for database-backed customer wishlist.

const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");

const getOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }
  return wishlist;
};

const formatWishlist = async (wishlist) => {
  await wishlist.populate({
    path: "items.product",
    populate: [
      { path: "artisan", select: "businessName slug state verificationStatus" },
      { path: "category", select: "name slug" },
    ],
  });

  const validItems = wishlist.items.filter((i) => i.product && i.product.status === "approved");
  return validItems.map((i) => ({
    ...i.product.toObject(),
    addedAt: i.addedAt,
  }));
};

// GET /api/v1/wishlist
exports.getWishlist = async (req, res, next) => {
  try {
    const wishlist = await getOrCreateWishlist(req.user._id);
    const products = await formatWishlist(wishlist);

    return sendSuccess(res, {
      message: "Wishlist fetched successfully.",
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/wishlist/:productId
exports.addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const product = await Product.findById(productId);
    if (!product || product.status !== "approved") {
      return next(new AppError("Product not found.", 404));
    }

    const wishlist = await getOrCreateWishlist(req.user._id);
    const exists = wishlist.items.some((i) => String(i.product) === String(productId));

    if (!exists) {
      wishlist.items.push({ product: product._id });
      await wishlist.save();
    }

    const products = await formatWishlist(wishlist);
    return sendSuccess(res, {
      statusCode: exists ? 200 : 201,
      message: exists ? "Product is already in your wishlist." : "Product added to wishlist.",
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/wishlist/:productId
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const wishlist = await getOrCreateWishlist(req.user._id);
    wishlist.items = wishlist.items.filter((i) => String(i.product) !== String(productId));
    await wishlist.save();

    const products = await formatWishlist(wishlist);
    return sendSuccess(res, {
      message: "Removed from wishlist.",
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/wishlist
exports.clearWishlist = async (req, res, next) => {
  try {
    const wishlist = await getOrCreateWishlist(req.user._id);
    wishlist.items = [];
    await wishlist.save();

    return sendSuccess(res, {
      message: "Wishlist cleared.",
      data: [],
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/wishlist/merge (Migrate localStorage wishlist items)
exports.mergeWishlist = async (req, res, next) => {
  try {
    const productIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const wishlist = await getOrCreateWishlist(req.user._id);
    const existingSet = new Set(wishlist.items.map((i) => String(i.product)));

    const validIds = productIds.filter(isValidObjectId);
    if (validIds.length > 0) {
      const approvedProducts = await Product.find({
        _id: { $in: validIds },
        status: "approved",
      }).select("_id");

      for (const p of approvedProducts) {
        if (!existingSet.has(String(p._id))) {
          wishlist.items.push({ product: p._id });
          existingSet.add(String(p._id));
        }
      }
      await wishlist.save();
    }

    const products = await formatWishlist(wishlist);
    return sendSuccess(res, {
      message: "Wishlist synced successfully.",
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/wishlist/:productId/move-to-cart
exports.moveToCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const product = await Product.findById(productId);
    if (!product || product.status !== "approved") {
      return next(new AppError("Product is currently unavailable.", 404));
    }

    if (!product.madeToOrder && product.stock < 1) {
      return next(new AppError("This product is currently out of stock.", 409));
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingCartItem = cart.items.find(
      (item) => String(item.product) === String(product._id) && !item.variantId
    );
    if (existingCartItem) {
      if (product.madeToOrder || existingCartItem.quantity + 1 <= product.stock) {
        existingCartItem.quantity += 1;
      }
    } else {
      cart.items.push({ product: product._id, quantity: 1 });
    }
    await cart.save();

    const wishlist = await getOrCreateWishlist(req.user._id);
    wishlist.items = wishlist.items.filter((i) => String(i.product) !== String(productId));
    await wishlist.save();

    const products = await formatWishlist(wishlist);
    return sendSuccess(res, {
      message: "Moved product to cart.",
      data: products,
    });
  } catch (error) {
    return next(error);
  }
};
