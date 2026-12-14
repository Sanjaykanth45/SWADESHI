// Controller for customer checkout, order management, invoices, cancellations, and returns.

const crypto = require("crypto");
const Cart = require("../models/Cart");
const Address = require("../models/Address");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const Artisan = require("../models/Artisan");
const ReturnRequest = require("../models/ReturnRequest");
const { sendSuccess, buildPagination, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const { calculateOrderTotals } = require("../services/pricingService");
const { createNotification } = require("../services/notificationService");

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SWD-${datePart}-${randPart}`;
};

const generateInvoiceNumber = () => {
  const year = new Date().getFullYear();
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `INV-${year}-${randPart}`;
};

// Atomic inventory reservation with compensation rollback if a multi-item order fails mid-way
const reserveInventory = async (items) => {
  const reserved = [];

  try {
    for (const item of items) {
      if (item.madeToOrder) {
        await Product.updateOne(
          { _id: item.productId },
          { $inc: { soldCount: item.quantity } }
        );
        reserved.push({ ...item, reservedFrom: "madeToOrder" });
        continue;
      }

      if (item.variantId) {
        const updated = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            variants: {
              $elemMatch: {
                _id: item.variantId,
                stock: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: {
              "variants.$.stock": -item.quantity,
              soldCount: item.quantity,
            },
          },
          { new: true }
        );
        if (!updated) {
          throw new AppError(
            `Insufficient stock for ${item.product.title} (${item.variantLabel}).`,
            409
          );
        }
        reserved.push({ ...item, reservedFrom: "variant" });
      } else {
        const updated = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            stock: { $gte: item.quantity },
          },
          {
            $inc: {
              stock: -item.quantity,
              soldCount: item.quantity,
            },
          },
          { new: true }
        );
        if (!updated) {
          throw new AppError(`Insufficient stock for ${item.product.title}.`, 409);
        }
        reserved.push({ ...item, reservedFrom: "product" });
      }
    }

    return reserved;
  } catch (error) {
    // Compensate previously reserved items
    for (const r of reserved) {
      if (r.reservedFrom === "madeToOrder") {
        await Product.updateOne(
          { _id: r.productId },
          { $inc: { soldCount: -r.quantity } }
        ).catch(() => {});
      } else if (r.reservedFrom === "variant") {
        await Product.updateOne(
          { _id: r.productId, "variants._id": r.variantId },
          { $inc: { "variants.$.stock": r.quantity, soldCount: -r.quantity } }
        ).catch(() => {});
      } else {
        await Product.updateOne(
          { _id: r.productId },
          { $inc: { stock: r.quantity, soldCount: -r.quantity } }
        ).catch(() => {});
      }
    }
    throw error;
  }
};

const restoreInventoryForOrder = async (order) => {
  for (const item of order.items) {
    if (item.variantId) {
      await Product.updateOne(
        { _id: item.product, "variants._id": item.variantId },
        { $inc: { "variants.$.stock": item.quantity, soldCount: -item.quantity } }
      ).catch(() => {});
    } else {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity, soldCount: -item.quantity } }
      ).catch(() => {});
    }
  }
};

// POST /api/v1/orders (Checkout - Create Order from persisted Cart)
exports.createOrder = async (req, res, next) => {
  try {
    const {
      addressId,
      shippingMethod = "standard",
      paymentMethod = "cod",
      couponCode,
      idempotencyKey,
    } = req.body;

    if (!["standard", "express"].includes(shippingMethod)) {
      return next(new AppError("Invalid shipping method.", 400));
    }
    if (!["razorpay", "cod"].includes(paymentMethod)) {
      return next(new AppError("Invalid payment method.", 400));
    }

    // Prevent duplicate order submissions when idempotencyKey matches
    if (idempotencyKey) {
      const existingOrder = await Order.findOne({
        user: req.user._id,
        idempotencyKey: String(idempotencyKey),
      });
      if (existingOrder) {
        return sendSuccess(res, {
          statusCode: 200,
          message: "Existing order returned for idempotent request.",
          data: existingOrder,
        });
      }
    }

    if (!isValidObjectId(addressId)) {
      return next(new AppError("Valid delivery address ID is required.", 400));
    }
    const address = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!address) {
      return next(new AppError("Delivery address not found.", 404));
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate({
      path: "items.product",
      populate: [
        { path: "artisan", select: "businessName slug state commissionRateBps user" },
        { path: "category", select: "name slug" },
      ],
    });

    if (!cart || cart.items.length === 0) {
      return next(new AppError("Your shopping cart is empty.", 400));
    }

    const activeCouponCode = couponCode !== undefined ? couponCode : cart.couponCode;
    const totals = await calculateOrderTotals({
      cartItems: cart.items,
      userId: req.user._id,
      couponCode: activeCouponCode,
      shippingMethod,
      paymentMethod,
    });

    if (totals.stockIssues.length > 0) {
      return next(
        new AppError(totals.stockIssues[0].reason || "Some cart items are out of stock.", 409, totals.stockIssues)
      );
    }

    if (totals.items.length === 0) {
      return next(new AppError("No purchasable items in cart.", 400));
    }

    if (paymentMethod === "cod" && !totals.summary.codEligible) {
      return next(
        new AppError(
          "Cash on Delivery is not available for orders exceeding the COD limit. Please choose online payment.",
          400
        )
      );
    }

    // Reserve stock atomically
    await reserveInventory(totals.items);

    const maxPrepDays = Math.max(
      ...totals.items.map((i) => Number(i.product.manufacturingTimeDays || 3))
    );
    const transitDays = shippingMethod === "express" ? 3 : 6;
    const estimatedDeliveryAt = new Date(
      Date.now() + (maxPrepDays + transitDays) * 24 * 60 * 60 * 1000
    );

    const initialOrderStatus = paymentMethod === "cod" ? "Confirmed" : "Pending";
    const orderNumber = generateOrderNumber();
    const invoiceNumber = generateInvoiceNumber();

    const orderItems = totals.items.map((item) => ({
      product: item.productId,
      artisan: item.artisanId,
      variantId: item.variantId,
      titleSnapshot: item.product.title,
      slugSnapshot: item.product.slug,
      imageSnapshot: item.product.images?.[0]?.url || "",
      artisanNameSnapshot: item.artisanName,
      variantLabelSnapshot: item.variantLabel,
      unitPricePaiseSnapshot: item.unitPricePaise,
      quantity: item.quantity,
      lineTotalPaise: item.lineTotalPaise,
      commissionRateBpsSnapshot: item.commissionRateBps,
      fulfillmentStatus: initialOrderStatus,
      estimatedDeliveryAt,
    }));

    let order;
    try {
      order = await Order.create({
        orderNumber,
        invoiceNumber,
        user: req.user._id,
        items: orderItems,
        shippingAddressSnapshot: {
          fullName: address.fullName,
          phone: address.phone,
          line1: address.line1,
          line2: address.line2,
          landmark: address.landmark,
          city: address.city,
          district: address.district,
          state: address.state,
          pincode: address.pincode,
          country: address.country,
        },
        shippingMethod,
        paymentMethod,
        paymentStatus: "pending",
        orderStatus: initialOrderStatus,
        subtotalPaise: totals.summary.subtotalPaise,
        discountPaise: totals.summary.discountPaise,
        couponCode: totals.summary.couponCode,
        shippingPaise: totals.summary.shippingPaise,
        codFeePaise: totals.summary.codFeePaise,
        taxRateBps: totals.summary.taxRateBps,
        taxPaise: totals.summary.taxPaise,
        totalPaise: totals.summary.totalPaise,
        idempotencyKey: idempotencyKey ? String(idempotencyKey) : undefined,
        estimatedDeliveryAt,
        timeline: [
          {
            status: initialOrderStatus,
            note:
              paymentMethod === "cod"
                ? "Order placed with Cash on Delivery."
                : "Order created; awaiting online payment confirmation.",
            actorRole: "customer",
            actorId: req.user._id,
          },
        ],
      });
    } catch (creationError) {
      await restoreInventoryForOrder({ items: orderItems });
      throw creationError;
    }

    // Record coupon usage if applied
    if (totals.couponDoc) {
      const userEntry = (totals.couponDoc.usedBy || []).find(
        (u) => String(u.user) === String(req.user._id)
      );
      if (userEntry) {
        userEntry.count += 1;
      } else {
        totals.couponDoc.usedBy.push({ user: req.user._id, count: 1 });
      }
      totals.couponDoc.usedCount += 1;
      await totals.couponDoc.save();
    }

    // Record COD payment record if COD; Razorpay payment record is created via /payments/razorpay/create-order
    if (paymentMethod === "cod") {
      await Payment.create({
        order: order._id,
        user: req.user._id,
        gateway: "cod",
        amountPaise: order.totalPaise,
        status: "cod_pending",
        auditLog: [
          {
            event: "COD_ORDER_CONFIRMED",
            status: "cod_pending",
            details: `Cash on Delivery order ${order.orderNumber} confirmed.`,
          },
        ],
      });

      // Clear customer cart on confirmed COD order
      cart.items = [];
      cart.couponCode = "";
      await cart.save();

      // Update artisan total sales count
      const artisanIds = [...new Set(orderItems.map((i) => String(i.artisan)))];
      await Artisan.updateMany(
        { _id: { $in: artisanIds } },
        { $inc: { totalSalesCount: 1 } }
      );

      await createNotification({
        userId: req.user._id,
        type: "order_confirmed",
        title: `Order ${order.orderNumber} Confirmed`,
        message: `Your Swadeshi order total ₹${(order.totalPaise / 100).toFixed(2)} (COD) has been confirmed.`,
        link: `/orders/${order._id}`,
        sendEmailNotification: true,
      });
    }

    return sendSuccess(res, {
      statusCode: 201,
      message:
        paymentMethod === "cod"
          ? "Order placed successfully!"
          : "Order initialized. Please complete payment.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/orders (Customer's own orders)
exports.getMyOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user._id };
    if (status && status !== "all") {
      filter.orderStatus = status;
    }

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 10));
    const skip = (safePage - 1) * safeLimit;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
      Order.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: "Orders fetched successfully.",
      data: orders,
      pagination: buildPagination({ page: safePage, limit: safeLimit, total }),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/orders/:id (Customer owner or Admin)
exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid order ID.", 400));
    }

    const order = await Order.findById(id).populate("user", "fullName email phone");
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    const isAdmin = req.user.accountType === "admin";
    const isOwner = String(order.user?._id || order.user) === String(req.user._id);
    if (!isAdmin && !isOwner) {
      return next(new AppError("Access denied to this order.", 403));
    }

    const [payment, returnRequests] = await Promise.all([
      Payment.findOne({ order: order._id }).sort({ createdAt: -1 }),
      ReturnRequest.find({ order: order._id }),
    ]);

    return sendSuccess(res, {
      message: "Order details fetched successfully.",
      data: {
        order,
        payment,
        returnRequests,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/orders/:id/cancel (Customer cancels eligible order)
exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid order ID.", 400));
    }

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    if (!["Pending", "Confirmed"].includes(order.orderStatus)) {
      return next(
        new AppError(
          `Order cannot be cancelled once it is "${order.orderStatus}". Please request a return after delivery.`,
          400
        )
      );
    }

    const reason = String(req.body?.reason || "Cancelled by customer").trim();
    order.orderStatus = "Cancelled";
    order.cancellationReason = reason;
    order.cancelledAt = new Date();
    order.items.forEach((item) => {
      item.fulfillmentStatus = "Cancelled";
    });
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refunded";
    }
    order.timeline.push({
      status: "Cancelled",
      note: `Cancelled by customer: ${reason}`,
      actorRole: "customer",
      actorId: req.user._id,
    });

    await order.save();
    await restoreInventoryForOrder(order);

    await createNotification({
      userId: order.user,
      type: "order_confirmed",
      title: `Order ${order.orderNumber} Cancelled`,
      message: `Your order ${order.orderNumber} has been cancelled.`,
      link: `/orders/${order._id}`,
    });

    return sendSuccess(res, {
      message: "Order cancelled successfully.",
      data: order,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/orders/:id/return (Customer requests item return after delivery)
exports.requestOrderReturn = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderItemId, reason, description } = req.body;

    if (!isValidObjectId(id) || !isValidObjectId(orderItemId)) {
      return next(new AppError("Valid order ID and item ID are required.", 400));
    }

    const order = await Order.findOne({ _id: id, user: req.user._id });
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    const item = order.items.id(orderItemId);
    if (!item) {
      return next(new AppError("Order item not found.", 404));
    }

    if (item.fulfillmentStatus !== "Delivered" && order.orderStatus !== "Delivered") {
      return next(new AppError("Returns can only be requested for delivered items.", 400));
    }

    const existingReturn = await ReturnRequest.findOne({ order: order._id, orderItemId: item._id });
    if (existingReturn) {
      return next(new AppError("A return request already exists for this item.", 409));
    }

    const returnReq = await ReturnRequest.create({
      order: order._id,
      orderItemId: item._id,
      user: req.user._id,
      artisan: item.artisan,
      reason: reason || "Other",
      description: String(description || "Return requested by customer.").trim(),
      requestedAmountPaise: item.lineTotalPaise,
      status: "requested",
    });

    item.fulfillmentStatus = "Return Requested";
    order.orderStatus = "Return Requested";
    order.timeline.push({
      status: "Return Requested",
      note: `Return requested for "${item.titleSnapshot}" (${returnReq.reason}).`,
      actorRole: "customer",
      actorId: req.user._id,
    });
    await order.save();

    await createNotification({
      userId: req.user._id,
      type: "return_status",
      title: `Return Requested for ${order.orderNumber}`,
      message: `Your return request for "${item.titleSnapshot}" has been received and is under review.`,
      link: `/orders/${order._id}`,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Return request submitted successfully.",
      data: returnReq,
    });
  } catch (error) {
    return next(error);
  }
};
