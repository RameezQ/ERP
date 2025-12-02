// models/LeaveType.js
import mongoose from "mongoose";

const leaveTypeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Leave type title is required"],
      trim: true,
    },
    totalDays: {
      type: Number,
      required: [true, "Total days is required"],
      min: [0, "Total days cannot be negative"],
      default: 0,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company is required"],
    },
    removed: {
      type: Boolean,
      default: true,
    },
    isPaid: {
      type: Boolean,
      default: true,
      description: "Whether this leave type is paid or unpaid",
    },

    carryForward: {
      type: Boolean,
      default: false,
      description: "Whether unused days can be carried forward to next year",
    },
    maxCarryForwardDays: {
      type: Number,
      default: 0,
      description: "Maximum days that can be carried forward",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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
leaveTypeSchema.index({ companyId: 1, isActive: 1 });
leaveTypeSchema.index({ title: 1, companyId: 1 });

export default mongoose.models.LeaveType ||
  mongoose.model("LeaveType", leaveTypeSchema);
