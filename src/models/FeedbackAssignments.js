import mongoose from "mongoose";

const FeedbackAssignmentSchema = new mongoose.Schema(
  {
    // Employee being assigned the report
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Report template being assigned
    feedbackTemplate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackTemplate",
      required: true,
      index: true,
    },

    // Assignment details
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    // Users that this employee reports to (supervisors)
    reportingTo: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        firstName: { type: String, required: true },
        lastName: { type: String },
        email: { type: String, required: true },
        notificationSettings: {
          email: { type: Boolean, default: true },
          inApp: { type: Boolean, default: true },
          whatsapp: { type: Boolean, default: false },
        },
      },
    ],

    daysOfWeek: {
      type: [Number],
      required: true,
      validate: {
        validator: function (days) {
          return days.length > 0 && days.every((day) => day >= 0 && day <= 6);
        },
        message: "Must specify at least one valid day of the week (0-6)",
      },
    },

    // Submission schedule
    submissionFrequency: {
      type: String,
      // enum: ["daily", "weekly", "biweekly", "monthly"],
      default: "daily",
    },

    // Due time for submission (24-hour format)
    dueTime: {
      type: String,
      default: "17:00", // 5:00 PM
      validate: {
        validator: function (time) {
          return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
        },
        message: "Due time must be in HH:MM format",
      },
    },

    // Assignment status
    status: {
      type: String,
      enum: ["active", "paused", "completed", "cancelled"],
      default: "active",
      index: true,
    },

    // Assignment validity period
    startDate: {
      type: Date,
      default: Date.now,
    },

    endDate: {
      type: Date,
      validate: {
        validator: function (endDate) {
          return !endDate || endDate > this.startDate;
        },
        message: "End date must be after start date",
      },
    },

    // Submission settings
    allowLateSubmission: {
      type: Boolean,
      default: true,
    },

    reminderSettings: {
      enabled: { type: Boolean, default: true },
      reminderTime: { type: String, default: "09:00" }, // Morning reminder
      reminderDaysBefore: { type: Number, default: 0 }, // Remind on the same day
    },

    // Employee notification settings
    employeeNotificationSettings: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false },
    },

    // Assignment notes
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    // Priority level
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },

    // Statistics
    stats: {
      totalExpectedSubmissions: { type: Number, default: 0 },
      completedSubmissions: { type: Number, default: 0 },
      lateSubmissions: { type: Number, default: 0 },
      missedSubmissions: { type: Number, default: 0 },
      lastSubmissionAt: Date,
      nextDueDate: Date,
    },

    // Company context
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    // Audit fields
    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: Date,
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
FeedbackAssignmentSchema.index({ employee: 1, status: 1 });
FeedbackAssignmentSchema.index({ reportTemplate: 1, status: 1 });
FeedbackAssignmentSchema.index({ company: 1, status: 1 });
FeedbackAssignmentSchema.index({ assignedBy: 1, assignedAt: -1 });
FeedbackAssignmentSchema.index({ "stats.nextDueDate": 1, status: 1 });

// Virtual for completion rate
FeedbackAssignmentSchema.virtual("completionRate").get(function () {
  if (this.stats.totalExpectedSubmissions === 0) return 0;
  return (
    (this.stats.completedSubmissions / this.stats.totalExpectedSubmissions) *
    100
  );
});

// Virtual for days of week labels
FeedbackAssignmentSchema.virtual("dayLabels").get(function () {
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return this.daysOfWeek?.map((day) => dayNames[day]);
});

// Method to calculate next due date
FeedbackAssignmentSchema.methods.calculateNextDueDate = function () {
  const now = new Date();
  const today = now.getDay();

  // Find next occurrence of assigned days
  let nextDay = this.daysOfWeek.find((day) => day > today);
  if (!nextDay) {
    // If no day found this week, get the first day of next week
    nextDay = this.daysOfWeek[0] + 7;
  }

  const daysUntilNext =
    nextDay > today ? nextDay - today : 7 - (today - nextDay);
  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + daysUntilNext);

  // Set the due time
  const [hours, minutes] = this.dueTime.split(":").map(Number);
  nextDate.setHours(hours, minutes, 0, 0);

  return nextDate;
};

// Method to check if assignment is currently active
FeedbackAssignmentSchema.methods.isCurrentlyActive = function () {
  const now = new Date();
  const isAfterStart = !this.startDate || now >= this.startDate;
  const isBeforeEnd = !this.endDate || now <= this.endDate;
  return (
    this.status === "active" && isAfterStart && isBeforeEnd && !this.isDeleted
  );
};

// Pre-save middleware to calculate next due date
FeedbackAssignmentSchema.pre("save", function (next) {
  if (
    this.isModified("daysOfWeek") ||
    this.isModified("dueTime") ||
    this.isNew
  ) {
    this.stats.nextDueDate = this.calculateNextDueDate();
  }
  next();
});

// Ensure unique assignment per employee-report pair
FeedbackAssignmentSchema.index(
  { employee: 1, reportTemplate: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: { $ne: true } },
  }
);

export default mongoose.models.FeedbackAssignments ||
  mongoose.model("FeedbackAssignments", FeedbackAssignmentSchema);
