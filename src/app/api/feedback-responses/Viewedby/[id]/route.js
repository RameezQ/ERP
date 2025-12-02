import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import ReportResponse from "@/models/FeedbackResponse";
import { getServerSession } from "@/lib/auth";
import notificationService from "@/services/notificationService";

// PUT/PATCH - Mark report as reviewed by current user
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

    const reportResponse = await ReportResponse.findById(id);
    if (!reportResponse) {
      return NextResponse.json(
        { success: false, error: "Report not found" },
        { status: 404 }
      );
    }

    // Check if user is in reportingTo array
    const reportingToIndex = reportResponse.reportingTo.findIndex(
      (rt) =>
        rt.userId?.toString() === session.user.id ||
        rt.userId === session.user.id
    );

    if (reportingToIndex === -1) {
      return NextResponse.json(
        { success: false, error: "Not authorized to review this report" },
        { status: 403 }
      );
    }

    // Update the status to "reviewed" for this user
    reportResponse.reportingTo[reportingToIndex].status = "reviewed";
    reportResponse.reportingTo[reportingToIndex].date = new Date();

    // If this is the first review, update the overall report status
    if (reportResponse.status === "submitted") {
      reportResponse.status = "reviewed";
      reportResponse.reviewedAt = new Date();
      reportResponse.reviewedBy = session.user.id;
    }

    await reportResponse.save();

    // Send notification to the respondent
    try {
      await notificationService.saveByMethod({
        sender: session.user.id,
        receivers: [reportResponse.respondentId],
        title: "Your Report Has Been Reviewed",
        message: `${session.user.firstName || ""} ${
          session.user.lastName || ""
        } has reviewed your report`,
        type: "info",
        link: `/report/submission/view/${reportResponse._id}`,
        category: "reports",
        companyId: reportResponse.companyId,
      });
    } catch (e) {
      console.error("Notification failed:", e);
    }

    return NextResponse.json({
      success: true,
      message: "Report marked as reviewed",
      reportingTo: reportResponse.reportingTo,
      reviewedBy: {
        userId: session.user.id,
        name: `${session.user.firstName || ""} ${
          session.user.lastName || ""
        }`.trim(),
        reviewedAt: new Date(),
      },
    });
  } catch (error) {
    console.error("Error marking as reviewed:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Same as PUT
export async function PATCH(request, { params }) {
  return PUT(request, { params });
}

// GET - Get review status for current user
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
    const reportResponse = await ReportResponse.findById(id).select(
      "reportingTo status reviewedBy reviewedAt"
    );

    if (!reportResponse) {
      return NextResponse.json(
        { success: false, error: "Report not found" },
        { status: 404 }
      );
    }

    // Find current user's review status
    const userReview = reportResponse.reportingTo.find(
      (rt) =>
        rt.userId?.toString() === session.user.id ||
        rt.userId === session.user.id
    );

    return NextResponse.json({
      success: true,
      userReviewStatus: userReview?.status || "pending",
      userReviewDate: userReview?.date,
      reportStatus: reportResponse.status,
      reviewedBy: reportResponse.reviewedBy,
      reviewedAt: reportResponse.reviewedAt,
      allReviewers: reportResponse.reportingTo,
    });
  } catch (error) {
    console.error("Error fetching review status:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
