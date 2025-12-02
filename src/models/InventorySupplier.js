// models/InventorySupplier.js
import mongoose from "mongoose";

const inventorySupplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
    },
    code: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    mobile: {
      type: String,
      trim: true,
    },
    contactPerson: {
      name: String,
      designation: String,
      email: String,
      phone: String,
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      postalCode: String,
    },
    taxInfo: {
      taxId: String,
      taxRegistrationNumber: String,
    },
    paymentTerms: {
      type: String,
      enum: ["cash", "credit", "net15", "net30", "net45", "net60", "net90"],
      default: "net30",
    },
    creditLimit: {
      type: Number,
      default: 0,
    },
    currentBalance: {
      type: Number,
      default: 0,
    },
    bankDetails: {
      bankName: String,
      accountNumber: String,
      accountTitle: String,
      iban: String,
      swiftCode: String,
    },
    website: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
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
inventorySupplierSchema.index({ company: 1, name: 1 });
inventorySupplierSchema.index({ name: "text", email: "text" });

const InventorySupplier =
  mongoose.models.InventorySupplier ||
  mongoose.model("InventorySupplier", inventorySupplierSchema);

export default InventorySupplier;
