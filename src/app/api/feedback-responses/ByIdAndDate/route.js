import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackResponse from "@/models/FeedbackResponse";
import { ObjectId } from "mongodb";
import moment from "moment";
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get("assignmentId");
    const templateId = searchParams.get("templateId");
    const employeeId = searchParams.get("employeeId");
    const date = searchParams.get("date");

    console.log("=== CHECKING DUE TODAY ===");
    console.log("Assignment ID:", assignmentId);

    if (!assignmentId) {
      return NextResponse.json(
        { error: "Assignment ID is required" },
        { status: 400 }
      );
    }

    // Get current day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)

    const currentDayOfWeek = new Date(date).getDay();
    const query = {
      respondentId: new ObjectId(employeeId),
      templateId: new ObjectId(templateId),
      assignmentId: new ObjectId(assignmentId),
      dayOfWeek: currentDayOfWeek, // MongoDB $in operator - checks if currentDayOfWeek is in the array
      //   isDeleted: { $ne: true },
      dateOfResponse: moment(date).format("YYYY-MM-DD"),
    };
    console.log("Query:", query);
    // Find assignments due today
    const assignmentsDueToday = await FeedbackResponse.findOne(query)
      .populate("templateId", "reportName category description status")
      .populate("respondentId", "firstName lastName employeeId");
    //   .populate("assignmentId", "title description dueDate");
    //   .lean();

    // console.log("Assignments found:", assignmentsDueToday);
    console.log(assignmentsDueToday);
    return NextResponse.json({
      success: true,
      data: assignmentsDueToday,
    });
  } catch (error) {
    console.error("Error getting assignments due today:", error);
    return NextResponse.json(
      { error: "Failed to get assignments due today" },
      { status: 500 }
    );
  }
}
