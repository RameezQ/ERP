import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    permissions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Permission" }],
    isActive: { type: Boolean, default: true },
    isSystem: { type: Boolean, default: false },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    removed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

roleSchema.index({ name: 1, companyId: 1 }, { unique: true });

roleSchema.methods.hasPermission = function (permissionName) {
  return this.permissions.some(
    (p) => p.name === permissionName || p.toString() === permissionName
  );
};

roleSchema.statics.getWithPermissions = function (roleId) {
  return this.findById(roleId).populate("permissions");
};

roleSchema.statics.seedDefaults = async function () {
  const count = await this.countDocuments();
  if (count > 0) return;

  const Permission = mongoose.models.Permission;
  const allPermissions = await Permission.find();
  const permMap = Object.fromEntries(
    allPermissions.map((p) => [p.name, p._id])
  );

  const roles = [
    {
      name: "super_admin",
      displayName: "Super Admin",
      isSystem: true,
      permissions: allPermissions.map((p) => p._id),
    },
    {
      name: "admin",
      displayName: "Admin",
      isSystem: true,
      permissions: Object.keys(permMap)
        .filter((p) => !p.includes("settings") || p === "settings.view")
        .map((name) => permMap[name]),
    },
    {
      name: "hr_manager",
      displayName: "HR Manager",
      isSystem: true,
      permissions: ["employees", "departments", "dashboard", "reports"]
        .flatMap((m) =>
          ["view", "create", "edit", "export"].map((a) => `${m}.${a}`)
        )
        .filter((name) => permMap[name])
        .map((name) => permMap[name]),
    },
    {
      name: "employee",
      displayName: "Employee",
      isSystem: true,
      permissions: ["dashboard.view", "employees.view"]
        .filter((name) => permMap[name])
        .map((name) => permMap[name]),
    },
  ];

  await this.insertMany(roles);
  console.log(`✅ Seeded ${roles.length} roles`);
};

export default mongoose.models.Role || mongoose.model("Role", roleSchema);
