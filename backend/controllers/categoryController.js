// Controller for database-driven handicraft categories.

const Category = require("../models/Category");
const Product = require("../models/Product");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId, slugify } = require("../validators/commonValidators");
const { logAudit } = require("../services/auditService");

// GET /api/v1/categories
exports.getCategories = async (req, res, next) => {
  try {
    const includeInactive =
      req.query.includeInactive === "true" && req.user?.accountType === "admin";

    const filter = includeInactive ? {} : { isActive: true };
    if (req.query.featured === "true") {
      filter.isFeatured = true;
    }

    const categories = await Category.find(filter)
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    const productCounts = await Product.aggregate([
      { $match: { status: "approved" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);

    const countMap = new Map(productCounts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));

    return sendSuccess(res, {
      message: "Categories fetched successfully.",
      data: enriched,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/categories/:idOrSlug
exports.getCategory = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
    const category = await Category.findOne(query).lean();

    if (!category || (!category.isActive && req.user?.accountType !== "admin")) {
      return next(new AppError("Category not found.", 404));
    }

    const productCount = await Product.countDocuments({
      category: category._id,
      status: "approved",
    });

    return sendSuccess(res, {
      message: "Category fetched successfully.",
      data: { ...category, productCount },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/categories (Admin)
exports.createCategory = async (req, res, next) => {
  try {
    const { name, subtitle, description, image, displayOrder, isFeatured, isActive } = req.body;
    const cleanName = String(name || "").trim();
    if (!cleanName || cleanName.length < 2) {
      return next(new AppError("Category name is required (min 2 characters).", 400));
    }

    const slug = slugify(cleanName);
    const existing = await Category.findOne({ $or: [{ name: cleanName }, { slug }] });
    if (existing) {
      return next(new AppError("A category with this name already exists.", 409));
    }

    const category = await Category.create({
      name: cleanName,
      slug,
      subtitle: String(subtitle || "").trim(),
      description: String(description || "").trim(),
      image: typeof image === "string" ? { url: image, storage: "external" } : image || undefined,
      displayOrder: Number.isFinite(Number(displayOrder)) ? Number(displayOrder) : 0,
      isFeatured: Boolean(isFeatured),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "CATEGORY_CREATED",
      targetModel: "Category",
      targetId: category._id,
      summary: `Created category "${category.name}"`,
      req,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Category created successfully.",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/categories/:id (Admin)
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid category ID.", 400));
    }

    const category = await Category.findById(id);
    if (!category) {
      return next(new AppError("Category not found.", 404));
    }

    const { name, subtitle, description, image, displayOrder, isFeatured, isActive } = req.body;
    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (cleanName.length < 2) {
        return next(new AppError("Category name must be at least 2 characters.", 400));
      }
      category.name = cleanName;
      category.slug = slugify(cleanName);
    }
    if (subtitle !== undefined) category.subtitle = String(subtitle).trim();
    if (description !== undefined) category.description = String(description).trim();
    if (image !== undefined) {
      category.image =
        typeof image === "string" ? { url: image, storage: "external" } : image;
    }
    if (displayOrder !== undefined && Number.isFinite(Number(displayOrder))) {
      category.displayOrder = Number(displayOrder);
    }
    if (isFeatured !== undefined) category.isFeatured = Boolean(isFeatured);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "CATEGORY_UPDATED",
      targetModel: "Category",
      targetId: category._id,
      summary: `Updated category "${category.name}"`,
      req,
    });

    return sendSuccess(res, {
      message: "Category updated successfully.",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/categories/:id/status (Admin)
exports.toggleCategoryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid category ID.", 400));
    }

    const category = await Category.findById(id);
    if (!category) {
      return next(new AppError("Category not found.", 404));
    }

    category.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !category.isActive;
    await category.save();

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "CATEGORY_STATUS_CHANGED",
      targetModel: "Category",
      targetId: category._id,
      summary: `${category.isActive ? "Activated" : "Deactivated"} category "${category.name}"`,
      req,
    });

    return sendSuccess(res, {
      message: `Category ${category.isActive ? "activated" : "deactivated"} successfully.`,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
};
