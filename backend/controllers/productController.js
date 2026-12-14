// Controller for product discovery, details, and artisan/admin product management.

const Product = require("../models/Product");
const Category = require("../models/Category");
const Artisan = require("../models/Artisan");
const Order = require("../models/Order");
const Review = require("../models/Review");
const Interaction = require("../models/Interaction");
const { sendSuccess, buildPagination, AppError } = require("../utils/apiResponse");
const { isValidObjectId, slugify, toPaise } = require("../validators/commonValidators");
const { uploadBuffer, deleteAsset } = require("../config/cloudinary");
const { getBusinessConfig } = require("../config/constants");
const { logAudit } = require("../services/auditService");

const createUniqueProductSlug = async (title) => {
  const base = slugify(title) || `craft-${Date.now()}`;
  let candidate = base;
  let counter = 1;
  while (await Product.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

const parseArrayField = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return value.split(",").map((v) => v.trim()).filter(Boolean);
    }
  }
  return [];
};

const parseVariantsField = (value) => {
  if (!value) return [];
  let list = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  return list
    .filter((v) => v && v.name && v.option)
    .map((v) => ({
      sku: String(v.sku || "").trim(),
      name: String(v.name).trim(),
      option: String(v.option).trim(),
      pricePaise:
        v.pricePaise !== undefined && v.pricePaise !== null && v.pricePaise !== ""
          ? toPaise(v.pricePaise, { alreadyPaise: true })
          : undefined,
      stock: Math.max(0, Number.parseInt(v.stock ?? 0, 10) || 0),
      isActive: v.isActive !== undefined ? Boolean(v.isActive) : true,
    }));
};

// GET /api/v1/products
exports.getProducts = async (req, res, next) => {
  try {
    const {
      q,
      category,
      state,
      artisan,
      minPrice,
      maxPrice,
      minPricePaise,
      maxPricePaise,
      minRating,
      inStock,
      featured,
      trending,
      sort = "newest",
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { status: "approved" };

    // Category filter (accepts ID, slug, or name)
    if (category && category !== "all" && category !== "All") {
      if (isValidObjectId(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({
          $or: [
            { slug: String(category).toLowerCase().trim() },
            { name: new RegExp(`^${String(category).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
          ],
        }).select("_id");
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return sendSuccess(res, {
            message: "Products fetched successfully.",
            data: [],
            pagination: buildPagination({ page, limit, total: 0 }),
          });
        }
      }
    }

    // State/Region filter
    if (state && state !== "all" && state !== "All") {
      filter.originState = new RegExp(
        `^${String(state).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
    }

    // Artisan filter (ID or slug)
    if (artisan) {
      if (isValidObjectId(artisan)) {
        filter.artisan = artisan;
      } else {
        const artDoc = await Artisan.findOne({ slug: String(artisan).toLowerCase().trim() }).select("_id");
        if (artDoc) filter.artisan = artDoc._id;
      }
    }

    // Price range filter (supports paise explicitly or INR)
    const minP =
      minPricePaise !== undefined && minPricePaise !== ""
        ? Number(minPricePaise)
        : minPrice !== undefined && minPrice !== ""
        ? Math.round(Number(minPrice) * 100)
        : null;
    const maxP =
      maxPricePaise !== undefined && maxPricePaise !== ""
        ? Number(maxPricePaise)
        : maxPrice !== undefined && maxPrice !== ""
        ? Math.round(Number(maxPrice) * 100)
        : null;

    if (minP !== null && Number.isFinite(minP)) {
      filter.pricePaise = { ...(filter.pricePaise || {}), $gte: minP };
    }
    if (maxP !== null && Number.isFinite(maxP)) {
      filter.pricePaise = { ...(filter.pricePaise || {}), $lte: maxP };
    }

    if (minRating !== undefined && minRating !== "") {
      const ratingVal = Number(minRating);
      if (Number.isFinite(ratingVal) && ratingVal > 0) {
        filter.ratingAverage = { $gte: ratingVal };
      }
    }

    if (inStock === "true") {
      filter.$or = [{ stock: { $gt: 0 } }, { madeToOrder: true }];
    }

    if (featured === "true") filter.isFeatured = true;
    if (trending === "true") filter.isTrending = true;

    // Text search across product fields + artisan businessName
    if (q && String(q).trim()) {
      const safeQ = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safeQ, "i");
      const matchingArtisans = await Artisan.find({
        $or: [{ businessName: regex }, { craftSpecialization: regex }],
      }).select("_id");
      const artisanIds = matchingArtisans.map((a) => a._id);

      const searchClause = [
        { title: regex },
        { description: regex },
        { craftingTechnique: regex },
        { originState: regex },
        { tags: regex },
      ];
      if (artisanIds.length > 0) {
        searchClause.push({ artisan: { $in: artisanIds } });
      }

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
        delete filter.$or;
      } else {
        filter.$or = searchClause;
      }
    }

    let sortObj = { createdAt: -1 };
    switch (sort) {
      case "price_asc":
      case "low":
        sortObj = { pricePaise: 1 };
        break;
      case "price_desc":
      case "high":
        sortObj = { pricePaise: -1 };
        break;
      case "popularity":
        sortObj = { soldCount: -1, viewsCount: -1, ratingAverage: -1 };
        break;
      case "rating":
        sortObj = { ratingAverage: -1, ratingCount: -1 };
        break;
      case "featured":
        sortObj = { isFeatured: -1, isTrending: -1, soldCount: -1 };
        break;
      case "newest":
      case "new":
      default:
        sortObj = { createdAt: -1 };
        break;
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 12));
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .populate("artisan", "businessName slug state district verificationStatus ratingAverage")
        .sort(sortObj)
        .skip(skip)
        .limit(safeLimit),
      Product.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Products fetched successfully.",
      data: products,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/products/:idOrSlug
exports.getProductByIdOrSlug = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: String(idOrSlug).toLowerCase() };

    const product = await Product.findOne(query)
      .populate("category", "name slug")
      .populate(
        "artisan",
        "businessName slug tagline bio state district experienceYears profileImage verificationStatus ratingAverage ratingCount"
      );

    if (!product) {
      return next(new AppError("Product not found.", 404));
    }

    const isOwner =
      req.user &&
      ((product.createdBy && product.createdBy.toString() === req.user._id.toString()) ||
        (req.artisan && product.artisan && product.artisan._id.toString() === req.artisan._id.toString()));
    const isAdmin = req.user && req.user.accountType === "admin";

    if (product.status !== "approved" && !isOwner && !isAdmin) {
      return next(new AppError("Product is not currently available.", 404));
    }

    // Track view non-blockingly
    Product.updateOne({ _id: product._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
    if (req.user) {
      Interaction.create({ user: req.user._id, product: product._id, type: "view" }).catch(() => {});
    }

    const [relatedProducts, reviews] = await Promise.all([
      Product.find({
        _id: { $ne: product._id },
        status: "approved",
        $or: [{ category: product.category?._id }, { originState: product.originState }],
      })
        .populate("category", "name slug")
        .populate("artisan", "businessName slug state verificationStatus")
        .limit(4),
      Review.find({ product: product._id, status: "published" })
        .populate("user", "fullName avatar")
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    return sendSuccess(res, {
      message: "Product fetched successfully.",
      data: {
        product,
        relatedProducts,
        reviews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/products/artisan/mine
exports.getArtisanOwnProducts = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const { status, q, page = 1, limit = 20 } = req.query;
    const filter = { artisan: artisan._id };
    if (status && status !== "all") filter.status = status;
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.title = regex;
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Product.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Artisan products fetched successfully.",
      data: products,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/products (Artisan or Admin)
exports.createProduct = async (req, res, next) => {
  try {
    let artisan = req.artisan;
    if (!artisan && req.user.accountType === "artisan") {
      artisan = await Artisan.findOne({ user: req.user._id });
    }
    if (!artisan && req.user.accountType === "admin" && req.body.artisanId) {
      artisan = await Artisan.findById(req.body.artisanId);
    }

    if (!artisan) {
      return next(new AppError("Artisan profile is required to create products.", 400));
    }

    // C2.2: Enforce artisan verification status on product creation
    if (artisan.verificationStatus === "rejected") {
      return next(new AppError("Rejected artisans cannot create products. Please contact admin support.", 403));
    }

    if (artisan.verificationStatus !== "approved") {
      // Pending or under_review artisans may only save drafts
      saveAsDraft = true;
    }

    const {
      title,
      shortDescription,
      description,
      category,
      pricePaise,
      price,
      discountPricePaise,
      discountPrice,
      stock,
      lowStockThreshold,
      materials,
      dimensions,
      weightGrams,
      craftingTechnique,
      originState,
      originDistrict,
      careInstructions,
      manufacturingTimeDays,
      madeToOrder,
      badge,
      tags,
      variants,
      images: bodyImages,
      saveAsDraft,
    } = req.body;

    if (!title || String(title).trim().length < 3) {
      return next(new AppError("Product title must be at least 3 characters.", 400));
    }
    if (!description || String(description).trim().length < 10) {
      return next(new AppError("Product description must be at least 10 characters.", 400));
    }

    if (!isValidObjectId(category)) {
      return next(new AppError("Valid category ID is required.", 400));
    }
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc || !categoryDoc.isActive) {
      return next(new AppError("Selected category does not exist or is inactive.", 400));
    }

    const resolvedPricePaise =
      pricePaise !== undefined && pricePaise !== ""
        ? toPaise(pricePaise, { alreadyPaise: true })
        : toPaise(price, { alreadyPaise: false });

    if (!resolvedPricePaise || resolvedPricePaise < 100) {
      return next(new AppError("Valid product price (at least ₹1) is required.", 400));
    }

    let resolvedDiscountPaise = null;
    if (discountPricePaise !== undefined && discountPricePaise !== null && discountPricePaise !== "") {
      resolvedDiscountPaise = toPaise(discountPricePaise, { alreadyPaise: true });
    } else if (discountPrice !== undefined && discountPrice !== null && discountPrice !== "") {
      resolvedDiscountPaise = toPaise(discountPrice, { alreadyPaise: false });
    }

    if (resolvedDiscountPaise !== null && resolvedDiscountPaise >= resolvedPricePaise) {
      return next(new AppError("Discount price must be less than the regular price.", 400));
    }

    const resolvedStock = Number.parseInt(stock ?? 0, 10);
    if (!Number.isInteger(resolvedStock) || resolvedStock < 0) {
      return next(new AppError("Stock must be a non-negative integer.", 400));
    }

    // Handle uploaded files or pre-uploaded URLs
    const images = [];
    if (Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        const uploaded = await uploadBuffer(file.buffer, {
          folder: "swadeshi/products",
          originalName: file.originalname,
          isPrivate: false,
        });
        images.push({
          url: uploaded.url,
          publicId: uploaded.publicId,
          storage: uploaded.storage,
          alt: String(title).trim(),
        });
      }
    } else if (bodyImages) {
      const parsedImgs = typeof bodyImages === "string" ? JSON.parse(bodyImages) : bodyImages;
      if (Array.isArray(parsedImgs)) {
        for (const img of parsedImgs) {
          if (typeof img === "string" && img.trim()) {
            images.push({ url: img.trim(), storage: "external", alt: String(title).trim() });
          } else if (img && img.url) {
            images.push({
              url: img.url,
              publicId: img.publicId || "",
              storage: img.storage || "external",
              alt: img.alt || String(title).trim(),
            });
          }
        }
      }
    }

    const config = getBusinessConfig();
    let initialStatus = "approved";
    if (saveAsDraft === true || saveAsDraft === "true") {
      initialStatus = "draft";
    } else if (req.user.accountType !== "admin" && config.requireProductApproval) {
      initialStatus = "pending";
    }

    const slug = await createUniqueProductSlug(title);
    const product = await Product.create({
      artisan: artisan._id,
      createdBy: req.user._id,
      category: categoryDoc._id,
      title: String(title).trim(),
      slug,
      shortDescription: String(shortDescription || "").trim(),
      description: String(description).trim(),
      pricePaise: resolvedPricePaise,
      discountPricePaise: resolvedDiscountPaise,
      stock: resolvedStock,
      lowStockThreshold: Number.parseInt(lowStockThreshold ?? 5, 10) || 5,
      images,
      variants: parseVariantsField(variants),
      materials: parseArrayField(materials),
      dimensions: String(dimensions || "").trim(),
      weightGrams: Number(weightGrams) > 0 ? Number(weightGrams) : 0,
      craftingTechnique: String(craftingTechnique || "").trim(),
      originState: String(originState || artisan.state).trim(),
      originDistrict: String(originDistrict || artisan.district || "").trim(),
      careInstructions: String(careInstructions || "").trim(),
      manufacturingTimeDays: Number.parseInt(manufacturingTimeDays ?? 3, 10) || 3,
      madeToOrder: madeToOrder === true || madeToOrder === "true",
      badge: String(badge || "HANDCRAFTED").trim(),
      tags: parseArrayField(tags),
      status: initialStatus,
      moderationHistory: [
        {
          status: initialStatus,
          note:
            initialStatus === "pending"
              ? "Submitted by artisan for moderation."
              : "Created product.",
          actor: req.user._id,
        },
      ],
    });

    return sendSuccess(res, {
      statusCode: 201,
      message:
        initialStatus === "pending"
          ? "Product submitted for admin approval."
          : "Product created successfully.",
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/products/:id (Artisan owner or Admin)
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const product = await Product.findById(id);
    if (!product) {
      return next(new AppError("Product not found.", 404));
    }

    const isAdmin = req.user.accountType === "admin";
    if (!isAdmin) {
      const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
      if (!artisan || product.artisan.toString() !== artisan._id.toString()) {
        return next(new AppError("You can only modify your own products.", 403));
      }

      // C2.2: Block rejected artisans from updating products
      if (artisan.verificationStatus === "rejected") {
        return next(new AppError("Rejected artisans cannot update products. Please contact admin support.", 403));
      }

      // C2.2: Pending/under_review artisans cannot submit products for moderation
      if (!isAdmin && status !== undefined && status === "pending" && artisan.verificationStatus !== "approved") {
        return next(new AppError("Pending artisans may only save drafts. Submit for approval after your artisan account is verified.", 403));
      }
    }

    const {
      title,
      shortDescription,
      description,
      category,
      pricePaise,
      price,
      discountPricePaise,
      discountPrice,
      stock,
      lowStockThreshold,
      materials,
      dimensions,
      weightGrams,
      craftingTechnique,
      originState,
      originDistrict,
      careInstructions,
      manufacturingTimeDays,
      madeToOrder,
      badge,
      tags,
      variants,
      images: bodyImages,
      status,
    } = req.body;

    if (title !== undefined && String(title).trim().length >= 3) {
      product.title = String(title).trim();
    }
    if (shortDescription !== undefined) product.shortDescription = String(shortDescription).trim();
    if (description !== undefined && String(description).trim().length >= 10) {
      product.description = String(description).trim();
    }
    if (category !== undefined) {
      if (!isValidObjectId(category)) {
        return next(new AppError("Invalid category ID.", 400));
      }
      const cat = await Category.findById(category);
      if (!cat) return next(new AppError("Category not found.", 404));
      product.category = cat._id;
    }

    if (pricePaise !== undefined && pricePaise !== "") {
      const p = toPaise(pricePaise, { alreadyPaise: true });
      if (!p || p < 100) return next(new AppError("Invalid pricePaise.", 400));
      product.pricePaise = p;
    } else if (price !== undefined && price !== "") {
      const p = toPaise(price, { alreadyPaise: false });
      if (!p || p < 100) return next(new AppError("Invalid price.", 400));
      product.pricePaise = p;
    }

    if (discountPricePaise !== undefined) {
      product.discountPricePaise =
        discountPricePaise === null || discountPricePaise === ""
          ? null
          : toPaise(discountPricePaise, { alreadyPaise: true });
    } else if (discountPrice !== undefined) {
      product.discountPricePaise =
        discountPrice === null || discountPrice === ""
          ? null
          : toPaise(discountPrice, { alreadyPaise: false });
    }

    if (
      product.discountPricePaise !== null &&
      product.discountPricePaise >= product.pricePaise
    ) {
      return next(new AppError("Discount price must be less than regular price.", 400));
    }

    if (stock !== undefined) {
      const s = Number.parseInt(stock, 10);
      if (!Number.isInteger(s) || s < 0) {
        return next(new AppError("Stock must be a non-negative integer.", 400));
      }
      product.stock = s;
    }

    if (lowStockThreshold !== undefined) {
      product.lowStockThreshold = Math.max(0, Number.parseInt(lowStockThreshold, 10) || 5);
    }
    if (materials !== undefined) product.materials = parseArrayField(materials);
    if (dimensions !== undefined) product.dimensions = String(dimensions).trim();
    if (weightGrams !== undefined) product.weightGrams = Math.max(0, Number(weightGrams) || 0);
    if (craftingTechnique !== undefined) product.craftingTechnique = String(craftingTechnique).trim();
    if (originState !== undefined) product.originState = String(originState).trim();
    if (originDistrict !== undefined) product.originDistrict = String(originDistrict).trim();
    if (careInstructions !== undefined) product.careInstructions = String(careInstructions).trim();
    if (manufacturingTimeDays !== undefined) {
      product.manufacturingTimeDays = Math.max(0, Number.parseInt(manufacturingTimeDays, 10) || 0);
    }
    if (madeToOrder !== undefined) {
      product.madeToOrder = madeToOrder === true || madeToOrder === "true";
    }
    if (badge !== undefined) product.badge = String(badge).trim();
    if (tags !== undefined) product.tags = parseArrayField(tags);
    if (variants !== undefined) product.variants = parseVariantsField(variants);

    // Replace/append images and clean up orphaned assets
    const previousImages = [...(product.images || [])];
    let updatedImages = null;

    if (bodyImages !== undefined) {
      const parsedImgs = typeof bodyImages === "string" ? JSON.parse(bodyImages) : bodyImages;
      if (Array.isArray(parsedImgs)) {
        updatedImages = parsedImgs
          .map((img) =>
            typeof img === "string"
              ? { url: img, storage: "external", alt: product.title }
              : {
                  url: img.url,
                  publicId: img.publicId || "",
                  storage: img.storage || "external",
                  alt: img.alt || product.title,
                }
          )
          .filter((img) => Boolean(img.url));
      }
    }

    if (Array.isArray(req.files) && req.files.length > 0) {
      const uploadedList = [];
      for (const file of req.files) {
        const uploaded = await uploadBuffer(file.buffer, {
          folder: "swadeshi/products",
          originalName: file.originalname,
          isPrivate: false,
        });
        uploadedList.push({
          url: uploaded.url,
          publicId: uploaded.publicId,
          storage: uploaded.storage,
          alt: product.title,
        });
      }
      updatedImages = [...(updatedImages ?? previousImages), ...uploadedList];
    }

    if (updatedImages !== null) {
      const keptIds = new Set(updatedImages.map((img) => img.publicId).filter(Boolean));
      for (const prev of previousImages) {
        if (prev.publicId && !keptIds.has(prev.publicId)) {
          await deleteAsset(prev.publicId, { storage: prev.storage || "local" });
        }
      }
      product.images = updatedImages;
    }

    // Artisans may only toggle between draft/pending/archived; only admins can approve directly
    if (status !== undefined) {
      if (isAdmin && ["draft", "pending", "approved", "rejected", "archived"].includes(status)) {
        product.status = status;
      } else if (!isAdmin && ["draft", "pending", "archived"].includes(status)) {
        product.status = status;
      }
    }

    await product.save();

    return sendSuccess(res, {
      message: "Product updated successfully.",
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/products/:id (Artisan owner or Admin)
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const product = await Product.findById(id);
    if (!product) {
      return next(new AppError("Product not found.", 404));
    }

    const isAdmin = req.user.accountType === "admin";
    if (!isAdmin) {
      const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
      if (!artisan || product.artisan.toString() !== artisan._id.toString()) {
        return next(new AppError("You can only delete your own products.", 403));
      }
    }

    // Archive if referenced in existing orders so order snapshots stay linked; otherwise delete & clean up images
    const hasOrders = await Order.exists({ "items.product": product._id });
    if (hasOrders) {
      product.status = "archived";
      await product.save();
      return sendSuccess(res, {
        message: "Product archived because it is linked to historical orders.",
        data: { archived: true, productId: product._id },
      });
    }

    for (const img of product.images || []) {
      if (img.publicId) {
        await deleteAsset(img.publicId, { storage: img.storage || "local" });
      }
    }

    await product.deleteOne();

    if (isAdmin) {
      await logAudit({
        actor: req.user._id,
        actorRole: req.user.accountType,
        action: "PRODUCT_DELETED",
        targetModel: "Product",
        targetId: product._id,
        summary: `Deleted product "${product.title}"`,
        req,
      });
    }

    return sendSuccess(res, {
      message: "Product deleted successfully.",
      data: { deleted: true, productId: product._id },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/products/:id/report (Authenticated user)
exports.reportProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid product ID.", 400));
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $inc: { reportedCount: 1 } },
      { new: true }
    );
    if (!product) {
      return next(new AppError("Product not found.", 404));
    }

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "PRODUCT_REPORTED",
      targetModel: "Product",
      targetId: product._id,
      summary: `Product "${product.title}" reported: ${String(req.body?.reason || "No reason specified").slice(0, 140)}`,
      req,
    });

    return sendSuccess(res, {
      message: "Thank you. Your report has been submitted for moderation review.",
      data: { reportedCount: product.reportedCount },
    });
  } catch (error) {
    return next(error);
  }
};
