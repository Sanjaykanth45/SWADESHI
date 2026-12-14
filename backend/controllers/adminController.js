// Controller for Admin Control Panel: dashboard, users, verifications, moderation, orders, returns, payouts, and reports.

const crypto = require("crypto");
const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Verification = require("../models/Verification");
const ReturnRequest = require("../models/ReturnRequest");
const Payout = require("../models/Payout");
const AuditLog = require("../models/AuditLog");
const { sendSuccess, buildPagination, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const { ORDER_STATUSES } = require("../config/constants");
const { logAudit } = require("../services/auditService");
const { createNotification } = require("../services/notificationService");

// GET /api/v1/admin/dashboard
exports.getAdminDashboard = async (_req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      totalArtisans,
      pendingArtisanApprovals,
      totalProducts,
      pendingProducts,
      totalOrders,
      salesAgg,
      refundsAgg,
      monthlyRevenueAgg,
      recentOrders,
      recentRegistrations,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments({ accountType: "customer" }),
      Artisan.countDocuments({}),
      Artisan.countDocuments({ verificationStatus: { $in: ["pending", "under_review", "more_info_required"] } }),
      Product.countDocuments({}),
      Product.countDocuments({ status: "pending" }),
      Order.countDocuments({}),
      Order.aggregate([
        { $match: { orderStatus: { $nin: ["Cancelled"] } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: null,
            grossOrderIds: { $addToSet: "$_id" },
            itemSalesPaise: { $sum: "$items.lineTotalPaise" },
            commissionPaise: {
              $sum: {
                $divide: [
                  { $multiply: ["$items.lineTotalPaise", { $ifNull: ["$items.commissionRateBpsSnapshot", 1000] }] },
                  10000,
                ],
              },
            },
          },
        },
      ]),
      ReturnRequest.aggregate([
        { $match: { status: "refunded" } },
        { $group: { _id: null, totalRefundsPaise: { $sum: "$requestedAmountPaise" } } },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sixMonthsAgo },
            orderStatus: { $nin: ["Cancelled"] },
          },
        },
        {
          $group: {
            _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
            salesPaise: { $sum: "$totalPaise" },
            ordersCount: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Order.find({})
        .populate("user", "fullName email")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      User.find({})
        .select("fullName email accountType isActive isSuspended createdAt")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      AuditLog.find({})
        .populate("actor", "fullName email accountType")
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const totalSalesPaise = Math.round(salesAgg[0]?.itemSalesPaise || 0);
    const platformRevenuePaise = Math.round(salesAgg[0]?.commissionPaise || 0);
    const totalRefundsPaise = Math.round(refundsAgg[0]?.totalRefundsPaise || 0);

    return sendSuccess(res, {
      message: "Admin dashboard metrics fetched successfully.",
      data: {
        stats: {
          totalCustomers,
          totalArtisans,
          pendingArtisanApprovals,
          totalProducts,
          pendingProducts,
          totalOrders,
          totalSalesPaise,
          platformRevenuePaise,
          totalRefundsPaise,
        },
        monthlyRevenue: monthlyRevenueAgg.map((m) => ({
          label: `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
          salesPaise: m.salesPaise,
          ordersCount: m.ordersCount,
        })),
        recentOrders,
        recentRegistrations,
        recentActivity,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/users
exports.getUsers = async (req, res, next) => {
  try {
    const { role, status, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role && role !== "all") filter.accountType = role;
    if (status === "active") {
      filter.isActive = true;
      filter.isSuspended = false;
    } else if (status === "inactive") {
      filter.isActive = false;
    } else if (status === "suspended") {
      filter.isSuspended = true;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -refreshTokens -passwordResetToken -emailVerificationToken")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      User.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Users fetched successfully.",
      data: users,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/users/:id/status
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid user ID.", 400));

    if (String(id) === String(req.user._id)) {
      return next(new AppError("You cannot deactivate or suspend your own admin account.", 400));
    }

    const user = await User.findById(id);
    if (!user) return next(new AppError("User not found.", 404));

    const { isActive, isSuspended, suspensionReason } = req.body;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (isSuspended !== undefined) user.isSuspended = Boolean(isSuspended);
    if (suspensionReason !== undefined) user.suspensionReason = String(suspensionReason).trim();

    if (!user.isActive || user.isSuspended) {
      user.refreshTokens = [];
    }
    await user.save();

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "USER_STATUS_UPDATED",
      targetModel: "User",
      targetId: user._id,
      summary: `Updated status for ${user.email}: active=${user.isActive}, suspended=${user.isSuspended}`,
      req,
    });

    return sendSuccess(res, {
      message: "User account status updated.",
      data: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/artisans
exports.getAdminArtisans = async (req, res, next) => {
  try {
    const { verificationStatus, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (verificationStatus && verificationStatus !== "all") {
      filter.verificationStatus = verificationStatus;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ businessName: regex }, { craftSpecialization: regex }, { state: regex }];
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [artisans, total] = await Promise.all([
      Artisan.find(filter)
        .populate("user", "fullName email phone isActive isSuspended")
        .sort({ createdAt: -1 })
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

// PATCH /api/v1/admin/artisans/:id/featured
exports.toggleArtisanFeatured = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid artisan ID.", 400));

    const artisan = await Artisan.findById(id);
    if (!artisan) return next(new AppError("Artisan not found.", 404));

    if (req.body.isFeatured !== undefined) artisan.isFeatured = Boolean(req.body.isFeatured);
    if (req.body.isActive !== undefined) artisan.isActive = Boolean(req.body.isActive);
    if (req.body.commissionRateBps !== undefined) {
      const bps = Number(req.body.commissionRateBps);
      if (Number.isFinite(bps) && bps >= 0 && bps <= 5000) {
        artisan.commissionRateBps = Math.round(bps);
      }
    }
    await artisan.save();

    return sendSuccess(res, {
      message: "Artisan settings updated.",
      data: artisan,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/verifications/:id
exports.getVerificationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return next(new AppError("Invalid verification ID.", 400));

    const verification = await Verification.findById(id)
      .populate("artisan", "businessName craftSpecialization state district pincode verificationStatus verifiedAt verifiedBy ratingAverage ratingCount")
      .populate("user", "fullName email phone accountType isActive");
    if (!verification) return next(new AppError("Verification record not found.", 404));

    return sendSuccess(res, {
      message: "Verification record fetched.",
      data: verification,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/verifications
exports.getVerificationRequests = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [requests, total] = await Promise.all([
      Verification.find(filter)
        .populate("artisan", "businessName craftSpecialization state district pincode verificationStatus")
        .populate("user", "fullName email phone")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Verification.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Verification requests fetched.",
      data: requests,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/verifications/:id
exports.reviewVerification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes = "" } = req.body;
    const allowed = ["under_review", "approved", "rejected", "more_info_required"];

    if (!isValidObjectId(id)) return next(new AppError("Invalid verification ID.", 400));
    if (!allowed.includes(status)) {
      return next(new AppError(`Invalid status. Must be one of: ${allowed.join(", ")}`, 400));
    }

    const verification = await Verification.findById(id);
    if (!verification) return next(new AppError("Verification record not found.", 404));

    verification.status = status;
    verification.adminNotes = String(notes).trim();
    verification.reviewedBy = req.user._id;
    verification.reviewedAt = new Date();
    verification.history.push({
      status,
      notes: verification.adminNotes || `Status updated to ${status}.`,
      reviewedBy: req.user._id,
    });
    await verification.save();

    const artisan = await Artisan.findById(verification.artisan);
    if (artisan) {
      artisan.verificationStatus = status;
      artisan.verificationNotes = verification.adminNotes;
      if (status === "approved") {
        artisan.verifiedAt = new Date();
        artisan.verifiedBy = req.user._id;
      }
      await artisan.save();
    }

    await createNotification({
      userId: verification.user,
      type: "artisan_verification",
      title: `Artisan Verification: ${status.replace(/_/g, " ").toUpperCase()}`,
      message:
        status === "approved"
          ? "Congratulations! Your artisan store is now verified on Swadeshi."
          : `Your verification status was updated to "${status}". ${verification.adminNotes}`,
      link: "/artisan/dashboard",
      sendEmailNotification: true,
    });

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "ARTISAN_VERIFICATION_REVIEWED",
      targetModel: "Verification",
      targetId: verification._id,
      summary: `Set verification for artisan ${artisan?.businessName || verification.artisan} to ${status}`,
      req,
    });

    return sendSuccess(res, {
      message: "Verification review saved.",
      data: verification,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/products
exports.getAdminProducts = async (req, res, next) => {
  try {
    const { status, reportedOnly, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;
    if (reportedOnly === "true") filter.reportedCount = { $gt: 0 };
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ title: regex }, { originState: regex }];
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("artisan", "businessName state verificationStatus")
        .populate("category", "name slug")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Product.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Admin products fetched.",
      data: products,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/products/:id/moderate
exports.moderateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes = "", isFeatured, isTrending, categoryId } = req.body;
    if (!isValidObjectId(id)) return next(new AppError("Invalid product ID.", 400));

    const product = await Product.findById(id);
    if (!product) return next(new AppError("Product not found.", 404));

    if (status !== undefined) {
      if (!["draft", "pending", "approved", "rejected", "archived"].includes(status)) {
        return next(new AppError("Invalid moderation status.", 400));
      }
      product.status = status;
      product.moderationNotes = String(notes).trim();
      product.moderationHistory.push({
        status,
        note: product.moderationNotes || `Moderated to ${status}`,
        actor: req.user._id,
      });
    }

    if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);
    if (isTrending !== undefined) product.isTrending = Boolean(isTrending);
    if (categoryId && isValidObjectId(categoryId)) {
      const cat = await Category.findById(categoryId);
      if (cat) product.category = cat._id;
    }

    await product.save();

    if (status) {
      await createNotification({
        userId: product.createdBy,
        type: "product_moderation",
        title: `Product "${product.title}" ${status}`,
        message:
          status === "approved"
            ? `Your product "${product.title}" is now live on the Swadeshi marketplace.`
            : `Moderation update for "${product.title}": ${status}. ${product.moderationNotes}`,
        link: "/artisan/products",
        sendEmailNotification: ["approved", "rejected"].includes(status),
      });

      await logAudit({
        actor: req.user._id,
        actorRole: req.user.accountType,
        action: "PRODUCT_MODERATED",
        targetModel: "Product",
        targetId: product._id,
        summary: `Moderated product "${product.title}" -> ${status}`,
        req,
      });
    }

    return sendSuccess(res, {
      message: "Product moderation updated.",
      data: product,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/orders
exports.getAdminOrders = async (req, res, next) => {
  try {
    const { status, paymentStatus, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.orderStatus = status;
    if (paymentStatus && paymentStatus !== "all") filter.paymentStatus = paymentStatus;
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { orderNumber: regex },
        { "shippingAddressSnapshot.fullName": regex },
        { "shippingAddressSnapshot.state": regex },
      ];
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "fullName email phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Order.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Admin orders fetched.",
      data: orders,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/orders/:id
exports.updateAdminOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus, note = "" } = req.body;
    if (!isValidObjectId(id)) return next(new AppError("Invalid order ID.", 400));

    const order = await Order.findById(id);
    if (!order) return next(new AppError("Order not found.", 404));

    if (orderStatus) {
      if (!ORDER_STATUSES.includes(orderStatus)) {
        return next(new AppError("Invalid order status.", 400));
      }
      order.orderStatus = orderStatus;
      order.items.forEach((item) => {
        item.fulfillmentStatus = orderStatus;
        if (orderStatus === "Delivered" && !item.deliveredAt) {
          item.deliveredAt = new Date();
        }
      });
      if (orderStatus === "Delivered" && !order.deliveredAt) {
        order.deliveredAt = new Date();
      }
      if (orderStatus === "Cancelled" && !order.cancelledAt) {
        order.cancelledAt = new Date();
      }
    }

    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
    }

    order.timeline.push({
      status: order.orderStatus,
      note: String(note || `Admin updated order to ${order.orderStatus}`).trim(),
      actorRole: "admin",
      actorId: req.user._id,
    });

    await order.save();

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "ADMIN_ORDER_UPDATED",
      targetModel: "Order",
      targetId: order._id,
      summary: `Order ${order.orderNumber} updated to status=${order.orderStatus}, payment=${order.paymentStatus}`,
      req,
    });

    return sendSuccess(res, {
      message: "Order updated by admin.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/returns
exports.getAdminReturns = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== "all") filter.status = status;

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(60, Number.parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;

    const [returns, total] = await Promise.all([
      ReturnRequest.find(filter)
        .populate("order", "orderNumber totalPaise paymentMethod paymentStatus")
        .populate("user", "fullName email")
        .populate("artisan", "businessName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      ReturnRequest.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Return requests fetched.",
      data: returns,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/returns/:id
exports.reviewReturnRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNotes = "", refundTransactionId = "" } = req.body;
    const allowed = ["approved", "rejected", "pickup_scheduled", "received", "refunded"];

    if (!isValidObjectId(id)) return next(new AppError("Invalid return request ID.", 400));
    if (!allowed.includes(status)) return next(new AppError("Invalid return status.", 400));

    const returnReq = await ReturnRequest.findById(id);
    if (!returnReq) return next(new AppError("Return request not found.", 404));

    returnReq.status = status;
    returnReq.adminNotes = String(adminNotes).trim();
    if (refundTransactionId) returnReq.refundTransactionId = String(refundTransactionId).trim();
    returnReq.reviewedBy = req.user._id;
    returnReq.reviewedAt = new Date();
    await returnReq.save();

    const order = await Order.findById(returnReq.order);
    if (order) {
      const item = order.items.id(returnReq.orderItemId);
      if (item) {
        if (status === "refunded") item.fulfillmentStatus = "Refunded";
        else if (status === "received" || status === "approved") item.fulfillmentStatus = "Returned";
      }
      if (status === "refunded") {
        order.orderStatus = "Refunded";
        order.paymentStatus = "refunded";
        await Payment.updateOne(
          { order: order._id },
          {
            $set: {
              status: "refunded",
              refundId: returnReq.refundTransactionId || "",
              refundAmountPaise: returnReq.requestedAmountPaise,
            },
            $push: {
              auditLog: {
                event: "REFUND_RECORDED",
                status: "refunded",
                details: `Admin marked return refunded (${returnReq.refundTransactionId || "manual"})`,
              },
            },
          }
        );
      } else if (status === "received") {
        order.orderStatus = "Returned";
      }

      order.timeline.push({
        status: order.orderStatus,
        note: `Return status updated to ${status}. ${returnReq.adminNotes}`,
        actorRole: "admin",
        actorId: req.user._id,
      });
      await order.save();
    }

    await createNotification({
      userId: returnReq.user,
      type: "return_status",
      title: `Return Request ${status.toUpperCase()}`,
      message: `Your return request status is now "${status}". ${returnReq.adminNotes}`,
      link: `/orders/${returnReq.order}`,
      sendEmailNotification: true,
    });

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "RETURN_REVIEWED",
      targetModel: "ReturnRequest",
      targetId: returnReq._id,
      summary: `Return request ${returnReq._id} marked ${status}`,
      req,
    });

    return sendSuccess(res, {
      message: "Return request updated.",
      data: returnReq,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/payouts
exports.getAdminPayouts = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== "all" ? { status } : {};

    const payouts = await Payout.find(filter)
      .populate("artisan", "businessName state payoutDetails")
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      message: "Payouts fetched successfully.",
      data: payouts,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/admin/payouts
exports.createPayout = async (req, res, next) => {
  try {
    const { artisanId, periodStart, periodEnd, notes = "" } = req.body;
    if (!isValidObjectId(artisanId)) {
      return next(new AppError("Valid artisan ID is required.", 400));
    }

    const artisan = await Artisan.findById(artisanId);
    if (!artisan) return next(new AppError("Artisan not found.", 404));

    const start = periodStart ? new Date(periodStart) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = periodEnd ? new Date(periodEnd) : new Date();

    const eligibleOrders = await Order.find({
      "items.artisan": artisan._id,
      orderStatus: "Delivered",
      createdAt: { $gte: start, $lte: end },
    }).lean();

    let grossSalesPaise = 0;
    let platformCommissionPaise = 0;
    const orderIds = [];

    for (const order of eligibleOrders) {
      let matched = false;
      for (const item of order.items || []) {
        if (String(item.artisan) !== String(artisan._id)) continue;
        if (item.fulfillmentStatus !== "Delivered") continue;
        matched = true;
        grossSalesPaise += item.lineTotalPaise;
        const bps = item.commissionRateBpsSnapshot ?? artisan.commissionRateBps ?? 1000;
        platformCommissionPaise += Math.round((item.lineTotalPaise * bps) / 10000);
      }
      if (matched) orderIds.push(order._id);
    }

    const netEarningsPaise = Math.max(0, grossSalesPaise - platformCommissionPaise);
    if (netEarningsPaise === 0) {
      return next(new AppError("No settled delivered earnings found for this artisan in the selected period.", 400));
    }

    const payoutNumber = `PAY-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const payout = await Payout.create({
      artisan: artisan._id,
      payoutNumber,
      periodStart: start,
      periodEnd: end,
      grossSalesPaise,
      platformCommissionPaise,
      refundAdjustmentsPaise: 0,
      netEarningsPaise,
      status: "pending",
      notes: String(notes).trim(),
      orderIds,
      processedBy: req.user._id,
    });

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "PAYOUT_CREATED",
      targetModel: "Payout",
      targetId: payout._id,
      summary: `Created payout ${payoutNumber} for ${artisan.businessName} (₹${(netEarningsPaise / 100).toFixed(2)})`,
      req,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Payout batch created for artisan review and settlement.",
      data: payout,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/admin/payouts/:id
exports.updatePayoutStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, payoutReference = "", notes = "" } = req.body;
    const allowed = ["pending", "approved", "processing", "completed", "failed"];

    if (!isValidObjectId(id)) return next(new AppError("Invalid payout ID.", 400));
    if (!allowed.includes(status)) return next(new AppError("Invalid payout status.", 400));

    if (status === "completed" && !String(payoutReference).trim()) {
      return next(
        new AppError(
          "A bank/UPI settlement reference ID is required before marking a payout completed.",
          400
        )
      );
    }

    const payout = await Payout.findById(id).populate("artisan", "user businessName");
    if (!payout) return next(new AppError("Payout not found.", 404));

    payout.status = status;
    if (payoutReference) payout.payoutReference = String(payoutReference).trim();
    if (notes) payout.notes = String(notes).trim();
    payout.processedBy = req.user._id;
    if (status === "completed") payout.processedAt = new Date();
    await payout.save();

    if (payout.artisan?.user) {
      await createNotification({
        userId: payout.artisan.user,
        type: "payout_update",
        title: `Payout ${payout.payoutNumber}: ${status.toUpperCase()}`,
        message: `Your payout of ₹${(payout.netEarningsPaise / 100).toFixed(2)} is now ${status}${
          payout.payoutReference ? ` (Ref: ${payout.payoutReference})` : ""
        }.`,
        link: "/artisan/earnings",
      });
    }

    await logAudit({
      actor: req.user._id,
      actorRole: req.user.accountType,
      action: "PAYOUT_UPDATED",
      targetModel: "Payout",
      targetId: payout._id,
      summary: `Payout ${payout.payoutNumber} marked ${status}`,
      req,
    });

    return sendSuccess(res, {
      message: "Payout status updated.",
      data: payout,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/reports
exports.getReports = async (req, res, next) => {
  try {
    const granularity = req.query.granularity || "monthly"; // daily | monthly | yearly
    let dateFormat = "%Y-%m";
    if (granularity === "daily") dateFormat = "%Y-%m-%d";
    else if (granularity === "yearly") dateFormat = "%Y";

    const [
      salesSeries,
      topProducts,
      topArtisans,
      customerGrowth,
      orderStatusDistribution,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { orderStatus: { $nin: ["Cancelled"] } } },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
            revenuePaise: { $sum: "$totalPaise" },
            ordersCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.find({ status: "approved" })
        .populate("artisan", "businessName state")
        .sort({ soldCount: -1, ratingAverage: -1 })
        .limit(10)
        .select("title pricePaise soldCount ratingAverage ratingCount originState"),
      Order.aggregate([
        { $match: { orderStatus: { $nin: ["Cancelled", "Refunded"] } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.artisan",
            artisanName: { $first: "$items.artisanNameSnapshot" },
            grossSalesPaise: { $sum: "$items.lineTotalPaise" },
            unitsSold: { $sum: "$items.quantity" },
          },
        },
        { $sort: { grossSalesPaise: -1 } },
        { $limit: 10 },
      ]),
      User.aggregate([
        { $match: { accountType: "customer" } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            newCustomers: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    return sendSuccess(res, {
      message: "Analytics reports generated.",
      data: {
        granularity,
        salesSeries: salesSeries.map((s) => ({
          period: s._id,
          revenuePaise: s.revenuePaise,
          ordersCount: s.ordersCount,
        })),
        topProducts,
        topArtisans,
        customerGrowth: customerGrowth.map((c) => ({
          period: c._id,
          newCustomers: c.newCustomers,
        })),
        orderStatusDistribution: orderStatusDistribution.map((o) => ({
          status: o._id,
          count: o.count,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/reports/export (CSV export)
exports.exportOrdersCsv = async (_req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate("user", "fullName email")
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    const header = [
      "OrderNumber",
      "Date",
      "Customer",
      "Email",
      "State",
      "PaymentMethod",
      "PaymentStatus",
      "OrderStatus",
      "SubtotalINR",
      "DiscountINR",
      "ShippingINR",
      "TaxINR",
      "TotalINR",
    ].join(",");

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = orders.map((o) =>
      [
        escapeCsv(o.orderNumber),
        escapeCsv(new Date(o.createdAt).toISOString()),
        escapeCsv(o.user?.fullName || o.shippingAddressSnapshot?.fullName || ""),
        escapeCsv(o.user?.email || ""),
        escapeCsv(o.shippingAddressSnapshot?.state || ""),
        escapeCsv(o.paymentMethod),
        escapeCsv(o.paymentStatus),
        escapeCsv(o.orderStatus),
        ((o.subtotalPaise || 0) / 100).toFixed(2),
        ((o.discountPaise || 0) / 100).toFixed(2),
        ((o.shippingPaise || 0) / 100).toFixed(2),
        ((o.taxPaise || 0) / 100).toFixed(2),
        ((o.totalPaise || 0) / 100).toFixed(2),
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="swadeshi-orders-report.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/admin/audit-logs
exports.getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
    const skip = (safePage - 1) * safeLimit;

    const [logs, total] = await Promise.all([
      AuditLog.find({})
        .populate("actor", "fullName email accountType")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      AuditLog.countDocuments({}),
    ]);

    return sendSuccess(res, {
      message: "Audit logs fetched.",
      data: logs,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};
