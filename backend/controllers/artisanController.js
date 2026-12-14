// Controller for public artisan discovery and private artisan seller portal operations.

const Artisan = require("../models/Artisan");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Review = require("../models/Review");
const Payout = require("../models/Payout");
const ReturnRequest = require("../models/ReturnRequest");
const Verification = require("../models/Verification");
const { sendSuccess, buildPagination, AppError } = require("../utils/apiResponse");
const { isValidObjectId, isValidIndianPincode } = require("../validators/commonValidators");
const { uploadBuffer } = require("../config/cloudinary");
const { createNotification } = require("../services/notificationService");

const ARTISAN_ALLOWED_ITEM_TRANSITIONS = {
  Pending: ["Confirmed", "Processing"],
  Confirmed: ["Processing", "Shipped"],
  Processing: ["Shipped"],
  Shipped: ["Out for Delivery", "Delivered"],
  "Out for Delivery": ["Delivered"],
};

const deriveUnifiedOrderStatus = (items, currentOrderStatus) => {
  if (["Cancelled", "Refunded", "Returned"].includes(currentOrderStatus)) {
    return currentOrderStatus;
  }
  const statuses = items.map((item) => item.fulfillmentStatus);
  if (statuses.every((s) => s === "Delivered")) return "Delivered";
  if (statuses.every((s) => ["Out for Delivery", "Delivered"].includes(s))) {
    return "Out for Delivery";
  }
  if (statuses.every((s) => ["Shipped", "Out for Delivery", "Delivered"].includes(s))) {
    return "Shipped";
  }
  if (statuses.some((s) => ["Processing", "Shipped", "Out for Delivery", "Delivered"].includes(s))) {
    return "Processing";
  }
  if (statuses.some((s) => s === "Confirmed")) {
    return "Confirmed";
  }
  return currentOrderStatus;
};

// GET /api/v1/artisans (Public)
exports.getArtisans = async (req, res, next) => {
  try {
    const { state, craft, q, featured, verifiedOnly = "true", page = 1, limit = 12 } = req.query;

    const filter = { isActive: true };
    if (verifiedOnly === "true") {
      filter.verificationStatus = "approved";
    }
    if (state && state !== "all") {
      filter.state = new RegExp(`^${String(state).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }
    if (craft && craft !== "all") {
      filter.craftSpecialization = new RegExp(
        String(craft).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
    }
    if (featured === "true") filter.isFeatured = true;
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { businessName: regex },
        { craftSpecialization: regex },
        { state: regex },
        { district: regex },
      ];
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 12));
    const skip = (safePage - 1) * safeLimit;

    const [artisans, total] = await Promise.all([
      Artisan.find(filter)
        .populate("user", "fullName avatar")
        .populate("categories", "name slug")
        .sort({ isFeatured: -1, ratingAverage: -1, totalSalesCount: -1 })
        .skip(skip)
        .limit(safeLimit),
      Artisan.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Artisans fetched successfully.",
      data: artisans,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/regions (Public - aggregates approved artisans & products by state)
exports.getRegionalCraftSummary = async (_req, res, next) => {
  try {
    const [artisanByState, productsByState] = await Promise.all([
      Artisan.aggregate([
        { $match: { isActive: true, verificationStatus: "approved" } },
        {
          $group: {
            _id: "$state",
            artisanCount: { $sum: 1 },
            crafts: { $addToSet: "$craftSpecialization" },
          },
        },
        { $sort: { artisanCount: -1 } },
      ]),
      Product.aggregate([
        { $match: { status: "approved" } },
        {
          $group: {
            _id: "$originState",
            productCount: { $sum: 1 },
            sampleImage: { $first: { $arrayElemAt: ["$images.url", 0] } },
          },
        },
      ]),
    ]);

    const productMap = new Map(productsByState.map((p) => [p._id, p]));
    const stateSet = new Set([
      ...artisanByState.map((a) => a._id),
      ...productsByState.map((p) => p._id),
    ]);

    const regions = Array.from(stateSet)
      .filter(Boolean)
      .map((stateName) => {
        const art = artisanByState.find((a) => a._id === stateName);
        const prod = productMap.get(stateName);
        return {
          state: stateName,
          artisanCount: art?.artisanCount || 0,
          productCount: prod?.productCount || 0,
          crafts: art?.crafts || [],
          sampleImage: prod?.sampleImage || "",
        };
      })
      .sort((a, b) => b.productCount + b.artisanCount - (a.productCount + a.artisanCount));

    return sendSuccess(res, {
      message: "Regional craft summary fetched successfully.",
      data: regions,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/:idOrSlug (Public)
exports.getArtisanProfilePublic = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: String(idOrSlug).toLowerCase() };

    const artisan = await Artisan.findOne({ ...query, isActive: true })
      .populate("user", "fullName avatar")
      .populate("categories", "name slug");

    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const [products, reviews] = await Promise.all([
      Product.find({ artisan: artisan._id, status: "approved" })
        .populate("category", "name slug")
        .sort({ isFeatured: -1, createdAt: -1 }),
      Review.find({ artisan: artisan._id, status: "published" })
        .populate("user", "fullName avatar")
        .populate("product", "title slug")
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    return sendSuccess(res, {
      message: "Artisan profile fetched successfully.",
      data: {
        artisan,
        products,
        reviews,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/me/dashboard (Artisan)
exports.getArtisanDashboard = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      productStatsAgg,
      lowStockProducts,
      artisanOrders,
      monthlySalesAgg,
      verification,
    ] = await Promise.all([
      Product.aggregate([
        { $match: { artisan: artisan._id } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),
      Product.find({
        artisan: artisan._id,
        status: { $in: ["approved", "pending"] },
        madeToOrder: false,
        $expr: { $lte: ["$stock", "$lowStockThreshold"] },
      })
        .select("title stock lowStockThreshold pricePaise status")
        .limit(8),
      Order.find({ "items.artisan": artisan._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Order.aggregate([
        {
          $match: {
            "items.artisan": artisan._id,
            createdAt: { $gte: sixMonthsAgo },
            orderStatus: { $nin: ["Cancelled", "Refunded"] },
          },
        },
        { $unwind: "$items" },
        {
          $match: {
            "items.artisan": artisan._id,
            "items.fulfillmentStatus": { $nin: ["Cancelled", "Refunded"] },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            revenuePaise: { $sum: "$items.lineTotalPaise" },
            unitsSold: { $sum: "$items.quantity" },
            ordersCount: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Verification.findOne({ artisan: artisan._id }).select("status adminNotes updatedAt"),
    ]);

    const productCounts = productStatsAgg.reduce(
      (acc, cur) => {
        acc[cur._id] = cur.count;
        acc.total += cur.count;
        return acc;
      },
      { total: 0, approved: 0, pending: 0, draft: 0, rejected: 0, archived: 0 }
    );

    let totalOrders = 0;
    let pendingOrders = 0;
    let completedOrders = 0;
    let grossRevenuePaise = 0;
    let netEarningsPaise = 0;

    const recentOrders = [];
    for (const order of artisanOrders) {
      const myItems = (order.items || []).filter(
        (item) => String(item.artisan) === String(artisan._id)
      );
      if (myItems.length === 0) continue;

      totalOrders += 1;
      const itemTotalPaise = myItems.reduce((sum, i) => sum + i.lineTotalPaise, 0);
      const commissionRateBps = myItems[0]?.commissionRateBpsSnapshot ?? artisan.commissionRateBps ?? 1000;
      const commissionPaise = Math.round((itemTotalPaise * commissionRateBps) / 10000);

      const allDelivered = myItems.every((i) => i.fulfillmentStatus === "Delivered");
      const anyActivePending = myItems.some((i) =>
        ["Pending", "Confirmed", "Processing", "Shipped", "Out for Delivery"].includes(
          i.fulfillmentStatus
        )
      );

      if (allDelivered) completedOrders += 1;
      else if (anyActivePending) pendingOrders += 1;

      if (!["Cancelled", "Refunded"].includes(order.orderStatus)) {
        grossRevenuePaise += itemTotalPaise;
        netEarningsPaise += Math.max(0, itemTotalPaise - commissionPaise);
      }

      if (recentOrders.length < 8) {
        recentOrders.push({
          _id: order._id,
          orderNumber: order.orderNumber,
          createdAt: order.createdAt,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          customerName: order.shippingAddressSnapshot?.fullName || "Customer",
          destinationState: order.shippingAddressSnapshot?.state || "",
          items: myItems,
          artisanSubtotalPaise: itemTotalPaise,
        });
      }
    }

    return sendSuccess(res, {
      message: "Artisan dashboard data fetched successfully.",
      data: {
        artisan,
        verification,
        stats: {
          totalProducts: productCounts.total,
          activeProducts: productCounts.approved,
          pendingProducts: productCounts.pending,
          draftProducts: productCounts.draft,
          totalOrders,
          pendingOrders,
          completedOrders,
          grossRevenuePaise,
          netEarningsPaise,
        },
        monthlySales: monthlySalesAgg.map((m) => ({
          year: m._id.year,
          month: m._id.month,
          label: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
          revenuePaise: m.revenuePaise,
          unitsSold: m.unitsSold,
          ordersCount: m.ordersCount,
        })),
        recentOrders,
        lowStockAlerts: lowStockProducts,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/me/profile (Artisan)
exports.getMyArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await Artisan.findOne({ user: req.user._id }).populate("categories", "name slug");
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }
    return sendSuccess(res, {
      message: "Artisan profile fetched.",
      data: artisan,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/artisans/me/profile (Artisan)
exports.updateMyArtisanProfile = async (req, res, next) => {
  try {
    const artisan = await Artisan.findOne({ user: req.user._id });
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const {
      businessName,
      tagline,
      bio,
      story,
      craftSpecialization,
      categories,
      state,
      district,
      address,
      pincode,
      experienceYears,
      payoutDetails,
    } = req.body;

    if (businessName !== undefined && String(businessName).trim()) {
      artisan.businessName = String(businessName).trim();
    }
    if (tagline !== undefined) artisan.tagline = String(tagline).trim();
    if (bio !== undefined) artisan.bio = String(bio).trim();
    if (story !== undefined) artisan.story = String(story).trim();
    if (craftSpecialization !== undefined && String(craftSpecialization).trim()) {
      artisan.craftSpecialization = String(craftSpecialization).trim();
    }
    if (Array.isArray(categories)) artisan.categories = categories.filter(isValidObjectId);
    if (state !== undefined && String(state).trim()) artisan.state = String(state).trim();
    if (district !== undefined) artisan.district = String(district).trim();
    if (address !== undefined && String(address).trim()) artisan.address = String(address).trim();
    if (pincode !== undefined) {
      if (!isValidIndianPincode(pincode)) {
        return next(new AppError("Please enter a valid 6-digit Indian PIN code.", 400));
      }
      artisan.pincode = String(pincode).trim();
    }
    if (experienceYears !== undefined && Number(experienceYears) >= 0) {
      artisan.experienceYears = Number(experienceYears);
    }
    if (payoutDetails && typeof payoutDetails === "object") {
      artisan.payoutDetails = {
        accountHolderName: String(payoutDetails.accountHolderName || artisan.payoutDetails?.accountHolderName || "").trim(),
        bankName: String(payoutDetails.bankName || artisan.payoutDetails?.bankName || "").trim(),
        accountNumberMasked: String(payoutDetails.accountNumberMasked || artisan.payoutDetails?.accountNumberMasked || "").trim(),
        ifscCode: String(payoutDetails.ifscCode || artisan.payoutDetails?.ifscCode || "").trim().toUpperCase(),
        upiId: String(payoutDetails.upiId || artisan.payoutDetails?.upiId || "").trim(),
      };
    }

    // Handle optional uploaded media fields: profileImage, coverImage, businessGallery
    if (req.files) {
      if (req.files.profileImage?.[0]) {
        const up = await uploadBuffer(req.files.profileImage[0].buffer, {
          folder: "swadeshi/artisans",
          originalName: req.files.profileImage[0].originalname,
        });
        artisan.profileImage = { url: up.url, publicId: up.publicId, storage: up.storage };
      }
      if (req.files.coverImage?.[0]) {
        const up = await uploadBuffer(req.files.coverImage[0].buffer, {
          folder: "swadeshi/artisans",
          originalName: req.files.coverImage[0].originalname,
        });
        artisan.coverImage = { url: up.url, publicId: up.publicId, storage: up.storage };
      }
      if (Array.isArray(req.files.businessGallery) && req.files.businessGallery.length > 0) {
        const uploadedGallery = await Promise.all(
          req.files.businessGallery.map((f) =>
            uploadBuffer(f.buffer, {
              folder: "swadeshi/artisans",
              originalName: f.originalname,
            })
          )
        );
        artisan.businessGallery = [
          ...(artisan.businessGallery || []),
          ...uploadedGallery.map((g) => ({ url: g.url, publicId: g.publicId, storage: g.storage })),
        ].slice(0, 10);
      }
    }

    await artisan.save();

    return sendSuccess(res, {
      message: "Artisan profile updated successfully.",
      data: artisan,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/me/orders (Artisan)
exports.getArtisanOrders = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const { status, page = 1, limit = 15 } = req.query;
    const match = { "items.artisan": artisan._id };
    if (status && status !== "all") {
      match["items"] = {
        $elemMatch: { artisan: artisan._id, fulfillmentStatus: status },
      };
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 15));
    const skip = (safePage - 1) * safeLimit;

    const [orders, total] = await Promise.all([
      Order.find(match).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Order.countDocuments(match),
    ]);

    // Filter out other artisans' items so each artisan sees only their own fulfillment lines
    const scopedOrders = orders.map((order) => {
      const artisanItems = order.items.filter(
        (item) => String(item.artisan) === String(artisan._id)
      );
      const artisanSubtotalPaise = artisanItems.reduce((sum, i) => sum + i.lineTotalPaise, 0);
      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        shippingMethod: order.shippingMethod,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        shippingAddressSnapshot: order.shippingAddressSnapshot,
        items: artisanItems,
        artisanSubtotalPaise,
        estimatedDeliveryAt: order.estimatedDeliveryAt,
      };
    });

    return sendSuccess(res, {
      message: "Artisan orders fetched successfully.",
      data: scopedOrders,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/artisans/me/orders/:orderId/items/:itemId (Artisan)
exports.updateArtisanOrderItem = async (req, res, next) => {
  try {
    const { orderId, itemId } = req.params;
    if (!isValidObjectId(orderId) || !isValidObjectId(itemId)) {
      return next(new AppError("Invalid order or item ID.", 400));
    }

    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    const item = order.items.id(itemId);
    if (!item || String(item.artisan) !== String(artisan._id)) {
      return next(new AppError("Order item not found for your artisan account.", 404));
    }

    if (["Cancelled", "Refunded", "Returned"].includes(order.orderStatus)) {
      return next(new AppError("Cannot update fulfillment for a cancelled or refunded order.", 400));
    }

    const { fulfillmentStatus, trackingNumber, carrier, trackingUrl, artisanNotes } = req.body;

    if (fulfillmentStatus && fulfillmentStatus !== item.fulfillmentStatus) {
      const allowed = ARTISAN_ALLOWED_ITEM_TRANSITIONS[item.fulfillmentStatus] || [];
      if (!allowed.includes(fulfillmentStatus)) {
        return next(
          new AppError(
            `Cannot change item status from "${item.fulfillmentStatus}" to "${fulfillmentStatus}".`,
            400
          )
        );
      }
      item.fulfillmentStatus = fulfillmentStatus;
      if (fulfillmentStatus === "Shipped" && !item.shippedAt) {
        item.shippedAt = new Date();
      }
      if (fulfillmentStatus === "Delivered") {
        item.deliveredAt = new Date();
        if (order.paymentMethod === "cod" && order.paymentStatus === "pending") {
          order.paymentStatus = "paid";
        }
      }
    }

    if (trackingNumber !== undefined) item.trackingNumber = String(trackingNumber).trim();
    if (carrier !== undefined) item.carrier = String(carrier).trim();
    if (trackingUrl !== undefined) item.trackingUrl = String(trackingUrl).trim();
    if (artisanNotes !== undefined) item.artisanNotes = String(artisanNotes).trim();

    const nextOrderStatus = deriveUnifiedOrderStatus(order.items, order.orderStatus);
    if (nextOrderStatus !== order.orderStatus) {
      order.orderStatus = nextOrderStatus;
      if (nextOrderStatus === "Delivered" && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }
    }

    order.timeline.push({
      status: item.fulfillmentStatus,
      note: `${artisan.businessName} updated "${item.titleSnapshot}" to ${item.fulfillmentStatus}${
        item.trackingNumber ? ` (Tracking: ${item.trackingNumber})` : ""
      }.`,
      actorRole: "artisan",
      actorId: req.user._id,
    });

    await order.save();

    await createNotification({
      userId: order.user,
      type: "shipment_update",
      title: `Order ${order.orderNumber} Update`,
      message: `${item.titleSnapshot} is now ${item.fulfillmentStatus}${
        item.trackingNumber ? ` · Tracking #${item.trackingNumber}` : ""
      }.`,
      link: `/orders/${order._id}`,
      sendEmailNotification: ["Shipped", "Delivered"].includes(item.fulfillmentStatus),
    });

    return sendSuccess(res, {
      message: "Order fulfillment updated successfully.",
      data: {
        orderId: order._id,
        orderStatus: order.orderStatus,
        item,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/artisans/me/earnings (Artisan)
exports.getArtisanEarnings = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const [orders, refunds, payouts] = await Promise.all([
      Order.find({
        "items.artisan": artisan._id,
        orderStatus: { $nin: ["Cancelled"] },
      }).lean(),
      ReturnRequest.find({
        artisan: artisan._id,
        status: "refunded",
      }).lean(),
      Payout.find({ artisan: artisan._id }).sort({ createdAt: -1 }).lean(),
    ]);

    let grossSalesPaise = 0;
    let platformCommissionPaise = 0;

    for (const order of orders) {
      for (const item of order.items || []) {
        if (String(item.artisan) !== String(artisan._id)) continue;
        if (item.fulfillmentStatus === "Cancelled") continue;
        grossSalesPaise += item.lineTotalPaise;
        const bps = item.commissionRateBpsSnapshot ?? artisan.commissionRateBps ?? 1000;
        platformCommissionPaise += Math.round((item.lineTotalPaise * bps) / 10000);
      }
    }

    const refundAdjustmentsPaise = refunds.reduce(
      (sum, r) => sum + (r.requestedAmountPaise || 0),
      0
    );

    const netEarningsPaise = Math.max(
      0,
      grossSalesPaise - platformCommissionPaise - refundAdjustmentsPaise
    );

    const completedSettlementPaise = payouts
      .filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + p.netEarningsPaise, 0);

    const pendingSettlementPaise = Math.max(0, netEarningsPaise - completedSettlementPaise);

    return sendSuccess(res, {
      message: "Artisan earnings fetched successfully.",
      data: {
        commissionRatePercent: (artisan.commissionRateBps || 1000) / 100,
        grossSalesPaise,
        platformCommissionPaise,
        refundAdjustmentsPaise,
        netEarningsPaise,
        completedSettlementPaise,
        pendingSettlementPaise,
        payoutHistory: payouts,
      },
    });
  } catch (error) {
    return next(error);
  }
};
