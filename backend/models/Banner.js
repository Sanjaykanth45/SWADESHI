// Mongoose model for admin-managed homepage banners and promotional sections.

const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    eyebrow: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    ctaText: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Explore Collection",
    },
    ctaLink: {
      type: String,
      trim: true,
      default: "/discover",
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    placement: {
      type: String,
      enum: ["hero", "promo", "category_strip"],
      default: "promo",
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    startAt: {
      type: Date,
      default: null,
    },
    endAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

bannerSchema.index({ placement: 1, isActive: 1, displayOrder: 1 });

const Banner = mongoose.model("Banner", bannerSchema);

module.exports = Banner;
