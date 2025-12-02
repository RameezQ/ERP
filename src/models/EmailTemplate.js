// src/models/EmailTemplate.js
import mongoose from "mongoose";

const emailTemplateSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "welcome",
        "onboarding",
        "attendance",
        "leave",
        "payroll",
        "termination",
        "general",
        "notification",
        "reminder",
        "system",
      ],
      default: "general",
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    htmlContent: {
      type: String,
      required: true,
    },
    textContent: {
      type: String,
      required: false,
    },
    variables: [
      {
        name: {
          type: String,
          required: true,
        },
        description: {
          type: String,
          required: true,
        },
        defaultValue: {
          type: String,
          default: "",
        },
        required: {
          type: Boolean,
          default: false,
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    designSettings: {
      theme: {
        type: String,
        enum: ["corporate", "modern", "minimal", "colorful"],
        default: "corporate",
      },
      primaryColor: {
        type: String,
        default: "#3B82F6",
      },
      fontFamily: {
        type: String,
        enum: ["Arial", "Helvetica", "Times New Roman", "Georgia", "Roboto"],
        default: "Arial",
      },
      logo: {
        url: String,
        alt: String,
      },
    },
    usage: {
      totalSent: {
        type: Number,
        default: 0,
      },
      lastUsed: {
        type: Date,
      },
      thisMonth: {
        type: Number,
        default: 0,
      },
    },
    version: {
      type: Number,
      default: 1,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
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

// Compound index for company + slug uniqueness
emailTemplateSchema.index({ company: 1, slug: 1 }, { unique: true });

// Pre-save middleware to generate slug
emailTemplateSchema.pre("save", function (next) {
  if (this.isNew || this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  }
  next();
});

// Static methods
emailTemplateSchema.statics.getByCompany = function (companyId, options = {}) {
  const query = { company: companyId };

  if (options.category) {
    query.category = options.category;
  }

  if (options.isActive !== undefined) {
    query.isActive = options.isActive;
  }

  return this.find(query)
    .populate("createdBy", "name email")
    .populate("updatedBy", "name email")
    .sort({ createdAt: -1 });
};

emailTemplateSchema.statics.getBySlug = function (companyId, slug) {
  return this.findOne({ company: companyId, slug, isActive: true }).populate(
    "createdBy",
    "name email"
  );
};

emailTemplateSchema.statics.getDefault = function (companyId, category) {
  return this.findOne({
    company: companyId,
    category,
    isDefault: true,
    isActive: true,
  });
};

// Instance methods
emailTemplateSchema.methods.incrementUsage = function () {
  this.usage.totalSent += 1;
  this.usage.thisMonth += 1;
  this.usage.lastUsed = new Date();
  return this.save();
};

emailTemplateSchema.methods.parseTemplate = function (variables = {}) {
  let subject = this.subject;
  let htmlContent = this.htmlContent;
  let textContent = this.textContent || "";

  // Replace variables in format {{variableName}}
  Object.keys(variables).forEach((key) => {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g");
    subject = subject.replace(regex, variables[key] || "");
    htmlContent = htmlContent.replace(regex, variables[key] || "");
    textContent = textContent.replace(regex, variables[key] || "");
  });

  return {
    subject,
    htmlContent,
    textContent,
  };
};

export default mongoose.models.EmailTemplate ||
  mongoose.model("EmailTemplate", emailTemplateSchema);
