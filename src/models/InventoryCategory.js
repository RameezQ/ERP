// models/InventoryCategory.js
import mongoose from "mongoose";

const inventoryCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
    },
    code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryCategory",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Index for better query performance
inventoryCategorySchema.index({ company: 1, name: 1 });
inventoryCategorySchema.index({ parent: 1 });

const InventoryCategory =
  mongoose.models.InventoryCategory ||
  mongoose.model("InventoryCategory", inventoryCategorySchema);

export default InventoryCategory;
