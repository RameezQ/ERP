import mongoose from "mongoose";

const userCompanyRoleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    // Access configuration
    isActive: { type: Boolean, default: true },
    isPrimary: { type: Boolean, default: false },
    accessLevel: {
      type: String,
      // TODO: Re-enable enum validation after resolving schema conflict
      // enum: {
      //   values: ["company", "department", "team", "personal"],
      //   message: "{VALUE} is not a valid access level. Valid values: company, department, team, personal",
      // },
      default: "company",
      // validate: {
      //   validator: function (value) {
      //     const validValues = ["company", "department", "team", "personal"];
      //     console.log("🔍 Validating accessLevel:", value, "Valid values:", validValues);
      //     return validValues.includes(value);
      //   },
      //   message: "Invalid accessLevel value",
      // },
    },

    // Department and employee info
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: false,
    },
    employeeId: {
      type: String,
      required: false,
    },

    // Permission customization
    customPermissions: [
      {
        type: String, // Permission names like "users.create"
      },
    ],
    deniedPermissions: [
      {
        type: String, // Permission names to deny from role
      },
    ],

    // Additional metadata
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

userCompanyRoleSchema.index({ userId: 1, companyId: 1 }, { unique: true });
userCompanyRoleSchema.index({ userId: 1, isPrimary: 1 });

userCompanyRoleSchema.methods.getEffectivePermissions = async function () {
  const role = await mongoose.models.Role.findById(this.roleId).populate(
    "permissions"
  );

  let permissions = [];

  // Start with role permissions
  if (role?.permissions) {
    permissions = role.permissions.map((p) => p.name || p);
  }

  // Add custom permissions
  if (this.customPermissions?.length) {
    permissions = [...permissions, ...this.customPermissions];
  }

  // Remove denied permissions
  if (this.deniedPermissions?.length) {
    permissions = permissions.filter(
      (p) => !this.deniedPermissions.includes(p)
    );
  }

  // Remove duplicates
  return [...new Set(permissions)];
};

userCompanyRoleSchema.methods.hasPermission = async function (permissionName) {
  const permissions = await this.getEffectivePermissions();
  return permissions.some((p) => p.name === permissionName);
};

userCompanyRoleSchema.statics.getUserPermissions = async function (
  userId,
  companyId = null
) {
  const query = { userId, isActive: true };
  if (companyId) query.companyId = companyId;

  return await this.find(query)
    .populate({ path: "roleId", populate: { path: "permissions" } })
    .populate("companyId", "companyName email logo")
    .populate("department", "title name")
    .sort({ isPrimary: -1 });
};

userCompanyRoleSchema.statics.setPrimaryCompany = async function (
  userId,
  companyId
) {
  await this.updateMany({ userId }, { isPrimary: false });
  return await this.findOneAndUpdate(
    { userId, companyId },
    { isPrimary: true },
    { new: true }
  );
};

userCompanyRoleSchema.pre("save", async function (next) {
  if (this.isPrimary && this.isModified("isPrimary")) {
    await this.constructor.updateMany(
      { userId: this.userId, _id: { $ne: this._id } },
      { isPrimary: false }
    );
  }
  next();
});

export default mongoose.models.UserCompanyRole ||
  mongoose.model("UserCompanyRole", userCompanyRoleSchema);
