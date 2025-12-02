import mongoose from "mongoose";

const totalsSchema = new mongoose.Schema(
  {
    employees: { type: Number, default: 0, min: 0 },
    gross: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    net: { type: Number, default: 0 },
  },
  { _id: false }
);

const payrunSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },
    year: { type: Number, required: true, min: 1900 },
    month: { type: Number, required: true, min: 1, max: 12 },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    status: {
      type: String,
      enum: ["DRAFT", "APPROVED", "PAID", "CANCELLED"],
      default: "DRAFT",
      index: true,
    },
    totals: { type: totalsSchema, default: () => ({}) },
    note: { type: String, trim: true },

    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    approverName: { type: String, trim: true },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    removed: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

payrunSchema.index(
  { company: 1, year: 1, month: 1 },
  { unique: true, partialFilterExpression: { removed: false } }
);

export default mongoose.models.Payrun || mongoose.model("Payrun", payrunSchema);
