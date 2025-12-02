import mongoose from "mongoose";

// 🔧 ACTIONS - Add new actions here if needed
const ACTIONS = [
  "view", // Basic viewing permission
  "create", // Creating new records
  "edit", // Editing existing records
  "delete", // Deleting records
  "export", // Export data (CSV, PDF, etc.)
  "import", // Import data from files
];

// 📊 Helper function to get available actions
export const getAvailableActions = () => ACTIONS;
const permissionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    module: { type: String, required: true }, // Removed enum restriction
    action: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// permissionSchema.index({ name: 1 });
permissionSchema.index({ module: 1, action: 1 });

permissionSchema.virtual("displayName").get(function () {
  return `${this.module}.${this.action}`;
});

permissionSchema.statics.getByModule = function (module) {
  return this.find({ module, isActive: true }).sort({ action: 1 });
};

// 🎯 Get all permissions grouped by module
permissionSchema.statics.getAllGrouped = async function () {
  const permissions = await this.find({ isActive: true }).sort({
    module: 1,
    action: 1,
  });

  const grouped = {};
  permissions.forEach((perm) => {
    if (!grouped[perm.module]) grouped[perm.module] = [];
    grouped[perm.module].push(perm);
  });

  return grouped;
};

// 🔍 Check if a permission exists
permissionSchema.statics.exists = function (permissionName) {
  return this.findOne({ name: permissionName, isActive: true });
};

export default mongoose.models.Permission ||
  mongoose.model("Permission", permissionSchema);
