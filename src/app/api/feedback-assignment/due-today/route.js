import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackAssignments from "@/models/FeedbackAssignments";
import FeedbackResponse from "@/models/FeedbackResponse";
import { ObjectId } from "mongodb";

// GET - Check if user has reports due today based on daysOfWeek
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId") || session.user.id;

    console.log("=== CHECKING DUE TODAY ===");
    console.log("Employee ID:", employeeId);

    if (!employeeId) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 }
      );
    }

    // Get current day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    const today = new Date();
    const currentDayOfWeek = today.getDay();

    console.log("Current day of week:", currentDayOfWeek);
    console.log("Today's date:", today.toDateString());

    // Build query to find active assignments for this employee that include today
    const query = {
      employee: new ObjectId(employeeId),
      status: "active",
      daysOfWeek: currentDayOfWeek, // MongoDB $in operator - checks if currentDayOfWeek is in the array
      isDeleted: { $ne: true },
      // Check if assignment is within the valid date range
      startDate: { $lte: today },
      $or: [
        { endDate: { $exists: false } }, // No end date
        { endDate: null }, // Null end date
        { endDate: { $gte: today } }, // End date is today or in the future
      ],
    };

    console.log("Query:", JSON.stringify(query, null, 2));

    // Find assignments due today
    const assignmentsDueToday = await FeedbackAssignments.find(query)
      .populate("feedbackTemplate", "feedbackName category description status")
      .populate("employee", "firstName lastName employeeId")
      .lean();

    console.log("Assignments found:", assignmentsDueToday.length);

    // Check submission status for each assignment
    const assignmentsWithSubmissionStatus = await Promise.all(
      assignmentsDueToday.map(async (assignment) => {
        const submittedResponse = await FeedbackResponse.findOne({
          assignmentId: assignment._id,
          status: "submitted",
          dayOfWeek: currentDayOfWeek,
          dateOfResponse: today.toISOString().split("T")[0],
          // removed: { $ne: true },
        }).lean();
        console.log(
          "submittedResponse",
          // submittedResponse,
          currentDayOfWeek,
          assignment._id
        );
        return {
          ...assignment,
          isSubmitted: !!submittedResponse,
          submittedAt: submittedResponse?.submittedAt || null,
        };
      })
    );

    // Calculate additional info for each assignment
    const assignmentsWithInfo = assignmentsWithSubmissionStatus.map(
      (assignment) => {
        const dueDateTime = new Date();
        const [hours, minutes] = assignment.dueTime.split(":");
        dueDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

        const now = new Date();
        const isPastDue = now > dueDateTime;
        const timeUntilDue = dueDateTime - now;
        const hoursUntilDue = Math.floor(timeUntilDue / (1000 * 60 * 60));
        const minutesUntilDue = Math.floor(
          (timeUntilDue % (1000 * 60 * 60)) / (1000 * 60)
        );

        return {
          ...assignment,
          dueDateTime: dueDateTime.toISOString(),
          isPastDue,
          timeUntilDue: isPastDue
            ? null
            : `${hoursUntilDue}h ${minutesUntilDue}m`,
          formattedDueTime: assignment.dueTime,
        };
      }
    );

    // Filter out submitted assignments for the response
    const pendingAssignments = assignmentsWithInfo.filter(
      (a) => !a.isSubmitted
    );

    return NextResponse.json({
      success: true,
      hasDueToday: pendingAssignments.length > 0,
      currentDay: currentDayOfWeek,
      currentDate: today.toISOString(),
      assignments: pendingAssignments,
      summary: {
        totalDue: pendingAssignments.length,
        submitted: assignmentsWithInfo.filter((a) => a.isSubmitted).length,
        pending: pendingAssignments.length,
        pastDue: pendingAssignments.filter((a) => a.isPastDue).length,
        upcoming: pendingAssignments.filter((a) => !a.isPastDue).length,
      },
    });
  } catch (error) {
    console.error("Error checking reports due today:", error);
    return NextResponse.json(
      { error: "Failed to check reports due today" },
      { status: 500 }
    );
  }
}
