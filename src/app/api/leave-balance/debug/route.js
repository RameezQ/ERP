import { dbConnect } from "@/lib/dbConnect";
import LeaveBalance from "@/models/LeaveBalance";
import LeaveType from "@/models/LeaveType";
import User from "@/models/User";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) {
      return NextResponse.json(
        {
          success: false,
          message: "employeeId is required",
        },
        { status: 400 }
      );
    }

    // Get employee details
    const employee = await User.findById(employeeId).select(
      "firstName lastName company department designation"
    );
    if (!employee) {
      return NextResponse.json(
        {
          success: false,
          message: "Employee not found",
        },
        { status: 404 }
      );
    }

    // Get leave types for the company
    const leaveTypes = await LeaveType.find({
      company: employee.company,
      removed: false,
    });

    // Get current leave balance
    const currentYear = new Date().getFullYear();
    const leaveBalance = await LeaveBalance.findOne({
      employee: employeeId,
      year: currentYear,
    }).populate("balances.leaveType");

    return NextResponse.json({
      success: true,
      data: {
        employee: {
          id: employee._id,
          name: `${employee.firstName} ${employee.lastName}`,
          company: employee.company,
          department: employee.department,
          designation: employee.designation,
        },
        leaveTypes: leaveTypes.map((lt) => ({
          id: lt._id,
          title: lt.title,
          totalDays: lt.totalDays,
          removed: lt.removed,
        })),
        leaveBalance: leaveBalance
          ? {
              id: leaveBalance._id,
              year: leaveBalance.year,
              balanceCount: leaveBalance.balances?.length || 0,
              balances:
                leaveBalance.balances?.map((b) => ({
                  leaveTypeId: b.leaveType?._id || b.leaveType,
                  leaveTypeTitle: b.leaveType?.title || "Unknown",
                  total: b.total,
                  used: b.used,
                  remaining: b.remaining,
                  carryover: b.carryover,
                })) || [],
            }
          : null,
        summary: {
          leaveTypesCount: leaveTypes.length,
          hasBalance: !!leaveBalance,
          balanceExists: !!leaveBalance,
          year: currentYear,
        },
      },
    });
  } catch (error) {
    console.error("❌ Debug API error:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
