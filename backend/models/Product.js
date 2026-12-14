// Mongoose model for handcrafted products with integer paise pricing and variants.

const mongoose = require("mongoose");

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    storage: { type: String, enum: ["cloudinary", "local", "external"], default: "external" },
    alt: { type: String, default: "" },
  },
  { _id: true }
);

const productVariantSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, default: "" },
    name: { type: String, required: true, trim: true }, // e.g. "Color" or "Size"
    option: { type: String, required: true, trim: true }, // e.g. "Royal Maroon" or "Medium"
    pricePaise: {
      type: Number,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Variant pricePaise must be an integer.",
      },
    },
    stock: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "Variant stock must be an integer.",
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const moderationHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    artisan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Artisan",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 180,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 320,
      default: "",
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 6000,
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 100, // At least ₹1.00
      validate: {
        validator: Number.isInteger,
        message: "pricePaise must be an integer.",
      },
    },
    discountPricePaise: {
      type: Number,
      default: null,
      validate: {
        validator: (val) => val === null || (Number.isInteger(val) && val >= 0),
        message: "discountPricePaise must be null or a non-negative integer.",
      },
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "stock must be an integer.",
      },
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    variants: {
      type: [productVariantSchema],
      default: [],
    },
    materials: {
      type: [String],
      default: [],
    },
    dimensions: {
      type: String,
      trim: true,
      default: "",
    },
    weightGrams: {
      type: Number,
      min: 0,
      default: 0,
    },
    craftingTechnique: {
      type: String,
      trim: true,
      default: "",
    },
    originState: {
      type: String,
      required: true,
      trim: true,
    },
    originDistrict: {
      type: String,
      trim: true,
      default: "",
    },
    careInstructions: {
      type: String,
      trim: true,
      default: "",
    },
    manufacturingTimeDays: {
      type: Number,
      min: 0,
      default: 3,
    },
    madeToOrder: {
      type: Boolean,
      default: false,
    },
    badge: {
      type: String,
      trim: true,
      default: "HANDCRAFTED",
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "archived"],
      default: "pending",
    },
    moderationNotes: {
      type: String,
      trim: true,
      default: "",
    },
    moderationHistory: {
      type: [moderationHistorySchema],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isTrending: {
      type: Boolean,
      default: false,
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
    soldCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    viewsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    reportedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ status: 1, category: 1, pricePaise: 1 });
productSchema.index({ status: 1, originState: 1 });
productSchema.index({ artisan: 1, status: 1 });
productSchema.index({ status: 1, isFeatured: 1, isTrending: 1 });
productSchema.index({ status: 1, soldCount: -1, createdAt: -1 });
productSchema.index({ title: "text", description: "text", craftingTechnique: "text", originState: "text", tags: "text" });

productSchema.virtual("effectivePricePaise").get(function () {
  if (
    this.discountPricePaise !== null &&
    this.discountPricePaise !== undefined &&
    this.discountPricePaise > 0 &&
    this.discountPricePaise < this.pricePaise
  ) {
    return this.discountPricePaise;
  }
  return this.pricePaise;
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
