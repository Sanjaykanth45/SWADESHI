// Controller for homepage & promotional banners.

const Banner = require("../models/Banner");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");

// GET /api/v1/banners (Public active banners)
exports.getActiveBanners = async (req, res, next) => {
  try {
    const includeAll = req.query.all === "true" && req.user?.accountType === "admin";
    const filter = includeAll ? {} : { isActive: true };
    if (req.query.placement) {
      filter.placement = req.query.placement;
    }

    const banners = await Banner.find(filter).sort({ displayOrder: 1, createdAt: -1 });
    return sendSuccess(res, {
      message: "Banners fetched successfully.",
      data: banners,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/banners (Admin)
exports.createBanner = async (req, res, next) => {
  try {
    const { title, subtitle, eyebrow, ctaText, ctaLink, imageUrl, placement, displayOrder, isActive } =
      req.body;
    if (!title || !imageUrl) {
      return next(new AppError("Banner title and imageUrl are required.", 400));
    }

    const banner = await Banner.create({
      title: String(title).trim(),
      subtitle: String(subtitle || "").trim(),
      eyebrow: String(eyebrow || "").trim(),
      ctaText: String(ctaText || "Explore Collection").trim(),
      ctaLink: String(ctaLink || "/discover").trim(),
      imageUrl: String(imageUrl).trim(),
      placement: ["hero", "promo", "category_strip"].includes(placement) ? placement : "promo",
      displayOrder: Number.isFinite(Number(displayOrder)) ? Number(displayOrder) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Banner created successfully.",
      data: banner,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/banners/:id (Admin)
exports.updateBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid banner ID.", 400));

    const banner = await Banner.findById(id);
    if (!banner) return next(new AppError("Banner not found.", 404));

    const { title, subtitle, eyebrow, ctaText, ctaLink, imageUrl, placement, displayOrder, isActive } =
      req.body;
    if (title !== undefined) banner.title = String(title).trim();
    if (subtitle !== undefined) banner.subtitle = String(subtitle).trim();
    if (eyebrow !== undefined) banner.eyebrow = String(eyebrow).trim();
    if (ctaText !== undefined) banner.ctaText = String(ctaText).trim();
    if (ctaLink !== undefined) banner.ctaLink = String(ctaLink).trim();
    if (imageUrl !== undefined) banner.imageUrl = String(imageUrl).trim();
    if (placement !== undefined && ["hero", "promo", "category_strip"].includes(placement)) {
      banner.placement = placement;
    }
    if (displayOrder !== undefined && Number.isFinite(Number(displayOrder))) {
      banner.displayOrder = Number(displayOrder);
    }
    if (isActive !== undefined) banner.isActive = Boolean(isActive);

    await banner.save();

    return sendSuccess(res, {
      message: "Banner updated successfully.",
      data: banner,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/banners/:id (Admin)
exports.deleteBanner = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid banner ID.", 400));

    const banner = await Banner.findByIdAndDelete(id);
    if (!banner) return next(new AppError("Banner not found.", 404));

    return sendSuccess(res, {
      message: "Banner deleted successfully.",
      data: { deletedId: id },
    });
  } catch (error) {
    return next(error);
  }
};
