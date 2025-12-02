// models/InventoryItem.js
import mongoose from "mongoose";

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
    },
    itemCode: {
      type: String,
      //   required: [true, "Item code is required"],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryCategory",
      required: [true, "Category is required"],
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    barcode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    unit: {
      type: String,
      required: [true, "Unit is required"],
      enum: [
        "pcs",
        "kg",
        "g",
        "l",
        "ml",
        "m",
        "cm",
        "box",
        "carton",
        "dozen",
        "pack",
        "unit",
      ],
      default: "pcs",
    },
    reorderLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    minStockLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxStockLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    costPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventorySupplier",
    },
    location: {
      warehouse: {
        type: String,
        trim: true,
      },
      rack: {
        type: String,
        trim: true,
      },
      bin: {
        type: String,
        trim: true,
      },
    },
    specifications: {
      weight: Number,
      dimensions: {
        length: Number,
        width: Number,
        height: Number,
        unit: {
          type: String,
          enum: ["cm", "m", "in", "ft"],
          default: "cm",
        },
      },
      color: String,
      material: String,
      brand: String,
      model: String,
    },
    images: [
      {
        url: String,
        filename: String,
        type: String,
        size: Number,
      },
    ],
    tags: [String],
    isActive: {
      type: Boolean,
      default: true,
    },
    isSerialized: {
      type: Boolean,
      default: false,
    },
    serialNumbers: [
      {
        serialNumber: String,
        status: {
          type: String,
          enum: ["available", "sold", "damaged", "reserved"],
          default: "available",
        },
        purchaseDate: Date,
        warrantyExpiry: Date,
      },
    ],
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      //   required: true,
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

// Indexes for better query performance
inventoryItemSchema.index({ company: 1, itemCode: 1 });
inventoryItemSchema.index({ category: 1 });
inventoryItemSchema.index({ supplier: 1 });
inventoryItemSchema.index({ name: "text", description: "text" });

// Virtual for stock status
inventoryItemSchema.virtual("stockStatus").get(function () {
  if (this.currentStock <= this.reorderLevel) return "critical";
  if (this.currentStock <= this.minStockLevel) return "low";
  if (this.currentStock >= this.maxStockLevel) return "overstocked";
  return "normal";
});

// Enable virtuals in JSON
inventoryItemSchema.set("toJSON", { virtuals: true });
inventoryItemSchema.set("toObject", { virtuals: true });

const InventoryItem =
  mongoose.models.InventoryItem ||
  mongoose.model("InventoryItem", inventoryItemSchema);

export default InventoryItem;
