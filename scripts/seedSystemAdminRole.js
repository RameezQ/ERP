// scripts/seedSystemAdminRole.js
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Role from "../src/models/Role.js";
import UserCompanyRole from "../src/models/UserCompanyRole.js";
import Company from "../src/models/Company.js";
import { config } from "dotenv";

// Load environment variables
config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI environment variable is not set");
  console.log("Please set MONGODB_URI in your .env.local file");
  process.exit(1);
}

async function connectDB() {
  try {
    if (mongoose.connections[0].readyState) {
      console.log("Already connected to MongoDB");
      return;
    }

    await mongoose.connect(MONGODB_URI);
    console.log("🔌 Connected to MongoDB");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error;
  }
}

async function seedSystemAdminRole() {
  try {
    await connectDB();

    // Find the system admin user
    const systemAdmin = await User.findOne({
      email: "admin@system.com",
      role: "super_admin",
    });

    if (!systemAdmin) {
      console.log(
        "❌ System admin user not found. Please run seed:system-user first."
      );
      return;
    }

    // Find or create a super_admin role
    let superAdminRole = await Role.findOne({ name: "super_admin" });

    if (!superAdminRole) {
      console.log(
        "❌ Super admin role not found. Please run seed:permissions first."
      );
      return;
    }

    // Get first available company or create a default one
    let company = await Company.findOne({ removed: { $ne: true } });

    if (!company) {
      console.log("📢 Creating default system company...");
      company = new Company({
        companyName: "System Administration",
        email: "admin@system.com",
        website: "https://system.local",
        mobileNo: "+1-000-000-0000",
        isActive: true,
      });
      await company.save();
      console.log("✅ Default company created");
    }

    // Check if UserCompanyRole already exists
    const existingRole = await UserCompanyRole.findOne({
      userId: systemAdmin._id,
      companyId: company._id,
    });

    if (existingRole) {
      console.log("✅ System admin role assignment already exists");
      console.log("👤 User:", systemAdmin.email);
      console.log("🏢 Company:", company.companyName);
      console.log("🛡️ Role:", superAdminRole.displayName);
      return;
    }

    // Create UserCompanyRole assignment
    const userCompanyRole = new UserCompanyRole({
      userId: systemAdmin._id,
      companyId: company._id,
      roleId: superAdminRole._id,
      isPrimary: true,
      isActive: true,
      assignedAt: new Date(),
    });

    await userCompanyRole.save();

    console.log("✅ System admin role assignment created successfully!");
    console.log("👤 User:", systemAdmin.email);
    console.log("🏢 Company:", company.companyName);
    console.log("🛡️ Role:", superAdminRole.displayName);
    console.log("🔑 Permissions: ALL (super_admin)");
  } catch (error) {
    console.error("❌ Error creating system admin role:", error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

// Run the seed function
seedSystemAdminRole();
