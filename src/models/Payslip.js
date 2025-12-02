import mongoose from "mongoose";

const lineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    type: { type: String, trim: true }, // e.g., 'attendance', 'fixed', 'percentage'
    days: { type: Number, min: 0 }, // for attendance-based deductions
    rate: { type: Number, min: 0 }, // per-day rate for attendance deductions
    metadata: { type: mongoose.Schema.Types.Mixed }, // additional info
  },
  { _id: false }
);

const detailsSchema = new mongoose.Schema(
  {
    department: { type: String, trim: true },
    designation: { type: String, trim: true },
    joiningDate: { type: Date },
    currency: { type: String, default: "PKR" },
    workLocation: { type: String, trim: true },
    employeeType: { type: String, trim: true },
    gender: { type: String, trim: true },
  },
  { _id: false }
);

const employeeSnapshotSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    employeeId: { type: String, trim: true },
  },
  { _id: false }
);

const changelogEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: { type: String, trim: true },
    action: { type: String, required: true }, // 'created', 'updated', 'status_changed'
    timestamp: { type: Date, default: Date.now },
    changes: { type: mongoose.Schema.Types.Mixed }, // detailed changes object
    summary: { type: String, trim: true }, // human-readable summary
  },
  { _id: true }
);

const payslipSchema = new mongoose.Schema(
  {
    payrun: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payrun",
      required: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      // required: true,
      index: true,
    },
    employeeRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },

    employee: { type: employeeSnapshotSchema, required: true },
    baseSalary: { type: Number, required: true, min: 0 },
    allowances: { type: [lineSchema], default: [] },
    deductions: { type: [lineSchema], default: [] },
    net: { type: Number, required: true },
    workingDays: { type: Number, min: 0 }, // total working days in the month
    isManuallyModified: { type: Boolean, default: false }, // Flag for manually edited payslips
    status: {
      type: String,
      enum: ["DRAFT", "APPROVED", "PAID"],
      default: "DRAFT",
      index: true,
    },
    details: { type: detailsSchema, default: () => ({}) },
    currency: { type: String, default: "PKR" },
    removed: { type: Boolean, default: false, index: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approverName: { type: String, trim: true },
    approvedAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    changelog: { type: [changelogEntrySchema], default: [] }, // Track all changes
  },
  { timestamps: true }
);

export default mongoose.models.Payslip ||
  mongoose.model("Payslip", payslipSchema);
