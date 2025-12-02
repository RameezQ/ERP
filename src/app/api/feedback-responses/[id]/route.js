import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import FeedbackResponse from "@/models/FeedbackResponse";
import FeedbackAssignments from "@/models/FeedbackAssignments";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import notificationService from "@/services/notificationService";

export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const response = await FeedbackResponse.findById(id)
      .populate("templateId", "feedbackName status questions")
      .populate("respondentId", "name email")
      .populate("reviewedBy", "name email")
      .populate("company", "name")
      .lean();

    if (!response) {
      return NextResponse.json(
        { success: false, error: "Response not found" },
        { status: 404 }
      );
    }
    console.log(response, "response");
    return NextResponse.json({
      success: true,
      result: response,
    });
  } catch (error) {
    console.error("GET /api/feedback-responses/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch response",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();

    // Extract only allowed fields for FeedbackResponse model
    const {
      answers,
      status,
      reviewComments,
      reviewedBy,
      timeSpent,
      completionPercentage,
      currentQuestionIndex,
      flagged,
      isAnonymous,
      // Remove fields that shouldn't be updated or don't belong to the model
      questions, // Remove this - it's from template
      assignmentId,
      userId,
      selectedDate,
      reportingTo,
      ...otherFields
    } = body;
    const assignment = await FeedbackAssignments.findOne({
      _id: assignmentId,
      employee: userId,
      isDeleted: false,
    });

    if (!assignment) {
      return NextResponse.json(
        {
          success: false,
          error: "Assignment not found or not assigned to user",
        },
        { status: 404 }
      );
    }

    if (!assignment.daysOfWeek.includes(new Date(selectedDate).getDay())) {
      return NextResponse.json(
        {
          success: false,
          error: "Assignment is not scheduled for the selected date",
        },
        { status: 404 }
      );
    }
    const updateData = {
      ...otherFields,
      ...(answers && { answers }),
      ...(status && { status }),
      ...(reviewComments !== undefined && { reviewComments }),
      ...(reviewedBy && { reviewedBy }),
      ...(timeSpent !== undefined && { timeSpent }),
      ...(completionPercentage !== undefined && { completionPercentage }),
      ...(currentQuestionIndex !== undefined && { currentQuestionIndex }),
      ...(flagged !== undefined && { flagged }),
      ...(isAnonymous !== undefined && { isAnonymous }),
      reportingTo: reportingTo || assignment.reportingTo,
    };

    const existingResponse = await FeedbackResponse.findOne({
      _id: id,
      removed: false,
    });

    if (!existingResponse) {
      return NextResponse.json(
        { success: false, error: "Response Assigned not found" },
        { status: 404 }
      );
    }
    if (existingResponse.status == "submitted") {
      return NextResponse.json(
        { success: false, error: "Report already submitted." },
        { status: 404 }
      );
    }
    // Process answers if provided
    if (answers && Array.isArray(answers)) {
      // Fetch template to validate answers
      const template = await FeedbackTemplate.findById(
        existingResponse.templateId
      );

      const processedAnswers = [];
      for (const answer of answers) {
        // Find corresponding question in template
        const question = template.questions.find(
          (q) => q._id.toString() === answer.questionId.toString()
        );

        if (question) {
          processedAnswers.push({
            questionId: answer.questionId,
            questionTitle: question.title,
            questionType: question.type,
            answer: answer.answer,
            files: answer.files || [],
            location: answer.location || null,
            signature: answer.signature || null,
            answeredAt: answer.answeredAt || new Date(),
            skipped: answer.skipped || false,
            marks: answer.marks || 0,
            target: answer.target || 0,
          });
        }
      }
      updateData.answers = processedAnswers;
    }

    // Handle status changes
    if (updateData.status && updateData.status !== existingResponse.status) {
      switch (updateData.status) {
        case "submitted":
          updateData.submittedAt = new Date();

          // Update template statistics
          await FeedbackTemplate.findByIdAndUpdate(
            existingResponse.templateId,
            {
              $inc: { "stats.totalSubmissions": 1 },
              "stats.lastSubmissionAt": new Date(),
            }
          );
          break;

        case "approved":
        case "rejected":
        case "reviewed":
          updateData.reviewedAt = new Date();
          break;
      }
    }

    const updatedResponse = await FeedbackResponse.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: "templateId", select: "feedbackName status" },
      { path: "respondentId", select: "name email" },
      { path: "reviewedBy", select: "name email" },
      { path: "company", select: "name" },
    ]);
    if (updateData.status === "submitted") {
      const receivers = assignment.reportingTo.map((rt) =>
        rt.userId.toString()
      );

      await notificationService.saveByMethod({
        sender: assignment.employee,
        receivers,
        title: "Feedback Submitted",
        message: `Report: ${
          existingResponse.templateName || body.templateName
        }`,
        type: "info",
        link: `/feedbacks/submitted/${existingResponse._id}`,
        category: "feedbacks",
        companyId: existingResponse.company || body.company,
      });
    }
    if (!updatedResponse) {
      return NextResponse.json(
        { success: false, error: "Response not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Response updated successfully",
      result: updatedResponse,
    });
  } catch (error) {
    console.error("Error updating report response:", error);

    if (error.name === "ValidationError") {
      const validationErrors = Object.keys(error.errors).map((key) => ({
        field: key,
        message: error.errors[key].message,
      }));

      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: validationErrors,
        },
        { status: 400 }
      );
    }

    if (error.name === "CastError") {
      return NextResponse.json(
        { success: false, error: "Invalid response ID format" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to update response",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const deletedBy = searchParams.get("deletedBy");

    const deletedResponse = await FeedbackResponse.findByIdAndUpdate(
      id,
      {
        removed: true,
        removedAt: new Date(),
        removedBy: deletedBy,
      },
      { new: true }
    );

    if (!deletedResponse) {
      return NextResponse.json(
        { success: false, error: "Response not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Response deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting report response:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to delete response",
      },
      { status: 500 }
    );
  }
}
