import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import ReportAssignmentService from "@/services/ReportAssignmentService";

// POST - Bulk operations for assignments
export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { action, data } = await request.json();
    const companyId = session.user.companyId;

    switch (action) {
      case "updateStats":
        // Bulk update statistics for all assignments
        const result = await ReportAssignmentService.bulkUpdateStats(companyId);
        return NextResponse.json({
          success: true,
          data: result,
          message: "Assignment statistics updated successfully",
        });

      case "getOverdue":
        // Get overdue assignments
        const limit = data?.limit || 50;
        const overdueAssignments =
          await ReportAssignmentService.getOverdueAssignments(companyId, limit);
        return NextResponse.json({
          success: true,
          data: overdueAssignments,
        });

      case "getUpcoming":
        // Get upcoming assignments
        const daysAhead = data?.daysAhead || 7;
        const upcomingLimit = data?.limit || 50;
        const upcomingAssignments =
          await ReportAssignmentService.getUpcomingAssignments(
            companyId,
            daysAhead,
            upcomingLimit
          );
        return NextResponse.json({
          success: true,
          data: upcomingAssignments,
        });

      case "createResponse":
        // Create a response linked to an assignment
        const { assignmentId, responseData } = data;
        if (!assignmentId || !responseData) {
          return NextResponse.json(
            { error: "Assignment ID and response data are required" },
            { status: 400 }
          );
        }

        const response = await ReportAssignmentService.createAssignmentResponse(
          assignmentId,
          responseData
        );
        return NextResponse.json({
          success: true,
          data: response,
          message: "Response created and linked to assignment successfully",
        });

      default:
        return NextResponse.json(
          { error: "Invalid action specified" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Error in bulk assignment operations:", error);
    return NextResponse.json(
      { error: error.message || "Failed to perform bulk operation" },
      { status: 500 }
    );
  }
}
