// Reliable seeding script with individual inserts
import mongoose from "mongoose";

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://hashdecodes:xktir65MFVMM1GZk@cluster0.ksdv4.mongodb.net/gms?retryWrites=true&w=majority";

// Actions
const ACTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "export",
  "import",
  "manage",
];

// Permission Schema
const permissionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    module: { type: String, required: true },
    action: { type: String, required: true, enum: ACTIONS },
    isActive: { type: Boolean, default: true },
    description: { type: String },
  },
  { timestamps: true }
);

const Permission =
  mongoose.models.Permission || mongoose.model("Permission", permissionSchema);

async function connectDB() {
  console.log("🔌 Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  console.log("✅ Connected to MongoDB");
}

async function loadSidebar() {
  const sidebarModule = await import("../src/data/sidebarModules.js");
  const { getSidebarModules } = sidebarModule;
  return getSidebarModules();
}

async function generatePermissions() {
  console.log("🏗️ Generating permissions...");

  const modules = await loadSidebar();
  console.log(`📂 Loaded ${modules.length} sidebar modules`);

  const allPermissions = new Set();
  const moduleNames = new Set();

  // Extract from sidebar
  modules.forEach((module) => {
    if (module.permission) {
      allPermissions.add(module.permission);
      moduleNames.add(module.permission.split(".")[0]);
    }
    if (module.extraPermission) {
      const extras = Array.isArray(module.extraPermission)
        ? module.extraPermission
        : [module.extraPermission];
      extras.forEach((perm) => {
        allPermissions.add(perm);
        moduleNames.add(perm.split(".")[0]);
      });
    }
  });

  // Generate CRUD permissions
  const generatedPermissions = [];
  moduleNames.forEach((module) => {
    ACTIONS.forEach((action) => {
      generatedPermissions.push({
        name: `${module}.${action}`,
        module,
        action,
        isActive: true,
        description: `${
          action.charAt(0).toUpperCase() + action.slice(1)
        } ${module}`,
      });
    });
  });

  // Add sidebar permissions
  allPermissions.forEach((perm) => {
    const [module, action] = perm.split(".");
    if (ACTIONS.includes(action)) {
      generatedPermissions.push({
        name: perm,
        module,
        action,
        isActive: true,
        description: `${
          action.charAt(0).toUpperCase() + action.slice(1)
        } ${module}`,
      });
    }
  });

  // Remove duplicates
  const uniquePerms = generatedPermissions.reduce((acc, perm) => {
    if (!acc.find((p) => p.name === perm.name)) {
      acc.push(perm);
    }
    return acc;
  }, []);

  console.log(`📊 Generated ${uniquePerms.length} unique permissions`);
  return uniquePerms;
}

async function seedPermissions() {
  console.log("🌱 STARTING PERMISSION SEEDING");
  console.log("═".repeat(50));

  try {
    await connectDB();
    const permissions = await generatePermissions();

    console.log("💾 Inserting permissions into database...");
    let inserted = 0;
    let updated = 0;
    let errors = 0;

    for (let i = 0; i < permissions.length; i++) {
      const perm = permissions[i];

      if (i % 20 === 0) {
        console.log(`   Processing ${i + 1}/${permissions.length}...`);
      }

      try {
        const result = await Permission.findOneAndUpdate(
          { name: perm.name },
          perm,
          { upsert: true, new: true }
        );

        if (result.createdAt === result.updatedAt) {
          inserted++;
        } else {
          updated++;
        }
      } catch (error) {
        errors++;
        if (errors < 5) {
          // Only log first few errors
          console.log(`     ❌ Error with ${perm.name}: ${error.message}`);
        }
      }
    }

    console.log("\n✅ SEEDING COMPLETED!");
    console.log(`   📝 Inserted: ${inserted}`);
    console.log(`   🔄 Updated: ${updated}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📊 Total: ${permissions.length}`);

    // Final count
    const totalInDB = await Permission.countDocuments();
    console.log(`   💾 Total in database: ${totalInDB}`);
  } catch (error) {
    console.error("💥 SEEDING FAILED:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
    process.exit(0);
  }
}

seedPermissions();
