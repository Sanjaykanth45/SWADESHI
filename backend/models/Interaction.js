// Mongoose model for product interactions (views, likes, shares).

const mongoose = require("mongoose");

const interactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    type: {
      type: String,
      enum: ["view", "like", "share"],
      required: true,
    },
  },
  { timestamps: true }
);

interactionSchema.index({ product: 1, type: 1 });

const Interaction = mongoose.model("Interaction", interactionSchema);

module.exports = Interaction;
