import mongoose from "mongoose";

const shareDriveSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    fileKey: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    folder: {
      type: String,
      default: "root",
      trim: true,
    },
    visibility: {
      type: String,
      enum: ["private", "public"],
      default: "private",
    },
    sharedWith: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        permission: {
          type: String,
          enum: ["view", "download", "edit"],
          default: "view",
        },
      },
    ],
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      //   required: true,
    },
    downloads: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    expiryDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
shareDriveSchema.index({ companyId: 1, folder: 1 });
shareDriveSchema.index({ uploadedBy: 1 });
shareDriveSchema.index({ visibility: 1 });
shareDriveSchema.index({ tags: 1 });

export default mongoose.models.ShareDrive ||
  mongoose.model("ShareDrive", shareDriveSchema);
