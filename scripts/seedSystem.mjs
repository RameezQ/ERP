import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

// Import models
import Permission from "../src/models/Permission.js";
import Role from "../src/models/Role.js";

async function seedPermissionSystem() {
  try {
    console.log("🔄 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    console.log("🔄 Seeding permissions...");
    await Permission.seedDefaults();

    console.log("🔄 Seeding roles...");
    await Role.seedDefaults();

    console.log("🔄 Verification:");
    const permissionCount = await Permission.countDocuments();
    const roleCount = await Role.countDocuments();

    console.log(`📋 Permissions: ${permissionCount}`);
    console.log(`👥 Roles: ${roleCount}`);
    console.log("🎉 Permission system seeded successfully!");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
  } finally {
    await mongoose.connection.close();
    console.log("📱 Database connection closed");
  }
}

seedPermissionSystem();
