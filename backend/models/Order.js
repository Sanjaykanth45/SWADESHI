// Mongoose model for unified orders with immutable item snapshots & per-artisan fulfillment.

const mongoose = require("mongoose");
const { ORDER_STATUSES, PAYMENT_STATUSES } = require("../config/constants");

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    titleSnapshot: {
      type: String,
      required: true,
    },
    slugSnapshot: {
      type: String,
      default: "",
    },
    imageSnapshot: {
      type: String,
      default: "",
    },
    artisanNameSnapshot: {
      type: String,
      default: "",
    },
    variantLabelSnapshot: {
      type: String,
      default: "",
    },
    unitPricePaiseSnapshot: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "unitPricePaiseSnapshot must be an integer.",
      },
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "quantity must be an integer.",
      },
    },
    lineTotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "lineTotalPaise must be an integer.",
      },
    },
    commissionRateBpsSnapshot: {
      type: Number,
      default: 1000,
    },
    fulfillmentStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    trackingNumber: {
      type: String,
      trim: true,
      default: "",
    },
    carrier: {
      type: String,
      trim: true,
      default: "",
    },
    trackingUrl: {
      type: String,
      trim: true,
      default: "",
    },
    estimatedDeliveryAt: {
      type: Date,
      default: null,
    },
    shippedAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    artisanNotes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: true }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    actorRole: { type: String, enum: ["customer", "artisan", "admin", "system"], default: "system" },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Order must contain at least one item.",
      },
    },
    shippingAddressSnapshot: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String, default: "" },
      landmark: { type: String, default: "" },
      city: { type: String, required: true },
      district: { type: String, default: "" },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, default: "India" },
    },
    shippingMethod: {
      type: String,
      enum: ["standard", "express"],
      default: "standard",
    },
    paymentMethod: {
      type: String,
      enum: ["razorpay", "cod"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "pending",
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "subtotalPaise must be integer" },
    },
    discountPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "discountPaise must be integer" },
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    shippingPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "shippingPaise must be integer" },
    },
    codFeePaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "codFeePaise must be integer" },
    },
    taxRateBps: {
      type: Number,
      default: 500,
    },
    taxPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "taxPaise must be integer" },
    },
    totalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "totalPaise must be integer" },
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    estimatedDeliveryAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    payoutSettled: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ "items.artisan": 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, paymentStatus: 1 });
orderSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
