import { requestCategory, requestStatus } from "@/utils/Enums";
import mongoose from "mongoose";

const RequestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    category: {
      type: String,
      enum: ["resignation", "leave", "advance", "loan"],
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(requestStatus),
      default: "pending",
    },
    details: mongoose.Schema.Types.Mixed,

    // Simplified approval system
    approvals: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        status: {
          type: String,
          enum: ["PENDING", "APPROVED", "REJECTED"],
          default: "PENDING",
        },
        note: { type: String, trim: true },
        actedAt: Date,
        needApproval: { type: Boolean, default: false },
      },
    ],
    submittedAt: { type: Date, default: Date.now },
    removed: { type: Boolean, default: false },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    reviewNote: { type: String, trim: true },

    isReviewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Request ||
  mongoose.model("Request", RequestSchema);
