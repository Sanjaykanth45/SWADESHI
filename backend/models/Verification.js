// Mongoose model for artisan identity & craft verification submissions (private documents).

const mongoose = require("mongoose");

const verificationHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected", "more_info_required"],
      required: true,
    },
    notes: { type: String, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const verificationDocumentSchema = new mongoose.Schema(
  {
    documentType: {
      type: String,
      enum: ["artisan_id", "aadhaar_masked", "pan_card", "craft_certificate", "business_registration", "workshop_proof"],
      required: true,
    },
    documentNumberMasked: { type: String, trim: true, default: "" },
    fileName: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    storage: { type: String, enum: ["cloudinary", "local"], default: "local" },
    isPrivate: { type: Boolean, default: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const verificationSchema = new mongoose.Schema(
  {
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    documents: {
      type: [verificationDocumentSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected", "more_info_required"],
      default: "pending",
    },
    adminNotes: {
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
    history: {
      type: [verificationHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

verificationSchema.index({ status: 1, updatedAt: -1 });

const Verification = mongoose.model("Verification", verificationSchema);

module.exports = Verification;
