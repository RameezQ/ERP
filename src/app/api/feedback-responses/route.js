import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackResponse from "@/models/FeedbackResponse";
import company from "@/models/Company";
import FeedbackAssignments from "@/models/FeedbackAssignments";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import moment from "moment";
import notificationService from "@/services/notificationService";
import { buildCompanyFilter } from "@/lib/apiHelpers";
// POST - Create new feedback response (submission)
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const {
      assignmentId,
      userId,
      answers,
      status,
      reviewComments,
      selectedDate,
    } = body;
    console.log("assignmentId:", assignmentId, "userId:", userId);
    // Validate required fields
    if (!assignmentId || !userId) {
      return NextResponse.json(
        { success: false, error: "Assignment ID and User ID are required" },
        { status: 400 }
      );
    }

    // Check if assignment exists and is assigned to the user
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
    // Check if response already exists for this assignment
    const existingResponse = await FeedbackResponse.findOne({
      assignmentId,
      employee: userId,
      removed: false,
    });

    if (existingResponse) {
      return NextResponse.json(
        {
          success: false,
          error: "Response already exists for this assignment",
        },
        { status: 409 }
      );
    }
    console.log(assignment, "assignment");
    const template = await FeedbackTemplate.findById(
      assignment.feedbackTemplate
    );
    if (!template) {
      return NextResponse.json(
        { success: false, error: "Template not found" },
        { status: 404 }
      );
    }

    // Process answers if provided
    let processedAnswers = [];
    if (answers && Array.isArray(answers)) {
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
          });
        }
      }
    }

    // Create new response
    const newResponse = new FeedbackResponse({
      assignmentId,
      templateName: template.feedbackName,
      templateId: assignment.feedbackTemplate,
      employee: userId,
      respondentId: userId,
      company: assignment.company,
      answers: processedAnswers,
      status: status || "draft",
      reviewComments: reviewComments || "",
      submittedAt: status === "submitted" ? new Date() : null,
      dateOfResponse: moment(selectedDate).format("YYYY-MM-DD"),
      dayOfWeek: moment(selectedDate).day(),
      reportingTo: assignment.reportingTo,
    });

    // Save the response
    const savedResponse = await newResponse.save();

    // Update template statistics if submitted
    if (status === "submitted") {
      await FeedbackTemplate.findByIdAndUpdate(assignment.templateId, {
        $inc: { "stats.totalSubmissions": 1 },
        "stats.lastSubmissionAt": new Date(),
      });
    }
    if (status === "submitted") {
      // Send notifications to reportingTo users
      const receivers = assignment.reportingTo.map((rt) =>
        rt.userId.toString()
      );

      await notificationService.saveByMethod({
        sender: assignment.employee,
        receivers,
        title: "Feedback Submitted",
        message: `Feedback: ${savedResponse.templateName} submitted`,
        type: "info",
        link: `/feedback/view/${savedResponse._id}`,
        category: "feedbacks",
        companyId: savedResponse.company,
      });
    }

    // Populate and return
    console.log(FeedbackResponse,"feedbackresponse data");
    const populatedResponse = await FeedbackResponse.findById(savedResponse._id)
      .populate("templateId", "feedbackName status")
      .populate("respondentId", "name email")
      .populate("company", "name");

    return NextResponse.json({
      success: true,
      message: "Response created successfully",
      result: populatedResponse,
    });
  } catch (error) {
    console.error("Error creating feedback response:", error);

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
        { success: false, error: "Invalid ID format" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create response",
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    await dbConnect();
    const companyFilter = buildCompanyFilter(request, "company");
    const { searchParams } = new URL(request.url);
    const templateId = searchParams.get("templateId");
    const respondentId = searchParams.get("respondentId");
    const assignmentId = searchParams.get("assignmentId");
    const status = searchParams.get("status");
    const companyId = searchParams.get("companyId");
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Pagination parameters
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { removed: false };

    if (templateId) query.templateId = templateId;
    if (respondentId) query.respondentId = respondentId;
    if (status) query.status = status;
    if (companyId) query.company = companyId;
    console.log(companyFilter);
    if (companyFilter) {
      Object.assign(query, companyFilter);
    }

    if (search) {
      query.$or = [
        { templateName: { $regex: search, $options: "i" } },
        { "respondentInfo.firstName": { $regex: search, $options: "i" } },
        { "respondentInfo.lastName": { $regex: search, $options: "i" } },
        { "respondentInfo.email": { $regex: search, $options: "i" } },
        { reviewComments: { $regex: search, $options: "i" } },
      ];
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    // Execute queries in parallel
    const [responses, totalCount] = await Promise.all([
      FeedbackResponse.find(query)
        .populate("templateId", "feedbackName status")
        .populate("respondentId", "firstName lastName email avatar")
        .populate("reviewedBy", "firstName lastName email")
        .populate("company", "companyName")
        .populate("assignmentId", "name reportingTo")
        .populate("reportingTo.userId", "avatar")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      FeedbackResponse.countDocuments(query),
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
      success: true,
      result: responses,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? page + 1 : null,
        prevPage: hasPrevPage ? page - 1 : null,
      },
      meta: {
        count: responses.length,
        search: search || null,
        sortBy,
        sortOrder,
        filters: {
          templateId,
          respondentId,
          status,
          companyId,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/feedback-responses error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// Bulk operations
export async function PUT(request) {
  try {
    await dbConnect();

    const { action, responseIds, data } = await request.json();

    if (!action || !responseIds || !Array.isArray(responseIds)) {
      return NextResponse.json(
        { success: false, error: "Action and response IDs are required" },
        { status: 400 }
      );
    }

    let updateData = {};
    let message = "";

    switch (action) {
      case "approve":
        updateData = {
          status: "approved",
          reviewedBy: data.reviewedBy,
          reviewComments: data.comments || "",
          reviewedAt: new Date(),
        };
        message = `${responseIds.length} responses approved successfully`;
        break;

      case "reject":
        updateData = {
          status: "rejected",
          reviewedBy: data.reviewedBy,
          reviewComments: data.comments || "",
          reviewedAt: new Date(),
        };
        message = `${responseIds.length} responses rejected successfully`;
        break;

      case "delete":
        updateData = {
          removed: true,
          removedAt: new Date(),
          removedBy: data.deletedBy,
        };
        message = `${responseIds.length} responses deleted successfully`;
        break;

      default:
        return NextResponse.json(
          { success: false, error: "Invalid action" },
          { status: 400 }
        );
    }

    const result = await FeedbackResponse.updateMany(
      { _id: { $in: responseIds }, removed: false },
      updateData
    );

    return NextResponse.json({
      success: true,
      message,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Error in bulk operation:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
