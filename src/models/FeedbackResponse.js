import mongoose from "mongoose";
import { type } from "os";
import { date } from "zod";
import Counter from "./Counter.js";

const AnswerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    questionTitle: {
      type: String,
      required: true,
      trim: true,
    },
    questionType: {
      type: String,
      required: true,
      enum: [
        "text",
        "textarea",
        "select",
        "multiselect",
        "radio",
        "checkbox",
        "rating",
        "number",
        "percentage",
        "date",
        "time",
        "datetime",
        "file",
        "signature",
        "location",
      ],
    },
    answer: {
      type: mongoose.Schema.Types.Mixed,
      // required: true,
    },
    // For file uploads
    files: [
      {
        filename: String,
        originalName: String,
        mimetype: String,
        size: Number,
        path: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    // For location answers
    location: {
      latitude: Number,
      longitude: Number,
      address: String,
      accuracy: Number,
    },
    // For signature answers
    signature: {
      dataUrl: String,
      timestamp: { type: Date, default: Date.now },
    },
    // Manager assessment fields
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    target: { type: Number },
    marks: { type: Number },
    remarksHistory: [
      {
        remark: {
          type: String,
          required: true,
          trim: true,
          maxlength: 1000,
        },
        assessedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        assessorName: {
          type: String,
          trim: true,
        },
        assessorEmail: {
          type: String,
          trim: true,
        },
        score: {
          type: Number,
          min: 0,
          max: 100,
        },
        assessedAt: {
          type: Date,
          default: Date.now,
        },
        isLatest: {
          type: Boolean,
          default: true,
        },
        taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
        taskStatus: {
          type: String,
          enum: ["pending", "in_progress", "completed"],
          default: "pending",
        },
      },
    ],

    // Metadata
    answeredAt: {
      type: Date,
      default: Date.now,
    },
    skipped: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const FeedbackResponseSchema = new mongoose.Schema(
  {
    feedbackNumber: { type: Number, unique: true, sparse: true },
    // Template reference
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackTemplate",
      required: true,
      index: true,
    },

    // Assignment reference (optional - for assigned feedback)
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackAssignments",
      index: true,
    },
    templateName: {
      type: String,
      required: true,
      trim: true,
    },
    templateVersion: {
      type: Number,
      default: 1,
    },

    // Respondent information
    respondentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    respondentInfo: {
      name: String,
      email: String,
      phone: String,
      department: String,
      position: String,
      employeeId: String,
    },

    // Company context
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },

    // Response data
    answers: [AnswerSchema],

    // Response metadata
    status: {
      type: String,
      enum: ["draft", "submitted", "reviewed", "approved", "rejected"],
      default: "draft",
      index: true,
    },

    // Timing information
    startedAt: {
      type: Date,
      default: Date.now,
    },
    submittedAt: Date,
    reviewedAt: Date,

    // Time tracking
    timeSpent: {
      type: Number, // in seconds
      default: 0,
    },

    // IP and device information (for audit)
    ipAddress: String,
    userAgent: String,
    deviceInfo: {
      browser: String,
      os: String,
      device: String,
    },

    // Progress tracking
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    reportingTo: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        firstName: {
          type: String,
        },
        lastName: {
          type: String,
        },
        email: {
          type: String,
        },
        status: {
          type: String,
          enum: ["pending", "approved", "rejected", "reviewed"],
          default: "pending",
        },
        date: Date,
      },
    ],
    comments: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        userName: {
          type: String,
        },
        userEmail: {
          type: String,
        },
        comment: {
          type: String,
          required: true,
          trim: true,
        },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    // Response validation
    isValid: {
      type: Boolean,
      default: true,
    },
    validationErrors: [String],
    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
    },
    dateOfResponse: {
      type: String,
    },
    questions: { type: Number, default: 0 },
    // Review information
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
    },

    // Flags
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    flagged: {
      type: Boolean,
      default: false,
    },
    flagReason: String,

    // Soft delete
    removed: {
      type: Boolean,
      default: false,
      index: true,
    },
    removedAt: Date,
    removedBy: {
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

// Indexes for better query performance
FeedbackResponseSchema.index({ templateId: 1, respondentId: 1 });
FeedbackResponseSchema.index({ templateId: 1, status: 1 });
FeedbackResponseSchema.index({ respondentId: 1, createdAt: -1 });
FeedbackResponseSchema.index({ company: 1, status: 1 });
FeedbackResponseSchema.index({ submittedAt: -1 });
FeedbackResponseSchema.index({ removed: 1, status: 1 });

// Compound index for analytics
FeedbackResponseSchema.index({
  templateId: 1,
  status: 1,
  submittedAt: -1,
});

// Virtual for total questions answered
FeedbackResponseSchema.virtual("answeredQuestions").get(function () {
  return (
    this.answers?.filter(
      (answer) =>
        !answer.skipped && answer.answer !== null && answer.answer !== undefined
    ).length || 0
  );
});

// Virtual for total questions
FeedbackResponseSchema.virtual("totalQuestions").get(function () {
  return this.answers?.length || 0;
});

// Virtual for completion status
FeedbackResponseSchema.virtual("isComplete").get(function () {
  return this.status === "submitted" && this.completionPercentage === 100;
});

// Pre-save middleware
FeedbackResponseSchema.pre("save", async function (next) {
  // Auto-increment feedback number for new documents
  if (this.isNew) {
    try {
      this.feedbackNumber = await Counter.getNextSequence("feedbackNumber");
    } catch (error) {
      return next(error);
    }
  }

  // Calculate completion percentage
  if (this.answers && this.answers.length > 0) {
    const answeredCount = this.answers.filter(
      (answer) =>
        !answer.skipped &&
        answer.answer !== null &&
        answer.answer !== undefined &&
        answer.answer !== ""
    ).length;

    this.completionPercentage = Math.round(
      (answeredCount / this.answers.length) * 100
    );
  }

  // Set submitted timestamp
  if (
    this.isModified("status") &&
    this.status === "submitted" &&
    !this.submittedAt
  ) {
    this.submittedAt = new Date();
  }

  // Set reviewed timestamp
  if (
    this.isModified("status") &&
    ["reviewed", "approved", "rejected"].includes(this.status) &&
    !this.reviewedAt
  ) {
    this.reviewedAt = new Date();
  }

  // Set removed timestamp
  if (this.isModified("removed") && this.removed && !this.removedAt) {
    this.removedAt = new Date();
  }

  next();
});

// Static methods
FeedbackResponseSchema.statics.findByTemplate = function (templateId) {
  return this.find({ templateId, removed: false });
};

FeedbackResponseSchema.statics.findByRespondent = function (respondentId) {
  return this.find({ respondentId, removed: false });
};

FeedbackResponseSchema.statics.findSubmitted = function () {
  return this.find({ status: "submitted", removed: false });
};

FeedbackResponseSchema.statics.getResponseStats = function (templateId) {
  return this.aggregate([
    {
      $match: {
        templateId: mongoose.Types.ObjectId(templateId),
        removed: false,
      },
    },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        avgTimeSpent: { $avg: "$timeSpent" },
        avgCompletion: { $avg: "$completionPercentage" },
      },
    },
  ]);
};

// Instance methods
FeedbackResponseSchema.methods.submit = function () {
  this.status = "submitted";
  this.submittedAt = new Date();
  return this.save();
};

FeedbackResponseSchema.methods.approve = function (reviewerId, comments) {
  this.status = "approved";
  this.reviewedBy = reviewerId;
  if (comments) {
    this.comments.push({
      userId: reviewerId,
      comment: comments,
      timestamp: new Date(),
    });
  }
  this.reviewedAt = new Date();
  return this.save();
};

FeedbackResponseSchema.methods.reject = function (reviewerId, comments) {
  this.status = "rejected";
  this.reviewedBy = reviewerId;
  if (comments) {
    this.comments.push({
      userId: reviewerId,
      comment: comments,
      timestamp: new Date(),
    });
  }
  this.reviewedAt = new Date();
  return this.save();
};

FeedbackResponseSchema.methods.softDelete = function (deletedBy) {
  this.removed = true;
  this.removedAt = new Date();
  this.removedBy = deletedBy;
  return this.save();
};

FeedbackResponseSchema.methods.updateAnswer = function (questionId, answer) {
  const existingAnswer = this.answers.find(
    (a) => a.questionId.toString() === questionId.toString()
  );

  if (existingAnswer) {
    existingAnswer.answer = answer;
    existingAnswer.answeredAt = new Date();
    existingAnswer.skipped = false;
  } else {
    this.answers.push({
      questionId,
      answer,
      answeredAt: new Date(),
      skipped: false,
    });
  }

  return this.save();
};

FeedbackResponseSchema.methods.updateAssessment = function (
  questionId,
  score,
  remarks,
  assessedBy,
  assessorInfo = {}
) {
  const existingAnswer = this.answers.find(
    (a) => a.questionId.toString() === questionId.toString()
  );

  if (existingAnswer) {
    // Mark all previous remarks as not latest
    if (existingAnswer.remarksHistory) {
      existingAnswer.remarksHistory.forEach((remark) => {
        remark.isLatest = false;
      });
    }

    // Update current assessment
    existingAnswer.score = score;
    existingAnswer.remarks = remarks;
    existingAnswer.assessedBy = assessedBy;
    existingAnswer.assessedAt = new Date();

    // Add new remark to history if provided
    if (remarks && remarks.trim()) {
      if (!existingAnswer.remarksHistory) {
        existingAnswer.remarksHistory = [];
      }

      existingAnswer.remarksHistory.push({
        remark: remarks,
        assessedBy: assessedBy,
        assessorName: assessorInfo.name || "",
        assessorEmail: assessorInfo.email || "",
        score: score,
        assessedAt: new Date(),
        isLatest: true,
      });
    }
  }

  return this.save();
};

FeedbackResponseSchema.methods.addRemark = function (
  questionId,
  remark,
  assessedBy,
  assessorInfo = {},
  score = null,
  taskId = null,
  taskStatus = "pending"
) {
  const existingAnswer = this.answers.find(
    (a) => a.questionId.toString() === questionId.toString()
  );

  if (existingAnswer) {
    // Mark all previous remarks as not latest
    if (existingAnswer.remarksHistory) {
      existingAnswer.remarksHistory.forEach((remarkItem) => {
        remarkItem.isLatest = false;
      });
    } else {
      existingAnswer.remarksHistory = [];
    }

    // Prepare the new remark object
    const newRemark = {
      remark: remark,
      assessedBy: assessedBy,
      assessorName: assessorInfo.name || "",
      assessorEmail: assessorInfo.email || "",
      score: score,
      assessedAt: new Date(),
      isLatest: true,
    };

    // Add task fields if taskId is provided
    if (taskId) {
      newRemark.taskId = taskId;
      newRemark.taskStatus = taskStatus;
    }

    // Add new remark
    existingAnswer.remarksHistory.push(newRemark);

    // Update the main remarks field with latest remark
    existingAnswer.remarks = remark;
    existingAnswer.assessedBy = assessedBy;
    existingAnswer.assessedAt = new Date();
    if (score !== null) {
      existingAnswer.score = score;
    }
  }

  return this.save();
};

// Virtual method to get latest remark
FeedbackResponseSchema.methods.getLatestRemark = function (questionId) {
  const existingAnswer = this.answers.find(
    (a) => a.questionId.toString() === questionId.toString()
  );

  if (existingAnswer && existingAnswer.remarksHistory) {
    return existingAnswer.remarksHistory.find((remark) => remark.isLatest);
  }
  return null;
};

// Virtual method to get all remarks for a question
FeedbackResponseSchema.methods.getAllRemarks = function (questionId) {
  const existingAnswer = this.answers.find(
    (a) => a.questionId.toString() === questionId.toString()
  );

  if (existingAnswer && existingAnswer.remarksHistory) {
    return existingAnswer.remarksHistory.sort(
      (a, b) => b.assessedAt - a.assessedAt
    );
  }
  return [];
};

export default mongoose.models.FeedbackResponse ||
  mongoose.model("FeedbackResponse", FeedbackResponseSchema);
