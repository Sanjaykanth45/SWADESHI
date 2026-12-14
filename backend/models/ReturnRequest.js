// Mongoose model for customer return & refund requests.

const mongoose = require("mongoose");

const returnRequestSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    orderItemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: true,
    },
    reason: {
      type: String,
      required: true,
      enum: [
        "Damaged during transit",
        "Wrong item received",
        "Quality not as expected",
        "Size or variant mismatch",
        "Craft defect",
        "Other",
      ],
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    images: {
      type: [String],
      default: [],
    },
    requestedAmountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "requestedAmountPaise must be integer" },
    },
    status: {
      type: String,
      enum: ["requested", "approved", "rejected", "pickup_scheduled", "received", "refunded"],
      default: "requested",
    },
    adminNotes: {
      type: String,
      trim: true,
      default: "",
    },
    refundTransactionId: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

returnRequestSchema.index({ order: 1, orderItemId: 1 }, { unique: true });
returnRequestSchema.index({ user: 1, createdAt: -1 });
returnRequestSchema.index({ status: 1 });

const ReturnRequest = mongoose.model("ReturnRequest", returnRequestSchema);

module.exports = ReturnRequest;
