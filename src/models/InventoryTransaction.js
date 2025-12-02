// models/InventoryTransaction.js
import mongoose from "mongoose";

const inventoryTransactionSchema = new mongoose.Schema(
  {
    transactionNumber: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "purchase",
        "sale",
        "return",
        "adjustment",
        "transfer",
        "damage",
        "loss",
        "production",
        "consumption",
      ],
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
    unitPrice: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventorySupplier",
    },
    referenceNumber: {
      type: String,
      trim: true,
    },
    referenceType: {
      type: String,
      enum: ["purchase_order", "sales_order", "invoice", "manual", "other"],
      default: "manual",
    },
    fromLocation: {
      warehouse: String,
      rack: String,
      bin: String,
    },
    toLocation: {
      warehouse: String,
      rack: String,
      bin: String,
    },
    serialNumbers: [String],
    reason: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    attachments: [
      {
        url: String,
        filename: String,
        type: String,
        size: Number,
      },
    ],
    transactionDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "cancelled"],
      default: "completed",
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
inventoryTransactionSchema.index({ company: 1, transactionNumber: 1 });
inventoryTransactionSchema.index({ item: 1, transactionDate: -1 });
inventoryTransactionSchema.index({ type: 1, transactionDate: -1 });
inventoryTransactionSchema.index({ supplier: 1 });

// Auto-generate transaction number
inventoryTransactionSchema.pre("save", async function (next) {
  if (this.isNew && !this.transactionNumber) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    // Count transactions for this month
    const count = await mongoose.models.InventoryTransaction.countDocuments({
      company: this.company,
      createdAt: {
        $gte: new Date(year, date.getMonth(), 1),
        $lt: new Date(year, date.getMonth() + 1, 1),
      },
    });

    const sequence = String(count + 1).padStart(4, "0");
    this.transactionNumber = `INV-${year}${month}-${sequence}`;
  }
  next();
});

const InventoryTransaction =
  mongoose.models.InventoryTransaction ||
  mongoose.model("InventoryTransaction", inventoryTransactionSchema);

export default InventoryTransaction;
