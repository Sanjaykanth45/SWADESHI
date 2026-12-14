// Controller for Razorpay payment order creation, signature verification, webhooks, and refunds.

const crypto = require("crypto");
const Razorpay = require("razorpay");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Cart = require("../models/Cart");
const Artisan = require("../models/Artisan");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const { createNotification } = require("../services/notificationService");

const isRazorpayConfigured = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  return Boolean(
    keyId &&
      keySecret &&
      !keyId.includes("your_") &&
      !keySecret.includes("your_")
  );
};

const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw new AppError(
      "Razorpay payment gateway is not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or select Cash on Delivery.",
      503
    );
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const verifyRazorpaySignatureHmac = ({ orderId, paymentId, signature, secret }) => {
  const payload = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(String(signature || ""), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

const markOrderPaidAndNotify = async (order, payment) => {
  if (order.paymentStatus !== "paid") {
    order.paymentStatus = "paid";
    if (order.orderStatus === "Pending") {
      order.orderStatus = "Confirmed";
    }
    order.items.forEach((item) => {
      if (item.fulfillmentStatus === "Pending") {
        item.fulfillmentStatus = "Confirmed";
      }
    });
    order.timeline.push({
      status: "Confirmed",
      note: `Online payment verified (${payment.razorpayPaymentId || "Razorpay"}).`,
      actorRole: "system",
    });
    await order.save();

    await Cart.updateOne(
      { user: order.user },
      { $set: { items: [], couponCode: "" } }
    );

    const artisanIds = [...new Set(order.items.map((i) => String(i.artisan)))];
    await Artisan.updateMany(
      { _id: { $in: artisanIds } },
      { $inc: { totalSalesCount: 1 } }
    );

    await createNotification({
      userId: order.user,
      type: "payment_status",
      title: `Payment Received · ${order.orderNumber}`,
      message: `Payment of ₹${(order.totalPaise / 100).toFixed(2)} confirmed for order ${order.orderNumber}.`,
      link: `/orders/${order._id}`,
      sendEmailNotification: true,
    });
  }
};

// GET /api/v1/payments/config (Public safe capability check - never exposes secret!)
exports.getPaymentGatewayConfig = async (_req, res) => {
  return sendSuccess(res, {
    message: "Payment configuration status fetched.",
    data: {
      razorpayConfigured: isRazorpayConfigured(),
      razorpayKeyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
      codSupported: true,
    },
  });
};

// POST /api/v1/payments/razorpay/create-order
exports.createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;
    if (!isValidObjectId(orderId)) {
      return next(new AppError("Valid order ID is required.", 400));
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }
    if (order.paymentMethod !== "razorpay") {
      return next(new AppError("This order is configured for Cash on Delivery.", 400));
    }
    if (order.paymentStatus === "paid") {
      return next(new AppError("This order has already been paid.", 409));
    }

    // Reuse existing created Razorpay order if already initialized
    const existingPayment = await Payment.findOne({
      order: order._id,
      gateway: "razorpay",
      status: "created",
      razorpayOrderId: { $exists: true, $ne: "" },
    });

    if (existingPayment) {
      return sendSuccess(res, {
        message: "Razorpay order retrieved.",
        data: {
          razorpayOrderId: existingPayment.razorpayOrderId,
          amountPaise: existingPayment.amountPaise,
          currency: existingPayment.currency,
          keyId: process.env.RAZORPAY_KEY_ID,
          orderNumber: order.orderNumber,
        },
      });
    }

    const razorpay = getRazorpayClient();
    const rpOrder = await razorpay.orders.create({
      amount: order.totalPaise,
      currency: "INR",
      receipt: order.orderNumber,
      notes: {
        orderId: String(order._id),
        userId: String(req.user._id),
      },
    });

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      gateway: "razorpay",
      razorpayOrderId: rpOrder.id,
      amountPaise: order.totalPaise,
      currency: "INR",
      status: "created",
      auditLog: [
        {
          event: "RAZORPAY_ORDER_CREATED",
          status: "created",
          details: `Created Razorpay order ${rpOrder.id} for ₹${(order.totalPaise / 100).toFixed(2)}`,
        },
      ],
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Razorpay order created successfully.",
      data: {
        paymentId: payment._id,
        razorpayOrderId: rpOrder.id,
        amountPaise: order.totalPaise,
        currency: "INR",
        keyId: process.env.RAZORPAY_KEY_ID,
        orderNumber: order.orderNumber,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/payments/razorpay/verify
exports.verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    if (!isValidObjectId(orderId) || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return next(new AppError("Missing required Razorpay payment verification parameters.", 400));
    }

    if (!isRazorpayConfigured()) {
      return next(new AppError("Razorpay credentials are not configured.", 503));
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    // Prevent duplicate payment processing
    const duplicate = await Payment.findOne({ razorpayPaymentId });
    if (duplicate && duplicate.status === "captured") {
      return sendSuccess(res, {
        message: "Payment already verified.",
        data: { order, payment: duplicate },
      });
    }

    const payment = await Payment.findOne({
      order: order._id,
      razorpayOrderId,
    });
    if (!payment) {
      return next(new AppError("Matching payment session not found.", 404));
    }

    const valid = verifyRazorpaySignatureHmac({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
      secret: process.env.RAZORPAY_KEY_SECRET,
    });

    if (!valid) {
      payment.status = "failed";
      payment.failureReason = "Invalid Razorpay signature";
      payment.auditLog.push({
        event: "SIGNATURE_VERIFICATION_FAILED",
        status: "failed",
        details: `Signature mismatch for payment ${razorpayPaymentId}`,
      });
      await payment.save();
      return next(new AppError("Payment signature verification failed.", 400));
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = "captured";
    payment.auditLog.push({
      event: "PAYMENT_CAPTURED",
      status: "captured",
      details: `Verified payment ${razorpayPaymentId}`,
    });
    await payment.save();

    await markOrderPaidAndNotify(order, payment);

    return sendSuccess(res, {
      message: "Payment verified successfully!",
      data: { order, payment },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/payments/razorpay/failed
exports.recordRazorpayFailure = async (req, res, next) => {
  try {
    const { orderId, razorpayOrderId, reason } = req.body;
    if (!isValidObjectId(orderId)) {
      return next(new AppError("Valid order ID is required.", 400));
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return next(new AppError("Order not found.", 404));
    }

    const payment = await Payment.findOne({ order: order._id, razorpayOrderId });
    if (payment && payment.status !== "captured") {
      payment.status = "failed";
      payment.failureReason = String(reason || "Payment failed or cancelled by user.");
      payment.auditLog.push({
        event: "PAYMENT_FAILED",
        status: "failed",
        details: payment.failureReason,
      });
      await payment.save();
    }

    if (order.paymentStatus !== "paid") {
      order.paymentStatus = "failed";
      order.timeline.push({
        status: order.orderStatus,
        note: `Payment failed: ${String(reason || "Cancelled at checkout.")}`,
        actorRole: "system",
      });
      await order.save();
    }

    return sendSuccess(res, {
      message: "Payment failure recorded.",
      data: { orderId: order._id, paymentStatus: order.paymentStatus },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/payments/razorpay/webhook (Server-to-server signed webhook)
exports.handleRazorpayWebhook = async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret || webhookSecret.includes("your_")) {
      return next(new AppError("Razorpay webhook secret is not configured.", 503));
    }

    const signature = req.headers["x-razorpay-signature"];
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

    const expectedBuf = Buffer.from(expected, "utf8");
    const actualBuf = Buffer.from(String(signature || ""), "utf8");
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      return next(new AppError("Invalid Razorpay webhook signature.", 400));
    }

    const eventPayload = Buffer.isBuffer(req.body) ? JSON.parse(rawBody.toString("utf8")) : req.body;
    const eventId = req.headers["x-razorpay-event-id"] || `${eventPayload.event}-${Date.now()}`;
    const entity = eventPayload?.payload?.payment?.entity;

    if (entity?.order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (payment) {
        if (payment.webhookEventIds.includes(eventId)) {
          return sendSuccess(res, { message: "Duplicate webhook ignored.", data: { received: true } });
        }
        payment.webhookEventIds.push(eventId);

        if (eventPayload.event === "payment.captured") {
          payment.razorpayPaymentId = entity.id;
          payment.status = "captured";
          payment.auditLog.push({
            event: "WEBHOOK_PAYMENT_CAPTURED",
            status: "captured",
            details: `Webhook captured payment ${entity.id}`,
          });
          await payment.save();

          const order = await Order.findById(payment.order);
          if (order) await markOrderPaidAndNotify(order, payment);
        } else if (eventPayload.event === "payment.failed") {
          if (payment.status !== "captured") {
            payment.status = "failed";
            payment.failureReason = entity.error_description || "Payment failed";
            payment.auditLog.push({
              event: "WEBHOOK_PAYMENT_FAILED",
              status: "failed",
              details: payment.failureReason,
            });
            await payment.save();
          }
        }
      }
    }

    return sendSuccess(res, {
      message: "Webhook processed.",
      data: { received: true },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/payments/my (Customer payment history)
exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate("order", "orderNumber totalPaise orderStatus paymentStatus createdAt")
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      message: "Payment history fetched.",
      data: payments,
    });
  } catch (error) {
    return next(error);
  }
};
