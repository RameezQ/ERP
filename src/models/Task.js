import mongoose from "mongoose";
import Counter from "./Counter.js";

const SubDoc = new mongoose.Schema(
  {
    name: String,
    url: String,
  },
  { _id: false }
);

const CommentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    text: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
    attachments: { type: [SubDoc], default: [] },
  },
  { _id: false }
);

const SubtaskSchema = new mongoose.Schema(
  {
    text: { type: String, trim: true },
    completed: { type: Boolean, default: false },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false }
);

const TaskSchema = new mongoose.Schema(
  {
    taskId: { type: Number, unique: true },
    taskName: { type: String, trim: true },
    description: { type: String, trim: true, default: "" },
    assignedTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    dueDate: { type: Date },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "blocked", "completed", "on_hold"],
      default: "not_started",
    },
    // Per-assignee notification preferences
    notifications: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
          },
        ],
      },
    ],
    notifyOnlyUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    duration: { type: Number, default: 0 },
    skill: { type: String, trim: true },
    attachments: { type: [SubDoc], default: [] },
    comments: { type: [CommentSchema], default: [] },
    // Related report information (for tasks created from report questions)
    relatedReport: {
      responseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ReportResponse",
      },
      questionId: { type: mongoose.Schema.Types.ObjectId },
      questionTitle: { type: String, trim: true },
      templateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ReportTemplate",
      },
    },
    // Company context
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
    // Tags for categorization
    tags: [{ type: String, trim: true }],
    subtasks: { type: [SubtaskSchema], default: [] },
    removed: { type: Boolean, default: false },
    // Archive fields
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Recurring task fields
    isRecurring: { type: Boolean, default: false },
    recurrenceType: {
      type: String,
      enum: ["daily", "weekly", "monthly", null],
      default: null,
    },
    recurrenceDays: [String], // for weekly: ["Monday","Friday"]
  },
  { timestamps: true }
);

// Pre-save middleware to auto-increment taskId
TaskSchema.pre("save", async function (next) {
  if (this.isNew) {
    try {
      this.taskId = await Counter.getNextSequence("taskId");
    } catch (error) {
      return next(error);
    }
  }
  next();
});

export default mongoose.models.Task || mongoose.model("Task", TaskSchema);
