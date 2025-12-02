import mongoose from "mongoose";

const ResignationSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Department",
  },
  joinDate: Date,
  lastDay: Date,
  approvedLastDay: Date,
  noticePeriodEnd: Date,

  type: {
    type: String,
    enum: [
      "better_opportunity",
      "relocation",
      "personal",
      "health",
      "work_life_balance",
      "retirement",
    ],
    required: true,
  },

  reason: String,
  submissionDate: { type: Date, default: Date.now },

  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED"],
    default: "PENDING",
  },
  reviewNote: { type: String, trim: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,

  isReviewed: {
    type: Boolean,
    default: false,
  },
});

export default mongoose.models.Resignation ||
  mongoose.model("Resignation", ResignationSchema);
