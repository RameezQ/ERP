import mongoose from "mongoose";

const NotificationPreferenceSchema = new mongoose.Schema(
  {
    // System-wide settings (no user field - this is global)

    // Default notification methods for all notifications
    defaultMethods: [
      {
        type: String,
        enum: ["in_app", "email", "sms", "none"],
        default: ["in_app"],
      },
    ],

    // Category-specific preferences
    categories: {
      tasks: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      requests: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      comments: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      reports: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      leave: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      attendance: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
      payroll: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app", "email"],
          },
        ],
      },
      salary: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app", "email"],
          },
        ],
      },
      general: {
        enabled: { type: Boolean, default: true },
        methods: [
          {
            type: String,
            enum: ["in_app", "email", "sms", "none"],
            default: ["in_app"],
          },
        ],
      },
    },

    // Time-based preferences
    quietHours: {
      enabled: { type: Boolean, default: false },
      startTime: { type: String, default: "22:00" }, // 24-hour format
      endTime: { type: String, default: "08:00" },
      timezone: { type: String, default: "UTC" },
    },

    // Frequency settings
    frequency: {
      type: String,
      enum: ["immediate", "hourly", "daily", "weekly"],
      default: "immediate",
    },

    // Email-specific settings
    emailSettings: {
      digestEnabled: { type: Boolean, default: false },
      digestFrequency: {
        type: String,
        enum: ["daily", "weekly"],
        default: "daily",
      },
    },

    // SMS-specific settings
    smsSettings: {
      enabled: { type: Boolean, default: false },
      phoneNumber: { type: String, trim: true },
    },

    // Identifier for this config (e.g., 'default', 'company_xyz')
    configName: {
      type: String,
      default: "default",
    },

    // Company context (for multi-company support)
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },

    // Metadata
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
NotificationPreferenceSchema.index({ configName: 1 }, { unique: true });
NotificationPreferenceSchema.index({ companyId: 1 });

// Pre-save middleware to update updatedAt
NotificationPreferenceSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

// Static methods
NotificationPreferenceSchema.statics.getSystemPreferences = async function (
  configName = "default"
) {
  return this.findOne({ configName }).lean();
};

NotificationPreferenceSchema.statics.getDefaultPreferences = function () {
  return {
    defaultMethods: ["in_app"],
    categories: {
      tasks: { enabled: true, methods: ["in_app"] },
      comments: { enabled: true, methods: ["in_app"] },
      requests: { enabled: true, methods: ["in_app"] },
      reports: { enabled: true, methods: ["in_app"] },
      leave: { enabled: true, methods: ["in_app"] },
      attendance: { enabled: true, methods: ["in_app"] },
      payroll: { enabled: true, methods: ["in_app", "email"] },
      salary: { enabled: true, methods: ["in_app", "email"] },
      general: { enabled: true, methods: ["in_app"] },
    },
    quietHours: {
      enabled: false,
      startTime: "22:00",
      endTime: "08:00",
      timezone: "UTC",
    },
    frequency: "immediate",
    emailSettings: {
      digestEnabled: false,
      digestFrequency: "daily",
    },
    smsSettings: {
      enabled: false,
      phoneNumber: "",
    },
  };
};

NotificationPreferenceSchema.statics.createDefaultConfig = async function (
  configName = "default",
  companyId = null
) {
  const defaultPrefs = this.getDefaultPreferences();
  return this.create({
    configName,
    companyId,
    ...defaultPrefs,
  });
};

export default mongoose.models.NotificationPreference ||
  mongoose.model("NotificationPreference", NotificationPreferenceSchema);
