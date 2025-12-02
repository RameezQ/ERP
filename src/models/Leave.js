import mongoose from "mongoose";

const LeaveSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Employee is required"],
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    contact: {
      type: String,
      trim: true,
    },
    type: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveType",
      // enum: ["sick", "casual", "annual", "special", "maternity","others"],
      required: [true, "Leave type is required"],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
      validate: {
        validator: function (value) {
          return !this.startDate || value >= this.startDate;
        },
        message: "End date must be after start date",
      },
    },
    lastDayType: {
      type: String,
      enum: ["full", "half", "non-working"],
      default: "full",
    },
    // If last day is half-day, capture whether it's first or second half
    lastHalf: {
      type: String,
      enum: ["first", "second"],
      required: false,
    },

    leaveDays: {
      type: Number, // calculated automatically
      min: [0, "Leave days cannot be negative"],
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, "Reason cannot exceed 500 characters"],
    },
    attachment: {
      type: String, // file path or URL
      trim: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },

    reviewNote: { type: String, trim: true },

    isReviewed: {
      type: Boolean,
      default: false,
    },

    year: {
      type: Number,
      index: true,
    },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },

    removed: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent overlapping leave requests
LeaveSchema.index({ employee: 1, startDate: 1, endDate: 1 }, { unique: false });

// --- Middleware: save ---
LeaveSchema.pre("save", function (next) {
  if (this.startDate && this.endDate) {
    let diffDays = (this.endDate - this.startDate) / (1000 * 60 * 60 * 24) + 1;

    if (this.lastDayType === "half") {
      diffDays = diffDays - 0.5;
    }
    // For "full" day, we keep the calculated days as is
    // For "non-working", we also keep it as is

    this.leaveDays = diffDays > 0 ? diffDays : 0;
  }

  // Auto-set year from startDate if not already set
  if (this.startDate && !this.year) {
    this.year = new Date(this.startDate).getFullYear();
  }

  next();
});

export default mongoose.models.Leave || mongoose.model("Leave", LeaveSchema);
