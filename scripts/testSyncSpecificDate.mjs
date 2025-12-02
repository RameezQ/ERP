#!/usr/bin/env node
/**
 * Script to sync attendance for a specific date to test the system
 * This helps verify that attendance sync is working correctly with alternative week off logic
 *
 * Usage: node scripts/testSyncSpecificDate.mjs [YYYY-MM-DD]
 * Example: node scripts/testSyncSpecificDate.mjs 2025-11-29
 */

import mongoose from "mongoose";
import moment from "moment-timezone";

// Database connection
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/gms";

// Import models and services
let syncAttendanceData;

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Import attendance service
    const attendanceService = await import(
      "../src/services/attendanceService.js"
    );
    syncAttendanceData = attendanceService.syncAttendanceData;
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

/**
 * Main execution function
 */
async function main() {
  console.log("🚀 Starting Attendance Sync Test");
  console.log("=================================\n");

  // Parse command line arguments
  const args = process.argv.slice(2);
  let testDate;

  if (args.length >= 1) {
    testDate = args[0];
  } else {
    // Default to 2025-11-29 (Friday before Saturday)
    testDate = "2025-11-29";
  }

  console.log(`📅 Test Date: ${testDate}`);

  // Validate date format
  if (!moment(testDate, "YYYY-MM-DD", true).isValid()) {
    console.error("❌ Invalid date format. Please use YYYY-MM-DD");
    process.exit(1);
  }

  const dayOfWeek = moment(testDate).format("dddd");
  console.log(`📆 Day of Week: ${dayOfWeek}`);
  console.log(`\n=================================\n`);

  await connectDB();

  try {
    // Prepare sync request
    const syncRequest = {
      from: `${testDate} 00:00:00`,
      to: `${testDate} 23:59:59`,
      pageSize: 1000,
    };

    console.log("🔄 Syncing attendance data...\n");
    console.log("Request:", JSON.stringify(syncRequest, null, 2));
    console.log("\n");

    // Call the sync function
    const result = await syncAttendanceData(syncRequest);

    // Print results
    console.log("\n=================================");
    console.log("📊 SYNC RESULTS");
    console.log("=================================\n");

    if (result.success) {
      console.log("✅ Sync completed successfully!\n");

      console.log("📈 Summary:");
      console.log(
        `   Total records processed: ${result.summary?.totalRecords || 0}`
      );
      console.log(`   Created: ${result.summary?.created || 0}`);
      console.log(`   Updated: ${result.summary?.updated || 0}`);
      console.log(`   Skipped: ${result.summary?.skipped || 0}`);
      console.log(`   Errors: ${result.summary?.errors || 0}`);

      if (result.summary?.absentRecords !== undefined) {
        console.log(`   Absent records: ${result.summary.absentRecords}`);
      }
      if (result.summary?.presentRecords !== undefined) {
        console.log(`   Present records: ${result.summary.presentRecords}`);
      }

      // Show employee details if available
      if (result.details && result.details.length > 0) {
        console.log(
          `\n📋 Employee Records (${result.details.length} total):\n`
        );

        result.details.slice(0, 10).forEach((detail, idx) => {
          console.log(
            `   ${idx + 1}. ${detail.employeeName || "Unknown"} (${
              detail.empNo
            })`
          );
          console.log(`      Status: ${detail.status}`);
          console.log(`      Check-in: ${detail.checkIn}`);
          console.log(`      Check-out: ${detail.checkOut}`);
          if (detail.recordType) {
            console.log(`      Type: ${detail.recordType}`);
          }
          console.log("");
        });

        if (result.details.length > 10) {
          console.log(
            `   ... and ${result.details.length - 10} more records\n`
          );
        }

        // Show status breakdown
        const statusBreakdown = {};
        result.details.forEach((detail) => {
          statusBreakdown[detail.status] =
            (statusBreakdown[detail.status] || 0) + 1;
        });

        console.log("📊 Status Breakdown:");
        Object.entries(statusBreakdown).forEach(([status, count]) => {
          console.log(`   ${status}: ${count}`);
        });
      }

      // Show any errors
      if (result.errorDetails && result.errorDetails.length > 0) {
        console.log(
          `\n⚠️ Errors encountered (${result.errorDetails.length}):\n`
        );
        result.errorDetails.slice(0, 5).forEach((error, idx) => {
          console.log(`   ${idx + 1}. ${error.error}`);
          if (error.empNo) console.log(`      Employee: ${error.empNo}`);
          if (error.date) console.log(`      Date: ${error.date}`);
        });
        if (result.errorDetails.length > 5) {
          console.log(
            `   ... and ${result.errorDetails.length - 5} more errors`
          );
        }
      }
    } else {
      console.log("❌ Sync failed!\n");
      console.log("Error:", result.message || result.error || "Unknown error");

      if (result.requestDetails) {
        console.log("\nRequest details:");
        console.log(JSON.stringify(result.requestDetails, null, 2));
      }
    }

    console.log("\n=================================\n");
  } catch (error) {
    console.error("❌ Script execution error:", error);
    console.error("\nStack trace:", error.stack);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("👋 Disconnected from MongoDB\n");
  }
}

// Run the script
main().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
