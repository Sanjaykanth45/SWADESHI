// Mongoose model for Razorpay & COD payment transactions and audit history.

const mongoose = require("mongoose");

const paymentAuditSchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    status: { type: String, required: true },
    details: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    gateway: {
      type: String,
      enum: ["razorpay", "cod"],
      required: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
      default: "",
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be an integer.",
      },
    },
    currency: {
      type: String,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["created", "authorized", "captured", "failed", "refunded", "cod_pending", "cod_collected"],
      default: "created",
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    refundId: {
      type: String,
      trim: true,
      default: "",
    },
    refundAmountPaise: {
      type: Number,
      default: 0,
      min: 0,
    },
    failureReason: {
      type: String,
      trim: true,
      default: "",
    },
    webhookEventIds: {
      type: [String],
      default: [],
    },
    auditLog: {
      type: [paymentAuditSchema],
      default: [],
    },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1 });
paymentSchema.index({ user: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
