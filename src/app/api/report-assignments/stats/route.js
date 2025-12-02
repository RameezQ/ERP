import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import ReportAssignment from "@/models/ReportAssignment";

// GET - Fetch assignment statistics
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const reportTemplateId = searchParams.get("reportTemplateId");
    const companyId = searchParams.get("companyId") || session.user.companyId;

    // Build base query
    const baseQuery = {
      company: companyId,
      isDeleted: { $ne: true },
    };

    if (employeeId) {
      baseQuery.employee = employeeId;
    }

    if (reportTemplateId) {
      baseQuery.reportTemplate = reportTemplateId;
    }

    // Get overall statistics
    const totalAssignments = await ReportAssignment.countDocuments(baseQuery);

    const activeAssignments = await ReportAssignment.countDocuments({
      ...baseQuery,
      status: "active",
    });

    const pausedAssignments = await ReportAssignment.countDocuments({
      ...baseQuery,
      status: "paused",
    });

    const completedAssignments = await ReportAssignment.countDocuments({
      ...baseQuery,
      status: "completed",
    });

    // Get assignments by priority
    const priorityStats = await ReportAssignment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get assignments by frequency
    const frequencyStats = await ReportAssignment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$submissionFrequency",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get completion statistics
    const completionStats = await ReportAssignment.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: null,
          totalExpected: { $sum: "$stats.totalExpectedSubmissions" },
          totalCompleted: { $sum: "$stats.completedSubmissions" },
          totalLate: { $sum: "$stats.lateSubmissions" },
          totalMissed: { $sum: "$stats.missedSubmissions" },
        },
      },
    ]);

    // Get upcoming due assignments (next 7 days)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    const upcomingAssignments = await ReportAssignment.find({
      ...baseQuery,
      status: "active",
      "stats.nextDueDate": { $lte: nextWeek },
    })
      .populate("employee", "firstName lastName employeeId")
      .populate("reportTemplate", "reportName")
      .sort({ "stats.nextDueDate": 1 })
      .limit(10)
      .lean();

    // Get overdue assignments
    const now = new Date();
    const overdueAssignments = await ReportAssignment.find({
      ...baseQuery,
      status: "active",
      "stats.nextDueDate": { $lt: now },
    })
      .populate("employee", "firstName lastName employeeId")
      .populate("reportTemplate", "reportName")
      .sort({ "stats.nextDueDate": 1 })
      .limit(10)
      .lean();

    // Calculate overall completion rate
    const overallCompletion = completionStats[0] || {
      totalExpected: 0,
      totalCompleted: 0,
      totalLate: 0,
      totalMissed: 0,
    };

    const completionRate =
      overallCompletion.totalExpected > 0
        ? (overallCompletion.totalCompleted / overallCompletion.totalExpected) *
          100
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        overview: {
          totalAssignments,
          activeAssignments,
          pausedAssignments,
          completedAssignments,
          completionRate: Math.round(completionRate * 100) / 100,
        },
        submissions: {
          totalExpected: overallCompletion.totalExpected,
          totalCompleted: overallCompletion.totalCompleted,
          totalLate: overallCompletion.totalLate,
          totalMissed: overallCompletion.totalMissed,
        },
        priorityDistribution: priorityStats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        frequencyDistribution: frequencyStats.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        upcoming: upcomingAssignments,
        overdue: overdueAssignments,
      },
    });
  } catch (error) {
    console.error("Error fetching assignment statistics:", error);
    return NextResponse.json(
      { error: "Failed to fetch assignment statistics" },
      { status: 500 }
    );
  }
}
