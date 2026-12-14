// Public homepage & marketplace aggregation endpoint (real MongoDB data, zero hardcoded stats).

const Product = require("../models/Product");
const Category = require("../models/Category");
const Artisan = require("../models/Artisan");
const Review = require("../models/Review");
const Banner = require("../models/Banner");
const { sendSuccess } = require("../utils/apiResponse");

// GET /api/v1/public/homepage
exports.getHomepageData = async (_req, res, next) => {
  try {
    const [
      categories,
      featuredProducts,
      trendingProducts,
      featuredArtisans,
      testimonials,
      banners,
      totalApprovedProducts,
      totalVerifiedArtisans,
      statesRepresented,
    ] = await Promise.all([
      Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).limit(10).lean(),
      Product.find({ status: "approved", isFeatured: true })
        .populate("category", "name slug")
        .populate("artisan", "businessName slug state verificationStatus")
        .sort({ soldCount: -1, createdAt: -1 })
        .limit(8),
      Product.find({ status: "approved", isTrending: true })
        .populate("category", "name slug")
        .populate("artisan", "businessName slug state verificationStatus")
        .sort({ viewsCount: -1, soldCount: -1 })
        .limit(8),
      Artisan.find({ isActive: true, verificationStatus: "approved" })
        .sort({ isFeatured: -1, ratingAverage: -1, totalSalesCount: -1 })
        .limit(6)
        .select("businessName slug tagline bio story craftSpecialization state district experienceYears profileImage verificationStatus ratingAverage ratingCount"),
      Review.find({ status: "published", rating: { $gte: 4 } })
        .populate("user", "fullName avatar")
        .populate("product", "title slug originState")
        .sort({ isVerifiedPurchase: -1, createdAt: -1 })
        .limit(6),
      Banner.find({ isActive: true }).sort({ displayOrder: 1 }),
      Product.countDocuments({ status: "approved" }),
      Artisan.countDocuments({ isActive: true, verificationStatus: "approved" }),
      Product.distinct("originState", { status: "approved" }),
    ]);

    return sendSuccess(res, {
      message: "Homepage marketplace data fetched successfully.",
      data: {
        stats: {
          approvedProductsCount: totalApprovedProducts,
          verifiedArtisansCount: totalVerifiedArtisans,
          statesCount: statesRepresented.filter(Boolean).length,
          categoriesCount: categories.length,
        },
        categories,
        featuredProducts,
        trendingProducts,
        featuredArtisans,
        testimonials,
        banners,
      },
    });
  } catch (error) {
    return next(error);
  }
};
