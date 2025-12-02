import Request from "@/models/Request";
import { requestStatus } from "@/utils/Enums";
import { dbConnect } from "@/lib/dbConnect";
import { NextResponse } from "next/server";
import User from "@/models/User";
import LeaveBalance from "@/models/LeaveBalance";
import LeaveType from "@/models/LeaveType";
import mongoose from "mongoose";

// Helper function to update leave balance when leave is approved
async function updateLeaveBalance(request) {
  const { details = {}, employee } = request;

  // Calculate leave days
  const startDate = new Date(details.startDate || request.startDate);
  const endDate = new Date(details.endDate || request.endDate);

  if (!startDate || !endDate || isNaN(startDate) || isNaN(endDate)) {
    throw new Error("Invalid leave dates");
  }

  // Calculate total days
  let leaveDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  // Adjust for last day type
  const lastDayType = details.lastDayType || "full";
  if (lastDayType === "half") {
    leaveDays -= 0.5;
  } else if (lastDayType === "non-working") {
    leaveDays -= 1;
  }

  console.log(
    `📊 Calculated leave days: ${leaveDays} for request ${request._id}`
  );

  // Get leave type ID
  let leaveTypeId = details.type || request.type;

  // If leaveTypeId is not a valid ObjectId, try to find the leave type by title
  if (!mongoose.Types.ObjectId.isValid(leaveTypeId)) {
    const userDoc = await User.findById(employee).select("company");
    const leaveType = await LeaveType.findOne({
      company: userDoc?.company,
      title: { $regex: new RegExp(leaveTypeId, "i") },
      removed: false,
    });

    if (leaveType) {
      leaveTypeId = leaveType._id;
    } else {
      throw new Error(`Leave type not found: ${leaveTypeId}`);
    }
  }

  console.log(`🎯 Using leave type ID: ${leaveTypeId}`);

  // First, let's verify the leave type exists
  const leaveTypeDoc = await LeaveType.findById(leaveTypeId);
  if (!leaveTypeDoc) {
    throw new Error(`Leave type document not found for ID: ${leaveTypeId}`);
  }
  console.log(`✅ Leave type found:`, {
    id: leaveTypeDoc._id,
    title: leaveTypeDoc.title,
    totalDays: leaveTypeDoc.totalDays,
    company: leaveTypeDoc.company,
  });

  // Get or create leave balance for the current year
  const currentYear = startDate.getFullYear();
  console.log(
    `📅 Getting balance for year: ${currentYear}, employee: ${employee}`
  );

  const leaveBalance = await LeaveBalance.getOrCreateBalance(
    employee,
    currentYear
  );

  // Update the specific leave type balance
  let existingBalanceEntry = leaveBalance.balances.find(
    (b) => b.leaveType.toString() === leaveTypeId.toString()
  );

  if (!existingBalanceEntry) {
    console.log(
      `⚠️  No balance entry found for leave type ${leaveTypeId}, creating one...`
    );

    // Double-check if the leave type was added by another concurrent call
    await leaveBalance.populate("balances.leaveType");
    const doubleCheckEntry = leaveBalance.balances.find(
      (b) => b.leaveType.toString() === leaveTypeId.toString()
    );

    if (!doubleCheckEntry) {
      // Add a new balance entry for this leave type
      leaveBalance.balances.push({
        leaveType: leaveTypeId,
        total: leaveTypeDoc.totalDays || 0,
        used: leaveDays, // Set the used days directly
        remaining: (leaveTypeDoc.totalDays || 0) - leaveDays,
        carryover: 0,
      });

      await leaveBalance.save();
      console.log(
        `✅ Created new balance entry for leave type ${leaveTypeDoc.title}`
      );
    } else {
      console.log(
        `ℹ️  Leave type was added by concurrent call, using existing entry`
      );
      // Use the existing entry that was added concurrently
      existingBalanceEntry = doubleCheckEntry;
    }
  } else {
    // Use existing update method

    await leaveBalance.updateUsedLeave(leaveTypeId, leaveDays);

    // Refresh the balance to see the updated values
    await leaveBalance.populate("balances.leaveType");
    const updatedBalanceEntry = leaveBalance.balances.find(
      (b) => b.leaveType._id.toString() === leaveTypeId.toString()
    );

    console.log(`✅ After update - Updated balance:`, {
      leaveType: updatedBalanceEntry.leaveType.title,
      total: updatedBalanceEntry.total,
      used: updatedBalanceEntry.used,
      remaining: updatedBalanceEntry.remaining,
    });

    console.log(
      `✅ Updated existing balance entry for leave type ${leaveTypeDoc.title}`
    );
  }

  console.log(
    `✅ Updated leave balance for employee ${employee}: -${leaveDays} days`
  );

  return leaveBalance;
}

// Helper function to restore leave balance when leave is cancelled
async function restoreLeaveBalance(request) {
  const { details = {}, employee } = request;

  // Calculate leave days (same logic as updateLeaveBalance)
  const startDate = new Date(details.startDate || request.startDate);
  const endDate = new Date(details.endDate || request.endDate);

  if (!startDate || !endDate || isNaN(startDate) || isNaN(endDate)) {
    console.warn("Invalid leave dates, cannot restore balance");
    return;
  }

  // Calculate total days
  let leaveDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  // Adjust for last day type
  const lastDayType = details.lastDayType || "full";
  if (lastDayType === "half") {
    leaveDays -= 0.5;
  } else if (lastDayType === "non-working") {
    leaveDays -= 1;
  }

  console.log(
    `📊 Restoring leave days: ${leaveDays} for request ${request._id}`
  );

  // Get leave type ID
  let leaveTypeId = details.type || request.type;

  // If leaveTypeId is not a valid ObjectId, try to find the leave type by title
  if (!mongoose.Types.ObjectId.isValid(leaveTypeId)) {
    const userDoc = await User.findById(employee).select("company");
    const leaveType = await LeaveType.findOne({
      company: userDoc?.company,
      title: { $regex: new RegExp(leaveTypeId, "i") },
      removed: false,
    });

    if (leaveType) {
      leaveTypeId = leaveType._id;
    } else {
      console.warn(`Leave type not found for restoration: ${leaveTypeId}`);
      return;
    }
  }

  console.log(`🎯 Restoring leave type ID: ${leaveTypeId}`);

  // Get leave balance for the year when leave was taken
  const currentYear = startDate.getFullYear();
  const leaveBalance = await LeaveBalance.getOrCreateBalance(
    employee,
    currentYear
  );

  // Restore the specific leave type balance (subtract from used days)
  await leaveBalance.updateUsedLeave(leaveTypeId, -leaveDays);

  console.log(
    `✅ Restored leave balance for employee ${employee}: +${leaveDays} days`
  );

  return leaveBalance;
}

export async function PUT(req, context) {
  await dbConnect();

  try {
    const { id } = await context.params;
    const { status, reviewedBy, reason } = await req.json();

    // --- Find the main Request ---
    const request = await Request.findById(id);
    if (!request) {
      return NextResponse.json(
        { success: false, message: "Request not found" },
        { status: 404 }
      );
    }

    // --- Simplified approval flow ---
    if (!reviewedBy) {
      return NextResponse.json(
        { success: false, message: "reviewedBy is required" },
        { status: 400 }
      );
    }

    const approvals = Array.isArray(request.approvals) ? request.approvals : [];

    // Find the approval entry for this user
    const approvalIndex = approvals.findIndex(
      (approval) => String(approval.userId) === String(reviewedBy)
    );

    if (approvalIndex === -1) {
      return NextResponse.json(
        {
          success: false,
          message: "User not authorized to approve this request",
        },
        { status: 403 }
      );
    }

    // Check if this approval is still pending
    if (approvals[approvalIndex].status !== "PENDING") {
      return NextResponse.json(
        { success: false, message: "This approval has already been processed" },
        { status: 400 }
      );
    }

    // ENFORCE SEQUENTIAL APPROVAL: Only allow approval if all previous approvers have approved
    for (let i = 0; i < approvalIndex; i++) {
      if (approvals[i].status === "PENDING") {
        return NextResponse.json(
          {
            success: false,
            message: `You must wait for the previous approver to approve this request first. Pending approval from: ${
              approvals[i].userDetails?.firstName || "Previous approver"
            }`,
          },
          { status: 403 }
        );
      }
      if (approvals[i].status === "REJECTED") {
        return NextResponse.json(
          {
            success: false,
            message: "This request has been rejected by a previous approver",
          },
          { status: 400 }
        );
      }
    }

    // Additional check: If this is a rejection, make sure no subsequent approvals exist or reset them
    if (status === "REJECTED") {
      // Reset all subsequent approvals to PENDING since the request is rejected
      for (let i = approvalIndex + 1; i < approvals.length; i++) {
        if (approvals[i].status !== "PENDING") {
          approvals[i].status = "PENDING";
          approvals[i].actedAt = null;
          approvals[i].note = "";
        }
      }
    }

    // Update the approval entry
    approvals[approvalIndex].status = status;
    approvals[approvalIndex].actedAt = new Date();
    if (reason) {
      approvals[approvalIndex].note = reason;
    }
    request.approvals = approvals;

    // Determine overall request status
    const hasRejected = approvals.some(
      (approval) => approval.status === "REJECTED"
    );
    const allApproved = approvals.every(
      (approval) =>
        approval.status === "APPROVED" && approval.needApproval !== false
    );

    if (hasRejected) {
      request.status = "REJECTED";
      request.reviewedBy = reviewedBy;
      request.reviewedAt = new Date();
      request.isReviewed = true;
    } else if (allApproved) {
      request.status = "APPROVED";
      request.reviewedBy = reviewedBy;
      request.reviewedAt = new Date();
      request.isReviewed = true;

      // If leave request is approved, update leave balance and set user as on leave
      if (request.category === "leave") {
        try {
          console.log(
            "🔄 Processing leave request approval for employee:",
            request.employee
          );

          // Set user as on leave
          await User.findByIdAndUpdate(request.employee, { isOnLeave: true });
          console.log("✅ User set to on leave status");

          // Update leave balance
          const updatedBalance = await updateLeaveBalance(request);
          console.log("✅ Leave balance updated successfully:", updatedBalance);
        } catch (leaveError) {
          console.error("❌ Error updating leave balance:", leaveError);
          // Continue with approval even if balance update fails
          // You might want to log this for admin review
        }
      }
    } else {
      // Still pending - some approvals remain
      request.status = "PENDING";
    }

    await request.save();

    return NextResponse.json({
      success: true,
      message: "Request updated successfully",
      request,
    });
  } catch (err) {
    console.error("❌ Update request error:", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req, context) {
  await dbConnect();

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));

    // Find request and validate
    const request = await Request.findById(id);
    if (!request) {
      return NextResponse.json(
        { success: false, message: "Request not found" },
        { status: 404 }
      );
    }

    // Only allow cancel action for leave requests
    if (body?.action === "cancelLeave") {
      if (request.category !== "leave") {
        return NextResponse.json(
          { success: false, message: "Only leave requests can be cancelled" },
          { status: 400 }
        );
      }

      try {
        // Set user's on-leave status to false
        await User.findByIdAndUpdate(request.employee, { isOnLeave: false });

        // If request was approved, restore the leave balance
        if (request.status === "APPROVED") {
          await restoreLeaveBalance(request);
        }

        return NextResponse.json({
          success: true,
          message: "Leave cancelled and leave balance restored",
        });
      } catch (error) {
        console.error("❌ Error cancelling leave:", error);
        return NextResponse.json(
          {
            success: false,
            message: "Failed to cancel leave: " + error.message,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { success: false, message: "Invalid action" },
      { status: 400 }
    );
  } catch (err) {
    console.error("❌ Cancel leave error:", err);
    return NextResponse.json(
      { success: false, message: err.message },
      { status: 500 }
    );
  }
}
