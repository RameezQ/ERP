import mongoose from "mongoose";

const shareDriveFolderSchema = new mongoose.Schema(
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
    parentFolder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ShareDriveFolder",
      default: null, // null means it's a root folder
    },
    path: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      default: "#3B82F6", // blue
    },
    icon: {
      type: String,
      default: "folder",
    },
    visibility: {
      type: String,
      enum: ["private", "public", "shared"],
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
          enum: ["view", "edit", "manage"],
          default: "view",
        },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
shareDriveFolderSchema.index({ company: 1, parentFolder: 1 });
shareDriveFolderSchema.index({ createdBy: 1 });
shareDriveFolderSchema.index({ path: 1 });
shareDriveFolderSchema.index({ isDeleted: 1 });

// Virtual for full path name
shareDriveFolderSchema.virtual("fullPath").get(function () {
  return this.path || this.name;
});

// Method to get folder hierarchy
shareDriveFolderSchema.methods.getHierarchy = async function () {
  const hierarchy = [];
  let current = this;

  while (current) {
    hierarchy.unshift({
      _id: current._id,
      name: current.name,
      path: current.path,
    });

    if (current.parentFolder) {
      current = await this.model("ShareDriveFolder").findById(
        current.parentFolder
      );
    } else {
      break;
    }
  }

  return hierarchy;
};

export default mongoose.models.ShareDriveFolder ||
  mongoose.model("ShareDriveFolder", shareDriveFolderSchema);
