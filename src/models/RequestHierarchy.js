import mongoose from "mongoose";

const approverSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["team", "user", "departmentHead"],
      required: true,
      trim: true,
    },
    // refId is only required for 'team' and 'user'; not for 'departmentHead'
    refId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
    },
    // Order defines the approval level (1, 2, 3, etc.)
    order: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    // Whether this approver/level requires approval from all members (true) or just one (false)
    needApproval: {
      type: Boolean,
      default: true,
    },
    // For team approver: whether to take whole team or just HOD
    scope: {
      type: String,
      enum: ["all", "hod"],
      default: "all",
    },
    // Optional cached label for display (not relied upon server-side)
    label: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

const requestHierarchySchema = new mongoose.Schema(
  {
    requestType: {
      type: String,
      enum: ["resignation", "leave", "advance", "loan"],
      required: true,
      trim: true,
    },

    // Global approval mode - when true, single approval from any level is sufficient
    singleApprovalMode: {
      type: Boolean,
      default: false,
    },

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: false,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    deptHeadFirst: {
      type: Boolean,
      default: false,
    },
    approvers: {
      type: [approverSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    removed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes for performance
requestHierarchySchema.index({ companyId: 1, requestType: 1 });
requestHierarchySchema.index({ departmentId: 1, requestType: 1 });
requestHierarchySchema.index({ "approvers.order": 1 });
requestHierarchySchema.index({ removed: 1, createdAt: -1 });

export default mongoose.models.RequestHierarchy ||
  mongoose.model("RequestHierarchy", requestHierarchySchema);
