// Mongoose model for admin-managed artisan payouts & earnings settlements.

const mongoose = require("mongoose");

const payoutSchema = new mongoose.Schema(
  {
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: true,
    },
    payoutNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
    grossSalesPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "grossSalesPaise must be integer" },
    },
    platformCommissionPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "platformCommissionPaise must be integer" },
    },
    refundAdjustmentsPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "refundAdjustmentsPaise must be integer" },
    },
    netEarningsPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "netEarningsPaise must be integer" },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "processing", "completed", "failed"],
      default: "pending",
    },
    payoutReference: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    orderIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
      },
    ],
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    processedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

payoutSchema.index({ artisan: 1, createdAt: -1 });
payoutSchema.index({ status: 1 });

const Payout = mongoose.model("Payout", payoutSchema);

module.exports = Payout;
