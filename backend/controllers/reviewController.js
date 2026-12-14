// Controller for verified customer product reviews & rating aggregation.

const Review = require("../models/Review");
const Product = require("../models/Product");
const Artisan = require("../models/Artisan");
const Order = require("../models/Order");
const { sendSuccess, buildPagination, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");

const recalculateRatings = async (productId, artisanId) => {
  const [prodAgg, artAgg] = await Promise.all([
    Review.aggregate([
      { $match: { product: productId, status: "published" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { artisan: artisanId, status: "published" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
  ]);

  await Promise.all([
    Product.updateOne(
      { _id: productId },
      {
        $set: {
          ratingAverage: prodAgg[0] ? Number(prodAgg[0].avg.toFixed(1)) : 0,
          ratingCount: prodAgg[0]?.count || 0,
        },
      }
    ),
    Artisan.updateOne(
      { _id: artisanId },
      {
        $set: {
          ratingAverage: artAgg[0] ? Number(artAgg[0].avg.toFixed(1)) : 0,
          ratingCount: artAgg[0]?.count || 0,
        },
      }
    ),
  ]);
};

// GET /api/v1/reviews/product/:productId (Public)
exports.getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const { page = 1, limit = 10 } = req.query;
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 10));
    const skip = (safePage - 1) * safeLimit;

    const filter = { product: productId, status: "published" };
    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("user", "fullName avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Product reviews fetched.",
      data: reviews,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/reviews/my (Customer's own reviews)
exports.getMyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .populate("product", "title slug images pricePaise")
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      message: "Your reviews fetched.",
      data: reviews,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/reviews (Authenticated customer)
exports.createOrUpdateReview = async (req, res, next) => {
  try {
    const { productId, rating, title = "", comment } = req.body;
    if (!isValidObjectId(productId)) {
      return next(new AppError("Valid product ID is required.", 400));
    }

    const parsedRating = Number.parseInt(rating, 10);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return next(new AppError("Rating must be an integer between 1 and 5.", 400));
    }

    if (!comment || String(comment).trim().length < 5) {
      return next(new AppError("Review comment must be at least 5 characters.", 400));
    }

    const product = await Product.findById(productId);
    if (!product) {
      return next(new AppError("Product not found.", 404));
    }

    if (req.artisan && String(product.artisan) === String(req.artisan._id)) {
      return next(new AppError("Artisans cannot review their own products.", 403));
    }

    // Check if customer purchased & received the product
    const deliveredOrder = await Order.findOne({
      user: req.user._id,
      "items.product": product._id,
      $or: [
        { orderStatus: "Delivered" },
        { "items.fulfillmentStatus": "Delivered" },
      ],
    }).select("_id");

    const existing = await Review.findOne({ user: req.user._id, product: product._id });
    let review;
    if (existing) {
      existing.rating = parsedRating;
      existing.title = String(title).trim();
      existing.comment = String(comment).trim();
      existing.isVerifiedPurchase = Boolean(deliveredOrder) || existing.isVerifiedPurchase;
      if (deliveredOrder) existing.order = deliveredOrder._id;
      review = await existing.save();
    } else {
      review = await Review.create({
        user: req.user._id,
        product: product._id,
        artisan: product.artisan,
        order: deliveredOrder?._id || null,
        rating: parsedRating,
        title: String(title).trim(),
        comment: String(comment).trim(),
        isVerifiedPurchase: Boolean(deliveredOrder),
      });
    }

    await recalculateRatings(product._id, product.artisan);
    await review.populate("user", "fullName avatar");

    return sendSuccess(res, {
      statusCode: existing ? 200 : 201,
      message: existing ? "Review updated successfully." : "Review submitted successfully.",
      data: review,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/reviews/:id (Review owner or Admin)
exports.deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid review ID.", 400));
    }

    const review = await Review.findById(id);
    if (!review) {
      return next(new AppError("Review not found.", 404));
    }

    if (
      req.user.accountType !== "admin" &&
      String(review.user) !== String(req.user._id)
    ) {
      return next(new AppError("You can only delete your own reviews.", 403));
    }

    const { product, artisan } = review;
    await review.deleteOne();
    await recalculateRatings(product, artisan);

    return sendSuccess(res, {
      message: "Review deleted successfully.",
      data: { deletedId: id },
    });
  } catch (error) {
    return next(error);
  }
};
