import mongoose from "mongoose";

const OptionSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
    },
    value: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      default: null,
    },
    icon: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const ValidationSchema = new mongoose.Schema(
  {
    // Text validation
    minLength: { type: Number, min: 0 },
    maxLength: { type: Number, min: 1 },
    pattern: { type: String }, // Regex pattern

    // Number validation
    min: { type: Number },
    max: { type: Number },
    step: { type: Number, default: 1 },
    allowDecimals: { type: Boolean, default: true }, // For percentage questions

    // Date validation
    minDate: { type: Date },
    maxDate: { type: Date },

    // Selection validation
    minSelections: { type: Number, min: 0 },
    maxSelections: { type: Number, min: 1 },

    // Rating validation
    ratingScale: { type: Number, default: 5, min: 2, max: 10 },
    ratingLabels: [String], // Labels for rating values

    // File validation
    maxFileSize: { type: Number, min: 1 }, // Maximum file size in MB
    allowedFileTypes: [String], // Allowed file extensions (e.g., ['pdf', 'jpg', 'png'])
    allowMultiple: { type: Boolean, default: false }, // Allow multiple file uploads

    // Custom validation message
    errorMessage: { type: String, trim: true },
  },
  { _id: false }
);

const QuestionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },

  type: {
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
      "percentage", // New percentage type
      "date",
      "time",
      "datetime",
      "file", // New file upload type
      "signature", // New signature type
      "location", // New location type
    ],
  },

  // Question options for select/radio/checkbox types
  options: {
    type: [OptionSchema],
    default: [],
    validate: {
      validator: function (options) {
        const requiresOptions = ["select", "multiselect", "radio", "checkbox"];
        if (requiresOptions.includes(this.type)) {
          return options && options.length > 0;
        }
        return true;
      },
      message:
        "Options are required for select, multiselect, radio, and checkbox question types",
    },
  },

  // Question configuration
  required: {
    type: Boolean,
    default: false,
  },

  placeholder: {
    type: String,
    trim: true,
    maxlength: 200,
  },

  description: {
    type: String,
    trim: true,
    maxlength: 1000,
  },

  helpText: {
    type: String,
    trim: true,
    maxlength: 500,
  },

  // Enhanced validation rules
  validation: ValidationSchema,

  // Question targeting and scoring
  target: {
    type: Number,
    min: 0,
    validate: {
      validator: function (value) {
        // For percentage questions, target should be between 0-100
        if (this.type === "percentage" && value !== undefined) {
          return value >= 0 && value <= 100;
        }
        return value === undefined || value >= 0;
      },
      message: "Target must be 0 or greater (0-100 for percentage questions)",
    },
  },

  marks: {
    type: Number,
    min: 0,
  },

  // Legacy field for backward compatibility
  weight: {
    type: Number,
    min: 0,
  },

  // Question ordering and display
  order: {
    type: Number,
    default: 0,
    min: 0,
  },

  // Question grouping
  section: {
    type: String,
    trim: true,
  },

  // Conditional logic
  conditional: {
    dependsOn: { type: mongoose.Schema.Types.ObjectId }, // Reference to another question
    condition: {
      type: String,
      enum: [
        "equals",
        "not_equals",
        "contains",
        "greater_than",
        "less_than",
        "is_empty",
        "is_not_empty",
      ],
    },
    value: mongoose.Schema.Types.Mixed,
  },

  // Question metadata (non-validation settings)
  metadata: {
    allowOther: { type: Boolean, default: false }, // Allow "Other" option
    randomizeOptions: { type: Boolean, default: false }, // Randomize option order
    allowMultipleRows: { type: Boolean, default: false }, // For matrix questions
    defaultValue: mongoose.Schema.Types.Mixed,
    customCSS: String,
    customJS: String,
  },
});

// Define which validation fields are allowed for each question type
const QUESTION_TYPE_VALIDATION_FIELDS = {
  text: ["minLength", "maxLength", "pattern", "errorMessage"],
  textarea: ["minLength", "maxLength", "errorMessage"],
  select: ["errorMessage"],
  multiselect: ["minSelections", "maxSelections", "errorMessage"],
  radio: ["errorMessage"],
  checkbox: ["minSelections", "maxSelections", "errorMessage"],
  rating: ["ratingScale", "ratingLabels", "errorMessage"],
  number: ["min", "max", "step", "errorMessage"],
  percentage: ["min", "max", "step", "allowDecimals", "errorMessage"],
  date: ["minDate", "maxDate", "errorMessage"],
  time: ["errorMessage"],
  datetime: ["minDate", "maxDate", "errorMessage"],
  file: ["maxFileSize", "allowedFileTypes", "allowMultiple", "errorMessage"],
  signature: ["errorMessage"],
  location: ["errorMessage"],
};

// Pre-save middleware to clean validation fields based on question type
QuestionSchema.pre("save", function (next) {
  // Migrate legacy weight to marks
  if (this.weight !== undefined && this.marks === undefined) {
    this.marks = this.weight;
    this.weight = undefined;
  }

  if (this.isModified("validation") || this.isModified("type")) {
    const allowedFields = QUESTION_TYPE_VALIDATION_FIELDS[this.type] || [
      "errorMessage",
    ];
    const cleanedValidation = {};

    // Only keep validation fields that are allowed for this question type
    allowedFields.forEach((field) => {
      if (
        this.validation &&
        this.validation[field] !== undefined &&
        this.validation[field] !== null
      ) {
        // Don't save empty strings, empty arrays, or default values
        const value = this.validation[field];
        if (value !== "" && !(Array.isArray(value) && value.length === 0)) {
          // For numbers, don't save if it's a default value that doesn't make sense
          if (typeof value === "number") {
            // Don't save step: 1 for non-number questions
            if (field === "step" && value === 1 && this.type !== "number") {
              return;
            }
            // Don't save ratingScale: 5 for non-rating questions
            if (
              field === "ratingScale" &&
              value === 5 &&
              this.type !== "rating"
            ) {
              return;
            }
          }
          cleanedValidation[field] = value;
        }
      }
    });

    this.validation = cleanedValidation;
  }
  next();
});

// Enhanced template schema with better organization and features
const FeedbackTemplateSchema = new mongoose.Schema(
  {
    // Basic information
    feedbackName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    // Template organization
    category: {
      type: String,
      trim: true,
      default: "general",
      index: true,
    },

    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 50,
      },
    ],

    // Questions array with enhanced validation
    questions: {
      type: [QuestionSchema],
      default: [],
      validate: {
        validator: function (questions) {
          return questions && questions.length > 0;
        },
        message: "At least one question is required",
      },
    },

    // Template configuration
    settings: {
      // Display settings
      theme: {
        type: String,
        enum: ["default", "minimal", "modern", "classic"],
        default: "default",
      },

      showProgressBar: { type: Boolean, default: true },
      allowSaveAndContinue: { type: Boolean, default: false },
      showQuestionNumbers: { type: Boolean, default: true },
      questionsPerPage: { type: Number, default: 0, min: 0 }, // 0 = all on one page

      // Submission settings
      allowMultipleSubmissions: { type: Boolean, default: true },
      requireAuthentication: { type: Boolean, default: false },
      allowAnonymous: { type: Boolean, default: true },
      collectRespondentInfo: { type: Boolean, default: false },

      // Notification settings
      notifyOnSubmission: { type: Boolean, default: false },
      emailNotifications: [String], // Email addresses to notify

      // Response settings
      showResponseSummary: { type: Boolean, default: false },
      allowResponseEditing: { type: Boolean, default: false },
      responseEditTimeLimit: { type: Number }, // Hours

      // Custom settings
      customThankyouMessage: String,
      redirectUrl: String,
      customCSS: String,
      customJS: String,
    },

    // Template status and lifecycle
    status: {
      type: String,
      enum: ["draft", "active", "paused", "archived", "deleted"],
      default: "draft",
      index: true,
    },

    version: {
      type: Number,
      default: 1,
      min: 1,
    },

    // Publishing information
    publishedAt: Date,
    archivedAt: Date,

    // Usage statistics
    stats: {
      totalViews: { type: Number, default: 0 },
      totalSubmissions: { type: Number, default: 0 },
      completionRate: { type: Number, default: 0 },
      averageTimeToComplete: { type: Number, default: 0 }, // in seconds
      lastSubmissionAt: Date,
    },

    // Access control
    visibility: {
      type: String,
      enum: ["public", "private", "internal", "restricted"],
      default: "private",
    },

    allowedRoles: [
      {
        type: String,
        trim: true,
      },
    ],

    allowedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    allowedCompanies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company",
      },
    ],

    // Audit trail
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Soft delete
    removed: {
      type: Boolean,
      default: false,
      index: true,
    },

    removedAt: Date,

    // Template relationships
    parentTemplate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackTemplate",
    },

    clonedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeedbackTemplate",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
FeedbackTemplateSchema.index({
  feedbackName: "text",
  description: "text",
  tags: "text",
});
FeedbackTemplateSchema.index({ status: 1, createdAt: -1 });
FeedbackTemplateSchema.index({ category: 1, status: 1 });
FeedbackTemplateSchema.index({ createdBy: 1, status: 1 });
FeedbackTemplateSchema.index({ tags: 1 });
FeedbackTemplateSchema.index({ removed: 1, status: 1 });

// Virtual for response count (if you have a responses collection)
FeedbackTemplateSchema.virtual("responseCount", {
  ref: "FeedbackResponse",
  localField: "_id",
  foreignField: "templateId",
  count: true,
});

// Pre-save middleware
FeedbackTemplateSchema.pre("save", function (next) {
  // Update version on changes (except stats)
  if (this.isModified() && !this.isNew && !this.isModified("stats")) {
    this.version += 1;
  }

  // Set publishedAt when status changes to active
  if (
    this.isModified("status") &&
    this.status === "active" &&
    !this.publishedAt
  ) {
    this.publishedAt = new Date();
  }

  // Set archivedAt when status changes to archived
  if (
    this.isModified("status") &&
    this.status === "archived" &&
    !this.archivedAt
  ) {
    this.archivedAt = new Date();
  }

  // Set removedAt when soft deleting
  if (this.isModified("removed") && this.removed && !this.removedAt) {
    this.removedAt = new Date();
  }

  // Clean up validation fields for each question based on type
  if (this.isModified("questions")) {
    this.questions.forEach((question, index) => {
      question.order = index;

      // Migrate legacy weight to marks
      if (question.weight !== undefined && question.marks === undefined) {
        question.marks = question.weight;
        question.weight = undefined;
      }

      // Clean validation fields based on question type
      if (question.validation) {
        const allowedFields = QUESTION_TYPE_VALIDATION_FIELDS[
          question.type
        ] || ["errorMessage"];
        const cleanedValidation = {};

        allowedFields.forEach((field) => {
          if (
            question.validation[field] !== undefined &&
            question.validation[field] !== null
          ) {
            const value = question.validation[field];
            if (value !== "" && !(Array.isArray(value) && value.length === 0)) {
              // Skip default values that don't make sense for the question type
              if (typeof value === "number") {
                if (
                  field === "step" &&
                  value === 1 &&
                  question.type !== "number"
                ) {
                  return;
                }
                if (
                  field === "ratingScale" &&
                  value === 5 &&
                  question.type !== "rating"
                ) {
                  return;
                }
              }
              cleanedValidation[field] = value;
            }
          }
        });

        question.validation = cleanedValidation;
      }
    });
  }

  next();
});

// Static methods
FeedbackTemplateSchema.statics.findActive = function () {
  return this.find({ status: "active", removed: false });
};

FeedbackTemplateSchema.statics.findByCategory = function (category) {
  return this.find({ category, removed: false });
};

FeedbackTemplateSchema.statics.findPublic = function () {
  return this.find({ visibility: "public", status: "active", removed: false });
};

// Instance methods
FeedbackTemplateSchema.methods.publish = function () {
  this.status = "active";
  this.publishedAt = new Date();
  return this.save();
};

FeedbackTemplateSchema.methods.archive = function () {
  this.status = "archived";
  this.archivedAt = new Date();
  return this.save();
};

FeedbackTemplateSchema.methods.softDelete = function (deletedBy) {
  this.removed = true;
  this.removedAt = new Date();
  this.deletedBy = deletedBy;
  return this.save();
};

FeedbackTemplateSchema.methods.clone = function (clonedBy, newName) {
  const cloned = new this.constructor({
    ...this.toObject(),
    _id: undefined,
    feedbackName: newName || `${this.feedbackName} (Copy)`,
    status: "draft",
    version: 1,
    createdBy: clonedBy,
    updatedBy: clonedBy,
    clonedFrom: this._id,
    publishedAt: undefined,
    archivedAt: undefined,
    stats: {
      totalViews: 0,
      totalSubmissions: 0,
      completionRate: 0,
      averageTimeToComplete: 0,
    },
  });

  return cloned.save();
};

export default mongoose.models.FeedbackTemplate ||
  mongoose.model("FeedbackTemplate", FeedbackTemplateSchema);
