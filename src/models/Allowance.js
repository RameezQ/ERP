import mongoose from "mongoose";

const allowanceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["Fixed", "Percentage"], default: "Fixed" },
    value: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR" },
    active: { type: Boolean, default: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    removed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

allowanceSchema.index({ companyId: 1, name: 1 }, { unique: true, partialFilterExpression: { removed: false } });

export default mongoose.models.Allowance || mongoose.model("Allowance", allowanceSchema);
