import mongoose from "mongoose";

const deductionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["Fixed", "Percentage"], default: "Fixed" },
    value: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR" },
    active: { type: Boolean, default: true },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    addInSalary: { type: Boolean, default: true },
    // New fields for day-based deductions
    daysBased: { type: Boolean, default: false },
    workingDays: {
      type: [String],
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      default: [],
    },
    ratePerDay: { type: Number, min: 0, default: 0 },
    removed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

deductionSchema.index(
  { companyId: 1, name: 1 },
  { unique: true, partialFilterExpression: { removed: false } }
);

export default mongoose.models.Deduction ||
  mongoose.model("Deduction", deductionSchema);
