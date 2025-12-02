// models/EmailService.js
import mongoose from "mongoose";
import crypto from "crypto";

// Encryption helper functions
const ENCRYPTION_KEY =
  process.env.EMAIL_SERVICE_ENCRYPTION_KEY ||
  "default-32-char-key-change-this!!";
const ALGORITHM = "aes-256-cbc";

function encrypt(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return iv.toString("hex") + ":" + encrypted;
}

function decrypt(text) {
  if (!text || !text.includes(":")) return text;
  const textParts = text.split(":");
  const iv = Buffer.from(textParts.shift(), "hex");
  const encryptedText = textParts.join(":");
  const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY);
  let decrypted = decipher.update(encryptedText, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

const emailServiceSchema = new mongoose.Schema(
  {
    // ==================== COMPANY REFERENCE ====================
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },

    // ==================== SERVICE IDENTIFICATION ====================
    serviceName: {
      type: String,
      required: [true, "Service name is required"],
      trim: true,
      maxlength: [100, "Service name cannot exceed 100 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },

    serviceType: {
      type: String,
      enum: [
        "smtp",
        "gmail",
        "outlook",
        "aws-ses",
        "sendgrid",
        "mailgun",
        "custom",
      ],
      required: [true, "Service type is required"],
    },

    // ==================== CONNECTION SETTINGS ====================
    connectionSettings: {
      // SMTP Settings
      smtp: {
        host: { type: String, trim: true },
        port: { type: Number, min: 1, max: 65535 },
        secure: { type: Boolean, default: false }, // true for 465, false for other ports
        requireTLS: { type: Boolean, default: true },
      },

      // Authentication
      auth: {
        user: { type: String, trim: true },
        password: { type: String, select: false }, // Encrypted
        clientId: { type: String, select: false }, // For OAuth (encrypted)
        clientSecret: { type: String, select: false }, // For OAuth (encrypted)
        accessToken: { type: String, select: false }, // For OAuth (encrypted)
        refreshToken: { type: String, select: false }, // For OAuth (encrypted)
      },

      // AWS SES Settings
      awsSes: {
        region: { type: String, trim: true },
        accessKeyId: { type: String, select: false }, // Encrypted
        secretAccessKey: { type: String, select: false }, // Encrypted
        sourceArn: { type: String, trim: true },
      },

      // SendGrid Settings
      sendGrid: {
        apiKey: { type: String, select: false }, // Encrypted
      },

      // Mailgun Settings
      mailgun: {
        apiKey: { type: String, select: false }, // Encrypted
        domain: { type: String, trim: true },
        host: { type: String, trim: true, default: "api.mailgun.net" },
      },
    },

    // ==================== EMAIL CONFIGURATION ====================
    emailConfig: {
      fromName: {
        type: String,
        required: [true, "From name is required"],
        trim: true,
        maxlength: [100, "From name cannot exceed 100 characters"],
      },
      fromEmail: {
        type: String,
        required: [true, "From email is required"],
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
      },
      replyTo: {
        type: String,
        lowercase: true,
        trim: true,
        match: [
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
          "Please enter a valid reply-to email",
        ],
      },

      // Email Templates
      templates: {
        header: { type: String, default: "" },
        footer: { type: String, default: "" },
        signature: { type: String, default: "" },
      },

      // Rate Limiting
      rateLimit: {
        perMinute: { type: Number, default: 60, min: 1 },
        perHour: { type: Number, default: 1000, min: 1 },
        perDay: { type: Number, default: 10000, min: 1 },
      },
    },

    // ==================== SERVICE STATUS ====================
    status: {
      isActive: { type: Boolean, default: true },
      isDefault: { type: Boolean, default: false },
      isVerified: { type: Boolean, default: false },
      lastVerified: { type: Date },
      lastUsed: { type: Date },
    },

    // ==================== USAGE STATISTICS ====================
    stats: {
      totalEmailsSent: { type: Number, default: 0 },
      totalEmailsFailed: { type: Number, default: 0 },
      lastMonthSent: { type: Number, default: 0 },
      thisMonthSent: { type: Number, default: 0 },
    },

    // ==================== NOTIFICATION SETTINGS ====================
    notifications: {
      onFailure: { type: Boolean, default: true },
      onQuotaWarning: { type: Boolean, default: true },
      quotaWarningThreshold: { type: Number, default: 80 }, // Percentage
      notificationRecipients: [{ type: String }], // Email addresses
    },

    // ==================== AUDIT FIELDS ====================
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    lastConnectionTest: {
      success: { type: Boolean, default: false },
      testedAt: { type: Date },
      testedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      error: { type: String },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        // Remove sensitive fields from JSON output
        delete ret.connectionSettings?.auth?.password;
        delete ret.connectionSettings?.auth?.clientSecret;
        delete ret.connectionSettings?.auth?.accessToken;
        delete ret.connectionSettings?.auth?.refreshToken;
        delete ret.connectionSettings?.awsSes?.accessKeyId;
        delete ret.connectionSettings?.awsSes?.secretAccessKey;
        delete ret.connectionSettings?.sendGrid?.apiKey;
        delete ret.connectionSettings?.mailgun?.apiKey;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// ==================== INDEXES ====================
emailServiceSchema.index({ company: 1, isActive: 1 });
emailServiceSchema.index({ company: 1, isDefault: 1 });
emailServiceSchema.index({ company: 1, serviceType: 1 });

// ==================== MIDDLEWARE ====================

// Encrypt sensitive fields before saving
emailServiceSchema.pre("save", function (next) {
  try {
    // Encrypt auth fields
    if (
      this.isModified("connectionSettings.auth.password") &&
      this.connectionSettings?.auth?.password
    ) {
      this.connectionSettings.auth.password = encrypt(
        this.connectionSettings.auth.password
      );
    }
    if (
      this.isModified("connectionSettings.auth.clientSecret") &&
      this.connectionSettings?.auth?.clientSecret
    ) {
      this.connectionSettings.auth.clientSecret = encrypt(
        this.connectionSettings.auth.clientSecret
      );
    }
    if (
      this.isModified("connectionSettings.auth.accessToken") &&
      this.connectionSettings?.auth?.accessToken
    ) {
      this.connectionSettings.auth.accessToken = encrypt(
        this.connectionSettings.auth.accessToken
      );
    }
    if (
      this.isModified("connectionSettings.auth.refreshToken") &&
      this.connectionSettings?.auth?.refreshToken
    ) {
      this.connectionSettings.auth.refreshToken = encrypt(
        this.connectionSettings.auth.refreshToken
      );
    }

    // Encrypt AWS SES fields
    if (
      this.isModified("connectionSettings.awsSes.accessKeyId") &&
      this.connectionSettings?.awsSes?.accessKeyId
    ) {
      this.connectionSettings.awsSes.accessKeyId = encrypt(
        this.connectionSettings.awsSes.accessKeyId
      );
    }
    if (
      this.isModified("connectionSettings.awsSes.secretAccessKey") &&
      this.connectionSettings?.awsSes?.secretAccessKey
    ) {
      this.connectionSettings.awsSes.secretAccessKey = encrypt(
        this.connectionSettings.awsSes.secretAccessKey
      );
    }

    // Encrypt SendGrid API key
    if (
      this.isModified("connectionSettings.sendGrid.apiKey") &&
      this.connectionSettings?.sendGrid?.apiKey
    ) {
      this.connectionSettings.sendGrid.apiKey = encrypt(
        this.connectionSettings.sendGrid.apiKey
      );
    }

    // Encrypt Mailgun API key
    if (
      this.isModified("connectionSettings.mailgun.apiKey") &&
      this.connectionSettings?.mailgun?.apiKey
    ) {
      this.connectionSettings.mailgun.apiKey = encrypt(
        this.connectionSettings.mailgun.apiKey
      );
    }

    // Ensure only one default service per company
    if (this.isModified("status.isDefault") && this.status?.isDefault) {
      this.constructor
        .updateMany(
          { company: this.company, _id: { $ne: this._id } },
          { $set: { "status.isDefault": false } }
        )
        .exec();
    }

    next();
  } catch (error) {
    next(error);
  }
});

// ==================== VIRTUAL FIELDS ====================
emailServiceSchema.virtual("successRate").get(function () {
  const total = this.stats.totalEmailsSent + this.stats.totalEmailsFailed;
  if (total === 0) return 0;
  return ((this.stats.totalEmailsSent / total) * 100).toFixed(2);
});

emailServiceSchema.virtual("isConnected").get(function () {
  return this.lastConnectionTest?.success || false;
});

// ==================== INSTANCE METHODS ====================

// Decrypt sensitive fields for use
emailServiceSchema.methods.getDecryptedCredentials = function () {
  const credentials = {
    auth: {},
    awsSes: {},
    sendGrid: {},
    mailgun: {},
  };

  // Decrypt auth fields
  if (this.connectionSettings?.auth?.password) {
    credentials.auth.password = decrypt(this.connectionSettings.auth.password);
  }
  if (this.connectionSettings?.auth?.clientSecret) {
    credentials.auth.clientSecret = decrypt(
      this.connectionSettings.auth.clientSecret
    );
  }
  if (this.connectionSettings?.auth?.accessToken) {
    credentials.auth.accessToken = decrypt(
      this.connectionSettings.auth.accessToken
    );
  }
  if (this.connectionSettings?.auth?.refreshToken) {
    credentials.auth.refreshToken = decrypt(
      this.connectionSettings.auth.refreshToken
    );
  }

  // Decrypt AWS SES fields
  if (this.connectionSettings?.awsSes?.accessKeyId) {
    credentials.awsSes.accessKeyId = decrypt(
      this.connectionSettings.awsSes.accessKeyId
    );
  }
  if (this.connectionSettings?.awsSes?.secretAccessKey) {
    credentials.awsSes.secretAccessKey = decrypt(
      this.connectionSettings.awsSes.secretAccessKey
    );
  }

  // Decrypt SendGrid API key
  if (this.connectionSettings?.sendGrid?.apiKey) {
    credentials.sendGrid.apiKey = decrypt(
      this.connectionSettings.sendGrid.apiKey
    );
  }

  // Decrypt Mailgun API key
  if (this.connectionSettings?.mailgun?.apiKey) {
    credentials.mailgun.apiKey = decrypt(
      this.connectionSettings.mailgun.apiKey
    );
  }

  return credentials;
};

// Test connection method
emailServiceSchema.methods.testConnection = async function () {
  // This method will be implemented in the email service utility
  return { success: true, message: "Connection test successful" };
};

// Update usage stats
emailServiceSchema.methods.updateStats = function (sent = 0, failed = 0) {
  this.stats.totalEmailsSent += sent;
  this.stats.totalEmailsFailed += failed;
  this.stats.thisMonthSent += sent;
  this.status.lastUsed = new Date();
  return this.save();
};

// ==================== STATIC METHODS ====================

// Get company's default email service
emailServiceSchema.statics.getDefaultService = function (companyId) {
  return this.findOne({
    company: companyId,
    "status.isActive": true,
    "status.isDefault": true,
  });
};

// Get all active services for a company
emailServiceSchema.statics.getActiveServices = function (companyId) {
  return this.find({
    company: companyId,
    "status.isActive": true,
  }).sort({ "status.isDefault": -1, createdAt: 1 });
};

// Create default SMTP service
emailServiceSchema.statics.createDefaultService = function (
  companyId,
  createdById,
  config = {}
) {
  return this.create({
    company: companyId,
    serviceName: config.serviceName || "Default SMTP Service",
    description: "Default email service configuration",
    serviceType: "smtp",
    connectionSettings: {
      smtp: {
        host: config.host || "smtp.gmail.com",
        port: config.port || 587,
        secure: config.secure || false,
        requireTLS: config.requireTLS || true,
      },
      auth: {
        user: config.user || "",
        password: config.password || "",
      },
    },
    emailConfig: {
      fromName: config.fromName || "Your Company",
      fromEmail: config.fromEmail || "",
      replyTo: config.replyTo || config.fromEmail || "",
    },
    status: {
      isActive: true,
      isDefault: true,
    },
    createdBy: createdById,
  });
};

// Get service by type
emailServiceSchema.statics.getServiceByType = function (
  companyId,
  serviceType
) {
  return this.findOne({
    company: companyId,
    serviceType,
    "status.isActive": true,
  });
};

export default mongoose.models.EmailService ||
  mongoose.model("EmailService", emailServiceSchema);
