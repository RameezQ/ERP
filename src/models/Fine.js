import mongoose from "mongoose";

const fineSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    employeeIdNumber: {
      type: String,
      required: true,
    },
    fineCategory: {
      type: String,
      required: true,
      enum: [
        "Late Arrival",
        "Early Departure",
        "Absenteeism",
        "Misconduct",
        "Equipment Damage",
        "Policy Violation",
        "Other",
      ],
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "PKR",
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Paid", "Cancelled"],
      default: "Approved",
    },
    fineDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    paidDate: {
      type: Date,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    department: {
      type: String,
    },
    designation: {
      type: String,
    },
    notes: {
      type: String,
      trim: true,
    },
    attachments: [
      {
        filename: String,
        url: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    removed: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
fineSchema.index({ employeeId: 1, status: 1 });
fineSchema.index({ companyId: 1, status: 1 });
fineSchema.index({ fineDate: -1 });
fineSchema.index({ dueDate: -1 });

// Prevent model overwrite upon hot-reload
export default mongoose.models.Fine || mongoose.model("Fine", fineSchema);
