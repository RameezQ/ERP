const mongoose = require("mongoose");

const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Todo title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    dueDate: {
      type: Date,
      default: function () {
        // Default to today
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        return today;
      },
    },
    completedAt: {
      type: Date,
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for faster queries
todoSchema.index({ user: 1, isDeleted: 1, dueDate: 1 });
todoSchema.index({ user: 1, status: 1, isDeleted: 1 });

// Virtual for checking if overdue
todoSchema.virtual("isOverdue").get(function () {
  if (this.status === "completed") return false;
  return new Date() > new Date(this.dueDate);
});

// Pre-save middleware to set completedAt when status changes to completed
todoSchema.pre("save", function (next) {
  if (
    this.isModified("status") &&
    this.status === "completed" &&
    !this.completedAt
  ) {
    this.completedAt = new Date();
  }
  if (this.isModified("status") && this.status !== "completed") {
    this.completedAt = null;
  }
  next();
});

// Soft delete method
todoSchema.methods.softDelete = function () {
  this.isDeleted = true;
  return this.save();
};

const Todo = mongoose.models.Todo || mongoose.model("Todo", todoSchema);

export default Todo;
