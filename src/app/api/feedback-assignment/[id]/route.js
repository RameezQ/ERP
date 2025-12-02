import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackAssignments from "@/models/FeedbackAssignments";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import notificationService from "@/services/notificationService";
import User from "@/models/User";

// GET - Fetch single report assignment
export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;

    const assignment = await FeedbackAssignments.findOne({
      _id: id,
      isDeleted: { $ne: true },
    })
      .populate(
        "employee",
        "firstName lastName employeeId department designation avatar"
      )
      .populate("feedbackTemplate")
      .populate("assignedBy", "firstName lastName email")
      .populate("reportingTo.userId", "firstName lastName email")
      .lean();

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    console.error("Error fetching report assignment:", error);
    return NextResponse.json(
      { error: "Failed to fetch report assignment" },
      { status: 500 }
    );
  }
}

// PUT - Update report assignment
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;
    const data = await request.json();
    const {
      daysOfWeek,
      submissionFrequency,
      dueTime,
      startDate,
      endDate,
      status,
      allowLateSubmission,
      reminderSettings,
      notificationSettings,
      notes,
      priority,
      reportingTo,
      company,
      feedbackTemplateId,
    } = data;
    console.log("feedbackTemplateId", feedbackTemplateId);
    // Find existing assignment
    const assignment = await FeedbackAssignments.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    // Update fields
    if (daysOfWeek) assignment.daysOfWeek = daysOfWeek;
    if (submissionFrequency)
      assignment.submissionFrequency = submissionFrequency;
    if (dueTime) assignment.dueTime = dueTime;
    if (startDate) assignment.startDate = new Date(startDate);
    if (endDate) assignment.endDate = new Date(endDate);
    if (status) assignment.status = status;
    if (allowLateSubmission !== undefined)
      assignment.allowLateSubmission = allowLateSubmission;
    if (notes !== undefined) assignment.notes = notes;
    if (priority) assignment.priority = priority;
    if (feedbackTemplateId) assignment.reportTemplate = feedbackTemplateId;
    if (reminderSettings) {
      assignment.reminderSettings = {
        ...assignment.reminderSettings,
        ...reminderSettings,
      };
    }

    if (notificationSettings) {
      assignment.notificationSettings = {
        ...assignment.notificationSettings,
        ...notificationSettings,
      };
    }
    if (reportingTo) {
      assignment.reportingTo = reportingTo;
    }
    if (company) {
      assignment.company = company;
    }

    assignment.updatedAt = new Date();
    assignment.updatedBy = session.user.id;
    const updatedAssignment = await assignment.save();

    // Populate the updated assignment for response
    await updatedAssignment.populate(
      "employee",
      "firstName lastName employeeId department designation avatar"
    );
    await updatedAssignment.populate("feebackTemplate");
    await updatedAssignment.populate("assignedBy", "firstName lastName email");
    await updatedAssignment.populate(
      "reportingTo.userId",
      "firstName lastName email"
    );

    await notificationService.saveByMethod({
      sender: session.user.id,
      receivers: updatedAssignment.employee._id || updatedAssignment.employee,
      category: "reports",
      title: "Feedback Assignment Updated",
      message: `Your feedback assignment has been updated`,
      type: "info",
      link: `/report/view/${updatedAssignment._id}`,
      companyId: updatedAssignment.company,
    });

    return NextResponse.json({
      success: true,
      data: updatedAssignment,
      message: "Assignment updated successfully",
    });
  } catch (error) {
    console.error("Error updating report assignment:", error);
    return NextResponse.json(
      { error: "Failed to update report assignment" },
      { status: 500 }
    );
  }
}

// DELETE - Delete report assignment (soft delete)
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;

    const assignment = await FeedbackAssignments.findOne({
      _id: id,
      isDeleted: { $ne: true },
    });

    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }

    // Soft delete
    assignment.isDeleted = true;
    assignment.deletedAt = new Date();
    assignment.deletedBy = session.user.id;
    assignment.status = "cancelled";
    assignment.updatedAt = new Date();
    assignment.updatedBy = session.user.id;

    await assignment.save();

    return NextResponse.json({
      success: true,
      message: "Assignment deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting report assignment:", error);
    return NextResponse.json(
      { error: "Failed to delete report assignment" },
      { status: 500 }
    );
  }
}
