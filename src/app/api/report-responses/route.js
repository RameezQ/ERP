import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import ReportResponse from "@/models/ReportResponse";
import Company from "@/models/Company";
import ReportAssignment from "@/models/ReportAssignment";
import ReportTemplate from "@/models/ReportTemplate";
import User from "@/models/User"; 
import EmailService from "@/models/EmailService"; 
import { emailServiceManager } from "@/services/emailService";
import moment from "moment";
import notificationService from "@/services/notificationService";
import { buildCompanyFilter } from "@/lib/apiHelpers";
const reportSubmittedEmailTemplate = `
<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background:#f2f4f7; font-family:Arial, sans-serif; color:#1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7;">
    <tr>
      <td align="center" style="padding:40px 12px;">
        <table width="630" cellpadding="0" cellspacing="0"
          style="background:#ffffff; border:1px solid #d9dee6; box-shadow:0 4px 18px rgba(0,0,0,0.08)">
          <tr>
            <td width="6" style="background:#1e40af;"></td>
            <td style="padding:26px 26px 45px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:30px;">
                <tr>
                  <td align="left">
                    <img src="{{logoUrl}}" alt="Company Logo" width="110"
                      style="display:block; max-width:120px;">
                  </td>
                </tr>
              </table>
              <h1 style="margin:0 0 25px; font-size:22px; color:#0f172a;">
                Report Submitted
              </h1>
              <p style="font-size:15px; margin:0 0 18px;">
                Dear <strong>{{reviewerName}}</strong>,
              </p>
              <p style="font-size:15px; margin:0 0 28px; color:#475569;">
                A new report has been submitted by <strong>{{submitterName}}</strong>.
                Please review it at your earliest convenience.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0"
                style="border:1px solid #e5e7eb; border-collapse:collapse;">
                <tr>
                  <td colspan="2" style="padding:16px 18px; background:#f8fafc; border-bottom:1px solid #e5e7eb;">
                    <strong style="font-size:16px; color:#1e3a8a;">{{reportName}}</strong>
                  </td>
                </tr>
                {{#if submittedAt}}
                <tr>
                  <td colspan="2" style="padding:15px 18px; font-size:13px; border-top:1px solid #e5e7eb;">
                    <strong style="color:#64748b;">Submitted On:</strong>
                    <span style="color:#1e40af;">{{submittedAt}}</span>
                  </td>
                </tr>
                {{/if}}
              </table>
              <div style="margin-top:23px; margin-bottom:25px;">
                <a href="http://gms.margroup.com.pk/report/submitted/{{reportId}}" 
                  style="background:#1e3a8a; color:#ffffff; padding:6px 21px; text-decoration:none; font-size:12px; font-weight:bold; display:inline-block;">
                  Review Report
                </a>
              </div> 
              <p style="font-size:14px; color:#6c757d; margin-top:28px;">
                Regards,<br>
                <strong>{{company_name}} Team</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="background:#f8fafc; padding:18px; text-align:center; font-size:12px; color:#94a3b8; border-top:1px solid #e5e7eb;">
              © {{year}} {{company_name}} — Lahore, Pakistan<br>
              All Rights Reserved
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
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

    if (!assignmentId || !userId) {
      return NextResponse.json(
        { success: false, error: "Assignment ID and User ID are required" },
        { status: 400 }
      );
    }

    const assignment = await ReportAssignment.findOne({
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

    const existingResponse = await ReportResponse.findOne({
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

    const template = await ReportTemplate.findById(assignment.reportTemplate);
    if (!template) {
      return NextResponse.json(
        { success: false, error: "Template not found" },
        { status: 404 }
      );
    }

    let processedAnswers = [];
    if (answers && Array.isArray(answers)) {
      for (const answer of answers) {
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

    const newResponse = new ReportResponse({
      assignmentId,
      templateName: template.reportName,
      templateId: assignment.reportTemplate,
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

    const savedResponse = await newResponse.save();

    // ✅ Handle "submitted" status: notifications + email
    if (status === "submitted") {
      // Update template stats
      await ReportTemplate.findByIdAndUpdate(assignment.reportTemplate, {
        $inc: { "stats.totalSubmissions": 1 },
        "stats.lastSubmissionAt": new Date(),
      });

      const session = await getServerSession();
      const currentUser = session?.user?.id
        ? await User.findById(session.user.id).select("company").lean()
        : null;

      const companyId = savedResponse.company || currentUser?.company;

      // === Send In-App Notification ===
      const receivers = assignment.reportingTo.map((rt) =>
        rt.userId.toString()
      );
      await notificationService.saveByMethod({
        sender: assignment.employee,
        receivers,
        title: "Report Submitted",
        message: `Report: ${
          savedResponse.templateName || "Untitled Report"
        } submitted`,
        type: "info",
        link: `/report/submitted/${savedResponse._id}`,
        category: "reports",
        companyId,
        deliver: false,
      });

      // === Send Email Notifications ===
      try {
        if (receivers.length > 0 && companyId) {
          const [reviewers, companyExists, emailService] = await Promise.all([
            User.find({ _id: { $in: receivers } })
              .select("firstName lastName email")
              .lean(),
            Company.findById(companyId).lean(),
            EmailService.findOne({
              company: companyId,
              "status.isActive": true,
              "status.isDefault": true,
            }).lean(),
          ]);

          if (emailService && reviewers.length > 0 && companyExists) {
            const logoUrl =
              companyExists.logo?.[0]?.url || "https://placehold.co/120x50";
            const companyName = companyExists.companyName || "Our Company";

            const submitter = await User.findById(userId)
              .select("firstName lastName")
              .lean();
            const submitterName = submitter
              ? `${submitter.firstName || ""} ${
                  submitter.lastName || ""
                }`.trim() || "Team Member"
              : "Team Member";

            const submittedAt = new Date().toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            });

            await Promise.all(
              reviewers.map(async (reviewer) => {
                if (!reviewer.email) return;

                const reviewerName =
                  `${reviewer.firstName || ""} ${
                    reviewer.lastName || ""
                  }`.trim() || "Reviewer";

                let html = reportSubmittedEmailTemplate
                  .replace(/{{logoUrl}}/g, logoUrl)
                  .replace(/{{company_name}}/g, companyName)
                  .replace(/{{reviewerName}}/g, reviewerName)
                  .replace(/{{submitterName}}/g, submitterName)
                  .replace(
                    /{{reportName}}/g,
                    savedResponse.templateName || "New Report"
                  )
                  .replace(/{{reportId}}/g, savedResponse._id.toString())
                  .replace(/{{year}}/g, new Date().getFullYear());

                // Handle {{#if submittedAt}} block
                if (submittedAt) {
                  html = html.replace(
                    /{{#if submittedAt}}([\s\S]*?){{\/if}}/g,
                    (match, content) =>
                      content.replace(/{{submittedAt}}/g, submittedAt)
                  );
                } else {
                  html = html.replace(
                    /{{#if submittedAt}}[\s\S]*?{{\/if}}/g,
                    ""
                  );
                }

                await emailServiceManager.sendEmail({
                  companyId,
                  serviceId: emailService._id,
                  to: reviewer.email,
                  subject: `Report Submitted: ${
                    savedResponse.templateName || "Report"
                  }`,
                  html,
                });
              })
            );
          }
        }
      } catch (emailErr) {
        console.error("Failed to send report submission email:", emailErr);
        // Do not fail the request
      }
    }

    const populatedResponse = await ReportResponse.findById(savedResponse._id)
      .populate("templateId", "reportName status")
      .populate("respondentId", "name email")
      .populate("company", "name");

    return NextResponse.json({
      success: true,
      message: "Response created successfully",
      result: populatedResponse,
    });
  } catch (error) {
    console.error("Error creating report response:", error);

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
      { success: false, error: error.message || "Failed to create response" },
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
      ReportResponse.find(query)
        .populate("templateId", "reportName status")
        .populate("respondentId", "firstName lastName email avatar")
        .populate("reviewedBy", "firstName lastName email")
        .populate("company", "companyName")
        .populate("assignmentId", "name reportingTo")
        .populate("reportingTo.userId", "avatar")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      ReportResponse.countDocuments(query),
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
    console.error("GET /api/report-responses error:", error);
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

    const result = await ReportResponse.updateMany(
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
