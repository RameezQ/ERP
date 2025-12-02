// scripts/detailedCheck.mjs
/**
 * Detailed database check with raw queries
 */

import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://hashdecodes:xktir65MFVMM1GZk@cluster0.ksdv4.mongodb.net/gms?retryWrites=true&w=majority";

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("🔌 Connected to MongoDB Atlas");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

async function detailedCheck() {
  try {
    await connectDB();

    const db = mongoose.connection.db;

    // Direct collection queries
    console.log("\n🔍 Direct Collection Queries:");

    const permissionsCollection = db.collection("permissions");
    const rolesCollection = db.collection("roles");

    const permissionCount = await permissionsCollection.countDocuments();
    const roleCount = await rolesCollection.countDocuments();

    console.log(`📋 Permissions (direct): ${permissionCount}`);
    console.log(`👥 Roles (direct): ${roleCount}`);

    // Get sample documents
    if (permissionCount > 0) {
      const samplePerms = await permissionsCollection.find().limit(3).toArray();
      console.log("\n📋 Sample Permissions:");
      samplePerms.forEach((p) => {
        console.log(
          `   • ${p._id}: ${p.name || "No name"} - ${
            p.displayName || "No display name"
          }`
        );
      });
    }

    if (roleCount > 0) {
      const sampleRoles = await rolesCollection.find().limit(3).toArray();
      console.log("\n👥 Sample Roles:");
      sampleRoles.forEach((r) => {
        console.log(
          `   • ${r._id}: ${r.displayName || r.name || "No name"} (${
            r.permissions?.length || 0
          } permissions)`
        );
      });
    }

    // Check indexes
    const permIndexes = await permissionsCollection.indexes();
    const roleIndexes = await rolesCollection.indexes();

    console.log(`\n📇 Permission Indexes: ${permIndexes.length}`);
    console.log(`📇 Role Indexes: ${roleIndexes.length}`);

    // Check if collections are empty but exist
    if (permissionCount === 0) {
      console.log("\n⚠️  Permissions collection exists but is empty!");

      // Try to create a test permission
      try {
        const testPerm = await permissionsCollection.insertOne({
          name: "test.permission",
          displayName: "Test Permission",
          module: "test",
          action: "permission",
          isActive: true,
          createdAt: new Date(),
        });
        console.log(
          "✅ Test permission created successfully:",
          testPerm.insertedId
        );

        // Delete the test permission
        await permissionsCollection.deleteOne({ _id: testPerm.insertedId });
        console.log("🧹 Test permission cleaned up");
      } catch (error) {
        console.error("❌ Error creating test permission:", error);
      }
    }

    console.log("\n✅ Detailed check complete!");
  } catch (error) {
    console.error("❌ Error in detailed check:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
    process.exit(0);
  }
}

detailedCheck();
