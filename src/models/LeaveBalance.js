import mongoose from "mongoose";

const LeaveBalanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    year: {
      type: Number,
      required: true,
      default: () => new Date().getFullYear(),
    },
    // Dynamic balances based on LeaveType schema
    balances: [
      {
        leaveType: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "LeaveType",
          required: true,
        },
        total: { type: Number, default: 0 },
        used: { type: Number, default: 0 },
        remaining: { type: Number, default: 0 },
        // Carryover from previous year
        carryover: { type: Number, default: 0 },
      },
    ],
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    designation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Designation",
    },
    // Track when balance was last updated
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
    // Track if this is a custom allocation
    isCustom: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    // Ensure one record per employee per year
    indexes: [
      { employee: 1, year: 1 },
      { employee: 1, year: 1, unique: true },
    ],
  }
);

// Method to calculate remaining balances
LeaveBalanceSchema.methods.calculateRemaining = function () {
  this.balances.forEach((balance) => {
    balance.remaining = balance.total - balance.used + balance.carryover;
  });
  this.lastUpdated = new Date();
  return this.save();
};

// Method to update used leave for a specific leave type
LeaveBalanceSchema.methods.updateUsedLeave = function (leaveTypeId, days) {
  const balance = this.balances.find(
    (b) => b.leaveType.toString() === leaveTypeId.toString()
  );
  if (balance) {
    balance.used += days;
    balance.remaining = balance.total - balance.used + balance.carryover;
    this.lastUpdated = new Date();
  }
  return this.save();
};

// Static method to get or create leave balance for employee
LeaveBalanceSchema.statics.getOrCreateBalance = async function (
  employeeId,
  year = null
) {
  const currentYear = year || new Date().getFullYear();

  console.log("🔍 getOrCreateBalance called:", { employeeId, currentYear });

  let balance = await this.findOne({
    employee: employeeId,
    year: currentYear,
  }).populate("balances.leaveType");

  console.log("📊 Found existing balance:", {
    exists: !!balance,
    balanceId: balance?._id,
    balanceCount: balance?.balances?.length || 0,
    existingBalances:
      balance?.balances?.map((b) => ({
        leaveType: b.leaveType?._id,
        title: b.leaveType?.title,
        used: b.used,
        total: b.total,
        remaining: b.remaining,
      })) || [],
  });

  if (!balance) {
    console.log("🆕 Creating new balance record...");
    // Get employee details to find their company
    const User = mongoose.model("User");
    const LeaveType = mongoose.model("LeaveType");

    const employee = await User.findById(employeeId).select(
      "company department designation"
    );
    if (!employee) throw new Error("Employee not found");

    // Get all active leave types for the company
    const leaveTypes = await LeaveType.find({
      company: employee.company,
      removed: false,
    });

    console.log("📋 Found leave types for new balance:", {
      companyId: employee.company,
      leaveTypeCount: leaveTypes.length,
      types: leaveTypes.map((lt) => ({
        id: lt._id,
        title: lt.title,
        totalDays: lt.totalDays,
      })),
    });

    // Create balance entries for each leave type
    const balanceEntries = leaveTypes.map((leaveType) => ({
      leaveType: leaveType._id,
      total: leaveType.totalDays || 0,
      used: 0,
      remaining: leaveType.totalDays || 0,
      carryover: 0,
    }));

    // Create new balance record
    balance = new this({
      employee: employeeId,
      year: currentYear,
      company: employee.company,
      department: employee.department,
      designation: employee.designation,
      balances: balanceEntries,
    });

    await balance.save();
    console.log("✅ Created new balance record:", balance._id);

    // Populate after saving
    balance = await this.findById(balance._id).populate("balances.leaveType");
  } else {
    console.log("📊 Found existing balance record:", {
      balanceId: balance._id,
      existingCount: balance.balances?.length || 0,
      existingTypes:
        balance.balances?.map((b) => ({
          leaveType: b.leaveType?._id,
          title: b.leaveType?.title,
          used: b.used,
          total: b.total,
        })) || [],
    });

    // Get employee details to find their company (needed for checking missing leave types)
    const User = mongoose.model("User");
    const LeaveType = mongoose.model("LeaveType");

    const employee = await User.findById(employeeId).select(
      "company department designation"
    );
    if (!employee) throw new Error("Employee not found");

    // Get all active leave types for the company
    const leaveTypes = await LeaveType.find({
      company: employee.company,
      removed: false,
      // Future: Add effective date check when field is available
      // effectiveFrom: { $lte: new Date() },
      // $or: [
      //   { effectiveTo: { $exists: false } },
      //   { effectiveTo: { $gte: new Date() } }
      // ]
    });

    console.log("📋 Current company leave types:", {
      companyId: employee.company,
      leaveTypeCount: leaveTypes.length,
      types: leaveTypes.map((lt) => ({
        id: lt._id,
        title: lt.title,
        totalDays: lt.totalDays,
        removed: lt.removed,
        // Future: show effective dates when available
        // effectiveFrom: lt.effectiveFrom,
        // effectiveTo: lt.effectiveTo
      })),
    });

    console.log("🔍 Debugging leave type comparison:", {
      existingBalanceLeaveTypes: balance.balances
        .filter((b) => b.leaveType && b.leaveType._id)
        .map((b) => b.leaveType._id.toString()),
      companyLeaveTypes: leaveTypes.map((lt) => lt._id.toString()),
    });

    // Check if we need to add any missing leave types
    const existingLeaveTypeIds = new Set(
      balance.balances
        .filter((b) => b.leaveType && b.leaveType._id)
        .map((b) => b.leaveType._id.toString())
    );

    console.log(
      "🎯 Existing leave type IDs set:",
      Array.from(existingLeaveTypeIds)
    );

    const missingLeaveTypes = leaveTypes.filter(
      (lt) => !existingLeaveTypeIds.has(lt._id.toString())
    );

    console.log("🔍 Missing leave types filter result:", {
      totalCompanyLeaveTypes: leaveTypes.length,
      existingInBalance: existingLeaveTypeIds.size,
      missing: missingLeaveTypes.map((lt) => ({
        id: lt._id.toString(),
        title: lt.title,
        isInExisting: existingLeaveTypeIds.has(lt._id.toString()),
      })),
    });

    // Also check if any existing leave types are no longer active
    const activeLeaveTypeIds = new Set(
      leaveTypes.map((lt) => lt._id.toString())
    );
    const inactiveBalances = balance.balances.filter(
      (b) =>
        b.leaveType &&
        b.leaveType._id &&
        !activeLeaveTypeIds.has(b.leaveType._id.toString())
    );

    if (inactiveBalances.length > 0) {
      console.log("⚠️  Found leave types that are no longer active:", {
        inactiveCount: inactiveBalances.length,
        inactive: inactiveBalances.map((b) => ({
          id: b.leaveType._id,
          title: b.leaveType.title,
          used: b.used,
        })),
      });
      // Note: We keep inactive balances to preserve historical data
      // They just won't be shown in new requests
    }

    if (missingLeaveTypes.length > 0) {
      console.log("🔄 Adding missing leave types:", {
        missingCount: missingLeaveTypes.length,
        missing: missingLeaveTypes.map((lt) => ({
          id: lt._id,
          title: lt.title,
          totalDays: lt.totalDays,
          // Future: show when it became effective
          addedReason: "Newly added leave type",
        })),
      });

      // Double-check for duplicates before adding (in case of concurrent calls)
      const currentLeaveTypeIds = new Set(
        balance.balances.map((b) => b.leaveType._id.toString())
      );

      const stillMissingLeaveTypes = missingLeaveTypes.filter(
        (lt) => !currentLeaveTypeIds.has(lt._id.toString())
      );

      if (stillMissingLeaveTypes.length > 0) {
        // Add missing leave types to existing balance
        const newBalanceEntries = stillMissingLeaveTypes.map((leaveType) => ({
          leaveType: leaveType._id,
          total: leaveType.totalDays || 0,
          used: 0,
          remaining: leaveType.totalDays || 0,
          carryover: 0,
        }));

        balance.balances.push(...newBalanceEntries);
        balance.lastUpdated = new Date();

        await balance.save();
        console.log("✅ Added missing leave types to existing balance");
      } else {
        console.log(
          "✅ All leave types were already added by another concurrent call"
        );
      }

      // Re-populate to get the updated leave type details
      balance = await this.findById(balance._id).populate("balances.leaveType");
    } else {
      console.log("✅ All leave types already present in balance");
    }

    // Clean up any potential duplicates that might exist
    const seenLeaveTypes = new Set();
    const uniqueBalances = [];
    let hasDuplicates = false;

    for (const balanceEntry of balance.balances) {
      // Skip entries with null/undefined leaveType
      if (!balanceEntry.leaveType || !balanceEntry.leaveType._id) {
        console.log("🧹 Found balance entry with null leaveType, removing:", {
          balanceEntry: balanceEntry,
        });
        hasDuplicates = true;
        continue;
      }

      const leaveTypeId = balanceEntry.leaveType._id.toString();
      if (!seenLeaveTypes.has(leaveTypeId)) {
        seenLeaveTypes.add(leaveTypeId);
        uniqueBalances.push(balanceEntry);
      } else {
        hasDuplicates = true;
        console.log("🧹 Found duplicate leave type, removing:", {
          leaveTypeId,
          title: balanceEntry.leaveType.title,
        });
      }
    }

    if (hasDuplicates) {
      balance.balances = uniqueBalances;
      balance.lastUpdated = new Date();
      await balance.save();
      console.log("✅ Cleaned up duplicate leave types from balance");

      // Re-populate after cleanup
      balance = await this.findById(balance._id).populate("balances.leaveType");
    }
  }

  console.log("📊 Final balance state:", {
    balanceId: balance._id,
    finalCount: balance.balances?.length || 0,
    finalBalances:
      balance.balances?.map((b) => ({
        leaveType: b.leaveType?._id,
        title: b.leaveType?.title,
        used: b.used,
        total: b.total,
        remaining: b.remaining,
      })) || [],
  });

  return balance;
};

export default mongoose.models.LeaveBalance ||
  mongoose.model("LeaveBalance", LeaveBalanceSchema);
