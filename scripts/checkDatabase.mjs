// scripts/checkDatabase.mjs
/**
 * Script to verify database contents
 */

import mongoose from "mongoose";

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://hashdecodes:xktir65MFVMM1GZk@cluster0.ksdv4.mongodb.net/gms?retryWrites=true&w=majority";

// Connect to database
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("🔌 Connected to MongoDB Atlas");
    console.log("📍 Database:", mongoose.connection.db.databaseName);
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

// Simple schema definitions for checking
const permissionSchema = new mongoose.Schema({}, { collection: "permissions" });
const roleSchema = new mongoose.Schema({}, { collection: "roles" });
const userSchema = new mongoose.Schema({}, { collection: "users" });
const companySchema = new mongoose.Schema({}, { collection: "companies" });

const Permission =
  mongoose.models.Permission || mongoose.model("Permission", permissionSchema);
const Role = mongoose.models.Role || mongoose.model("Role", roleSchema);
const User = mongoose.models.User || mongoose.model("User", userSchema);
const Company =
  mongoose.models.Company || mongoose.model("Company", companySchema);

async function checkDatabase() {
  try {
    await connectDB();

    console.log("\n📊 Database Collection Status:");

    // Check all collections
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();
    console.log(`📋 Available Collections: ${collections.length}`);
    collections.forEach((col) => {
      console.log(`   • ${col.name}`);
    });

    // Check permissions
    const permissionCount = await Permission.countDocuments();
    console.log(`\n🔑 Permissions: ${permissionCount} documents`);

    if (permissionCount > 0) {
      const samplePermissions = await Permission.find().limit(5);
      console.log("   Sample permissions:");
      samplePermissions.forEach((p) => {
        console.log(
          `   • ${p.name || p.module + "." + p.action} - ${p.displayName}`
        );
      });
    }

    // Check roles
    const roleCount = await Role.countDocuments();
    console.log(`\n👥 Roles: ${roleCount} documents`);

    if (roleCount > 0) {
      const sampleRoles = await Role.find().limit(5);
      console.log("   Sample roles:");
      sampleRoles.forEach((r) => {
        console.log(
          `   • ${r.displayName} (${r.permissions?.length || 0} permissions)`
        );
      });
    }

    // Check users
    const userCount = await User.countDocuments();
    console.log(`\n👤 Users: ${userCount} documents`);

    // Check companies
    const companyCount = await Company.countDocuments();
    console.log(`\n🏢 Companies: ${companyCount} documents`);

    // Check if permissions have the expected structure
    if (permissionCount > 0) {
      const samplePerm = await Permission.findOne();
      console.log("\n🔍 Sample Permission Structure:");
      console.log(JSON.stringify(samplePerm, null, 2));
    }

    console.log("\n✅ Database check complete!");

    if (permissionCount === 0 && roleCount === 0) {
      console.log("\n⚠️  No permissions or roles found!");
      console.log("💡 This could mean:");
      console.log("   1. The seeding script didn't run successfully");
      console.log("   2. Connected to a different database");
      console.log("   3. Collection names don't match");

      console.log("\n🔄 Try running the seeding script again:");
      console.log("   node scripts/seedPermissions.mjs");
    }
  } catch (error) {
    console.error("❌ Error checking database:", error);
  } finally {
    await mongoose.disconnect();
    console.log("\n🔌 Disconnected from MongoDB");
    process.exit(0);
  }
}

// Run the check
checkDatabase();
