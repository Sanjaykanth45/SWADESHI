// Mongoose model for artisan seller profiles and workshop details.

const mongoose = require("mongoose");

const imageAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    storage: { type: String, enum: ["cloudinary", "local", "external"], default: "external" },
  },
  { _id: false }
);

const artisanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    tagline: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    story: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },
    craftSpecialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    state: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
      match: /^[0-9]{6}$/,
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 100,
      default: 5,
    },
    profileImage: {
      type: imageAssetSchema,
      default: undefined,
    },
    coverImage: {
      type: imageAssetSchema,
      default: undefined,
    },
    businessGallery: {
      type: [imageAssetSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "under_review", "approved", "rejected", "more_info_required"],
      default: "pending",
    },
    verificationNotes: {
      type: String,
      default: "",
      trim: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    commissionRateBps: {
      type: Number,
      min: 0,
      max: 5000,
      default: 1000, // 10%
    },
    ratingAverage: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    ratingCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    totalSalesCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    payoutDetails: {
      accountHolderName: { type: String, trim: true, default: "" },
      bankName: { type: String, trim: true, default: "" },
      accountNumberMasked: { type: String, trim: true, default: "" },
      ifscCode: { type: String, trim: true, default: "" },
      upiId: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true }
);

artisanSchema.index({ state: 1, verificationStatus: 1 });
artisanSchema.index({ verificationStatus: 1, isFeatured: -1 });
artisanSchema.index({ businessName: "text", craftSpecialization: "text", state: "text", district: "text" });

const Artisan = mongoose.model("Artisan", artisanSchema);

module.exports = Artisan;
