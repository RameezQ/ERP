import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import LeaveType from "@/models/LeaveType";
import Leave from "@/models/Leave";
import { getServerSession } from "@/lib/auth";

export async function GET(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 10;
    const companyId = searchParams.get("company");

    const query = {};
    // if (companyId) query.company = companyId;

    const skip = (page - 1) * pageSize;

    const [leaveTypes, total] = await Promise.all([
      LeaveType.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      LeaveType.countDocuments(query),
    ]);

    const results = await Promise.all(
      leaveTypes.map(async (type) => {
        const currentYear = new Date().getFullYear();
        const leaveQuery = {
          type: type._id,
          employee: userId,
          removed: false,
          year: currentYear,
        };

        // if (companyId) leaveQuery.company = companyId;

        const approvedLeaves = await Leave.find({
          ...leaveQuery,
          status: "APPROVED",
        }).lean();

        const approvedDays = approvedLeaves.reduce((sum, leave) => {
          let leaveDays = leave.leaveDays || 0;

          // Fix for existing records with leaveDays = 0
          if (leaveDays === 0 && leave.startDate && leave.endDate) {
            let diffDays =
              (leave.endDate - leave.startDate) / (1000 * 60 * 60 * 24) + 1;
            if (leave.lastDayType === "half") {
              diffDays = diffDays - 0.5;
            }
            leaveDays = diffDays > 0 ? diffDays : 0;
          }

          return sum + leaveDays;
        }, 0);

        // Carry forward logic - skip for 2025 (first year)
        let carryForwardDays = 0;
        if (type.carryForward && currentYear > 2025) {
          const previousYear = currentYear - 1;
          const previousYearLeaves = await Leave.find({
            type: type._id,
            employee: userId,
            removed: false,
            year: previousYear,
            status: "APPROVED",
          }).lean();

          const previousYearUsed = previousYearLeaves.reduce(
            (sum, leave) => sum + (leave.leaveDays || 0),
            0
          );

          const previousYearRemaining = Math.max(
            (type.totalDays || 0) - previousYearUsed,
            0
          );

          carryForwardDays = Math.min(
            previousYearRemaining,
            type.maxCarryForwardDays || 0
          );
        }

        const totalAvailableDays = (type.totalDays || 0) + carryForwardDays;
        const remainingDays = Math.max(totalAvailableDays - approvedDays, 0);

        console.log(
          `LeaveType: ${type.title}, Total: ${type.totalDays}, CarryForward: ${carryForwardDays}, Approved: ${approvedDays}, Remaining: ${remainingDays}, TotalAvailable: ${totalAvailableDays}`
        );

        return {
          ...type,
          approvedDays,
          remainingDays,
          carryForwardDays,
          totalAvailableDays,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: results,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("Error fetching leave types:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
