import { dbConnect } from "./src/lib/dbConnect.js";
import LeaveBalance from "./src/models/LeaveBalance.js";
import User from "./src/models/User.js";
import LeaveType from "./src/models/LeaveType.js";
import Leave from "./src/models/Leave.js";

async function debugLeaveBalance() {
  try {
    await dbConnect();
    console.log("🔗 Database connected");

    // Try to find a user first - we'll get the first user to test
    const firstUser = await User.findOne().select(
      "_id name firstName lastName"
    );
    if (!firstUser) {
      console.log("❌ No users found in database!");
      return;
    }

    const employeeId = firstUser._id.toString();
    const year = 2025;

    console.log(
      `\n🎯 Using employee: ${
        firstUser.name || `${firstUser.firstName} ${firstUser.lastName}`
      } (${employeeId})`
    );
    console.log(`\n🔍 Debugging leave balance for year: ${year}`);

    // 1. First check if user exists
    const user = await User.findById(employeeId);
    console.log(`\n👤 User found:`, {
      found: !!user,
      id: user?._id,
      name: user?.name || `${user?.firstName} ${user?.lastName}`,
      company: user?.company,
    });

    if (!user) {
      console.log("❌ User not found! Please check the employee ID.");
      return;
    }

    // 2. Check for ANY Leave requests for this employee
    const leaveRequests = await Leave.find({
      employee: employeeId,
      removed: false,
    })
      .populate("type", "title totalDays")
      .sort({ createdAt: -1 });

    console.log(`\n📋 Leave Requests found: ${leaveRequests.length}`);
    leaveRequests.forEach((request, index) => {
      console.log(`  Request ${index + 1}:`, {
        id: request._id,
        type: request.type?.title || "Unknown Type",
        startDate: request.startDate,
        endDate: request.endDate,
        leaveDays: request.leaveDays,
        status: request.status,
        year: request.year,
        approvedAt: request.approvedAt,
      });
    });

    // 3. Check approved leaves specifically
    const approvedLeaves = await Leave.find({
      employee: employeeId,
      status: "APPROVED",
      removed: false,
      year: year,
    }).populate("type", "title totalDays");

    console.log(
      `\n✅ Approved Leave Requests for ${year}: ${approvedLeaves.length}`
    );
    let totalUsedDays = {};
    approvedLeaves.forEach((request, index) => {
      const typeTitle = request.type?.title || "Unknown";
      if (!totalUsedDays[typeTitle]) totalUsedDays[typeTitle] = 0;
      totalUsedDays[typeTitle] += request.leaveDays || 0;

      console.log(`  Approved ${index + 1}:`, {
        id: request._id,
        type: typeTitle,
        startDate: request.startDate,
        endDate: request.endDate,
        leaveDays: request.leaveDays,
        approvedAt: request.approvedAt,
      });
    });

    console.log(`\n📊 Total Used Days by Type:`, totalUsedDays);

    // 4. Check raw LeaveBalance document
    const rawBalance = await LeaveBalance.findOne({
      employee: employeeId,
      year: year,
    });

    console.log(`\n📄 Raw LeaveBalance document:`, {
      found: !!rawBalance,
      employee: rawBalance?.employee,
      year: rawBalance?.year,
      balancesCount: rawBalance?.balances?.length || 0,
      lastUpdated: rawBalance?.lastUpdated,
      isCustom: rawBalance?.isCustom,
    });

    if (rawBalance) {
      console.log(`\n📊 Raw balance entries:`);
      rawBalance.balances.forEach((balance, index) => {
        console.log(`  Balance ${index + 1}:`, {
          leaveType: balance.leaveType,
          total: balance.total,
          used: balance.used,
          remaining: balance.remaining,
          carryover: balance.carryover,
        });
      });
    }

    // 5. Check with populated data (what the API returns)
    const populatedBalance = await LeaveBalance.findOne({
      employee: employeeId,
      year: year,
    }).populate("balances.leaveType");

    console.log(`\n🔗 Populated LeaveBalance (API result):`, {
      found: !!populatedBalance,
      employee: populatedBalance?.employee,
      year: populatedBalance?.year,
      balancesCount: populatedBalance?.balances?.length || 0,
    });

    if (populatedBalance) {
      console.log(`\n📊 Populated balance entries (what API returns):`);
      populatedBalance.balances.forEach((balance, index) => {
        console.log(`  Balance ${index + 1}:`, {
          leaveType: {
            id: balance.leaveType?._id,
            title: balance.leaveType?.title,
            totalDays: balance.leaveType?.totalDays,
            removed: balance.leaveType?.removed,
          },
          total: balance.total,
          used: balance.used,
          remaining: balance.remaining,
          carryover: balance.carryover,
          calculatedRemaining: balance.total - balance.used + balance.carryover,
        });
      });

      // 6. MANUAL CALCULATION: Check if used field matches approved leaves
      console.log(
        `\n🧮 VERIFICATION - Comparing used field with approved leaves:`
      );
      populatedBalance.balances.forEach((balance, index) => {
        const leaveTypeTitle = balance.leaveType?.title;
        const approvedDaysForType = totalUsedDays[leaveTypeTitle] || 0;
        const storedUsed = balance.used || 0;

        console.log(`  ${leaveTypeTitle}:`, {
          storedUsed: storedUsed,
          calculatedFromApprovedLeaves: approvedDaysForType,
          match: storedUsed === approvedDaysForType,
          difference: storedUsed - approvedDaysForType,
        });
      });
    }

    // 7. Check all leave types for the company
    const leaveTypes = await LeaveType.find({
      company: user.company,
    });

    console.log(`\n📋 Available leave types for company:`, {
      count: leaveTypes.length,
      types: leaveTypes.map((lt) => ({
        id: lt._id,
        title: lt.title,
        totalDays: lt.totalDays,
        removed: lt.removed,
      })),
    });

    // 8. Try the API simulation
    console.log(`\n🔄 Testing API logic...`);
    if (!populatedBalance) {
      console.log("❌ No leave balance found, trying to create one...");

      // Try to create one using the getOrCreateBalance method
      const createdBalance = await LeaveBalance.getOrCreateBalance(
        employeeId,
        year
      );
      console.log("✅ Created balance:", {
        employee: createdBalance.employee,
        year: createdBalance.year,
        balancesCount: createdBalance.balances?.length || 0,
        balances: createdBalance.balances.map((b) => ({
          leaveType: b.leaveType?.title || b.leaveType,
          total: b.total,
          used: b.used,
          remaining: b.remaining,
          carryover: b.carryover,
        })),
      });
    } else {
      // Calculate remaining for each balance if not already calculated (API logic)
      populatedBalance.balances.forEach((balance) => {
        if (
          typeof balance.remaining === "undefined" ||
          balance.remaining === null
        ) {
          balance.remaining = (balance.total || 0) - (balance.used || 0);
        }
      });

      console.log(`\n✅ API logic result (same as populated):`, {
        employee: populatedBalance.employee,
        year: populatedBalance.year,
        balancesCount: populatedBalance.balances.length,
      });
    }

    // 9. FINAL ANALYSIS
    console.log(`\n🎯 FINAL ANALYSIS:`);
    console.log(`- Total leave requests: ${leaveRequests.length}`);
    console.log(
      `- Approved leave requests for ${year}: ${approvedLeaves.length}`
    );
    console.log(`- Leave balance document exists: ${!!populatedBalance}`);

    if (populatedBalance) {
      const hasCorrectUsedValues = populatedBalance.balances.every(
        (balance) => {
          const leaveTypeTitle = balance.leaveType?.title;
          const expectedUsed = totalUsedDays[leaveTypeTitle] || 0;
          return balance.used === expectedUsed;
        }
      );
      console.log(
        `- Used values match approved leaves: ${hasCorrectUsedValues}`
      );

      if (!hasCorrectUsedValues) {
        console.log(
          `\n⚠️ ISSUE FOUND: The 'used' field in LeaveBalance doesn't match approved leave requests!`
        );
        console.log(`This could be because:`);
        console.log(
          `1. Leave requests were approved but didn't update the LeaveBalance`
        );
        console.log(
          `2. The updateUsedLeave method isn't being called properly`
        );
        console.log(
          `3. There are manual modifications to the LeaveBalance data`
        );
        console.log(`4. The data comes from a different source or calculation`);

        console.log(
          `\n🔧 SUGGESTED FIX: Update the LeaveBalance 'used' field to match approved leaves:`
        );
        populatedBalance.balances.forEach((balance, index) => {
          const leaveTypeTitle = balance.leaveType?.title;
          const expectedUsed = totalUsedDays[leaveTypeTitle] || 0;
          if (balance.used !== expectedUsed) {
            console.log(
              `  - Update ${leaveTypeTitle}: used from ${balance.used} to ${expectedUsed}`
            );
          }
        });
      }
    }
  } catch (error) {
    console.error("❌ Debug error:", error);
  } finally {
    process.exit(0);
  }
}

debugLeaveBalance();
