import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import ReportResponse from "@/models/ReportResponse";
import ReportAssignment from "@/models/ReportAssignment";
import { getServerSession } from "@/lib/auth";
import notificationService from "@/services/notificationService";

// PUT/PATCH - Add comment
export async function PUT(request, { params }) {
  try {
    await dbConnect();
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const { comment } = await request.json();

    if (!comment?.trim()) {
      return NextResponse.json(
        { success: false, error: "Comment is required" },
        { status: 400 }
      );
    }

    const reportResponse = await ReportResponse.findById(id);
    if (!reportResponse) {
      return NextResponse.json(
        { success: false, error: "Report not found" },
        { status: 404 }
      );
    }

    const assignment = await ReportAssignment.findById(
      reportResponse.assignmentId
    );
    if (!assignment) {
      return NextResponse.json(
        { success: false, error: "Assignment not found" },
        { status: 404 }
      );
    }

    const isAuthorized = reportResponse.reportingTo.some(
      (rt) =>
        rt.userId?.toString() === session.user.id ||
        rt.userId === session.user.id
    );

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Not authorized" },
        { status: 403 }
      );
    }

    // Add the new comment to the comments array
    if (!reportResponse.comments) {
      reportResponse.comments = [];
    }

    const newComment = {
      userId: session.user.id,
      userName: `${session.user.name || session.user.firstName || ""} ${
        session.user.lastName || ""
      }`.trim(),
      userEmail: session.user.email,
      comment: comment.trim(),
      timestamp: new Date(),
    };

    reportResponse.comments.push(newComment);
    await reportResponse.save();
    try {
      await notificationService.saveByMethod({
        sender: session.user.id,
        receivers: [reportResponse.respondentId],
        title: "New Comment on Your Report",
        message: `${newComment.userName} commented on your report`,
        type: "info",
        category: "comments",
        link: `/report/submission/view/${reportResponse._id}`,
        companyId: reportResponse.companyId,
      });
    } catch (e) {
      console.error("Notification failed:", e);
    }

    return NextResponse.json({
      success: true,
      message: "Comment added",
      comment: newComment,
      totalComments: reportResponse.comments.length,
    });
  } catch (error) {
    console.error("Error adding comment:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Add comment (same as PUT)
export async function PATCH(request, { params }) {
  return PUT(request, { params });
}

// GET - Fetch comments
export async function GET(request, { params }) {
  try {
    await dbConnect();
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const reportResponse = await ReportResponse.findById(id).select("comments");

    if (!reportResponse) {
      return NextResponse.json(
        { success: false, error: "Report not found" },
        { status: 404 }
      );
    }

    const comments = reportResponse.comments || [];

    return NextResponse.json({
      success: true,
      comments,
      totalComments: comments.length,
    });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
