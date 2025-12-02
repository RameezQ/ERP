import mongoose from "mongoose";

const AdvanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    designation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Designation",
    },
    requestedAmount: {
      type: Number,
      required: true,
      min: [0, "Requested amount must be positive"],
    },
    requestedType: { type: String, enum: ["amount", "percent"], default: "amount" },
    requestedPercent: { type: Number, min: 0 },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, "Reason cannot exceed 1000 characters"],
    },
    dateOfRequest: {
      type: Date,
      default: Date.now,
    },

    // Acknowledgment & signatures
    employeeAcknowledgmentUrl: { type: String, trim: true },

    // Approvals
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    hrApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    hrApprovedAt: { type: Date },
    ceoApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    ceoApprovedAt: { type: Date },
    approvalNote: { type: String, trim: true },

    // Disbursement (to be filled by HR/Accounts)
    paymentMethod: {
      type: String,
      enum: ["cash", "cheque", "bank_transfer", "mobile_wallet"],
    },
    paymentReceived: { type: Boolean, default: false },
    dateOfDisbursement: { type: Date },
    employeeReceiptSignatureUrl: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.Advance ||
  mongoose.model("Advance", AdvanceSchema);
