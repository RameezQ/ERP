// scripts/seedSystemUser.js
import mongoose from "mongoose";
import User from "../src/models/User.js";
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

async function seedSystemUser() {
  try {
    await connectDB();

    // Check if system admin already exists
    const existingAdmin = await User.findOne({
      email: "admin@system.com",
      role: "super_admin",
    });

    if (existingAdmin) {
      console.log("✅ System admin already exists:", existingAdmin.email);
      return;
    }

    // Create system admin user
    const systemAdmin = new User({
      name: "System Administrator",
      firstName: "System",
      lastName: "Administrator",
      email: "admin@system.com",
      password: "Admin@123456", // Will be hashed automatically by pre-save hook
      role: "super_admin",
      isUser: true,
      isActive: true,
      status: "Active",
      isEmailVerified: true,
      permissions: ["*"], // All permissions
      employeeId: "SYS001",
      joiningDate: new Date(),
    });

    await systemAdmin.save();

    console.log("✅ System admin user created successfully!");
    console.log("📧 Email: admin@system.com");
    console.log("🔐 Password: Admin@123456");
    console.log("👤 Role: super_admin");
    console.log("🆔 Employee ID: SYS001");
  } catch (error) {
    console.error("❌ Error creating system user:", error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

// Run the seed function
seedSystemUser();
