import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import ReportResponse from "@/models/ReportResponse";
import ReportAssignment from "@/models/ReportAssignment";
import ReportTemplate from "@/models/ReportTemplate";
import notificationService from "@/services/notificationService";
import Company from "@/models/Company";
import { getServerSession } from "@/lib/auth";
import User from "@/models/User";
import EmailService from "@/models/EmailService";
import { emailServiceManager } from "@/services/emailService";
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
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const response = await ReportResponse.findById(id)
      .populate("templateId", "reportName status questions")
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
    console.error("GET /api/report-responses/[id] error:", error);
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

    // Extract only allowed fields for ReportResponse model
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

    const existingResponse = await ReportResponse.findOne({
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
      const template = await ReportTemplate.findById(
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
          await ReportTemplate.findByIdAndUpdate(existingResponse.templateId, {
            $inc: { "stats.totalSubmissions": 1 },
            "stats.lastSubmissionAt": new Date(),
          });
          break;

        case "approved":
        case "rejected":
        case "reviewed":
          updateData.reviewedAt = new Date();
          break;
      }
    }

    const updatedResponse = await ReportResponse.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: "templateId", select: "reportName status" },
      { path: "respondentId", select: "name email" },
      { path: "reviewedBy", select: "name email" },
      { path: "company", select: "name" },
    ]);
    if (updateData.status === "submitted") {
      // Get session to identify submitter & company
      const session = await getServerSession();
      if (!session?.user?.id) {
        return NextResponse.json(
          { success: false, error: "Unauthorized" },
          { status: 401 }
        );
      }

      const currentUser = await User.findById(session.user.id)
        .select("company")
        .lean();
      if (!currentUser?.company) {
        return NextResponse.json(
          { success: false, error: "User company not found" },
          { status: 400 }
        );
      }

      // Fetch reporting managers (reviewers)
      const reportingToUserIds = assignment.reportingTo.map((rt) => rt.userId);
      const reviewers = await User.find({ _id: { $in: reportingToUserIds } })
        .select("firstName lastName email")
        .lean();

      const submitter = await User.findById(assignment.employee)
        .select("firstName lastName")
        .lean();
      const submitterName = submitter
        ? `${submitter.firstName || ""} ${submitter.lastName || ""}`.trim() ||
          "Team Member"
        : "Team Member";

      // --- Send In-App Notifications ---
      try {
        if (reportingToUserIds.length > 0) {
          await notificationService.saveByMethod({
            sender: assignment.employee,
            receivers: reportingToUserIds,
            title: "Report Submitted",
            message: `Report: ${
              updatedResponse.templateId?.reportName || "Untitled Report"
            }`,
            type: "info",
            link: `/report/submitted/${updatedResponse._id}`,
            category: "reports",
            companyId: updatedResponse.company || currentUser.company,
          });
        }
      } catch (notifyErr) {
        console.error(
          "Failed to send in-app notifications for report:",
          notifyErr
        );
      }

      // --- Send Email Notifications ---
      try {
        const emailService = await EmailService.findOne({
          company: currentUser.company,
          "status.isActive": true,
          "status.isDefault": true,
        });

        if (emailService && reviewers.length > 0) {
          const companyExists = await Company.findById(
            currentUser.company
          ).lean();
          const logoUrl =
            companyExists?.logo?.[0]?.url || "https://placehold.co/120x50";
          const companyName = companyExists?.companyName || "Our Company";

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
                  updatedResponse.templateId?.reportName || "New Report"
                )
                .replace(/{{reportId}}/g, updatedResponse._id.toString())
                .replace(/{{year}}/g, new Date().getFullYear());

              // Conditional: submittedAt
              if (submittedAt) {
                html = html.replace(
                  /{{#if submittedAt}}([\s\S]*?){{\/if}}/g,
                  (match, content) =>
                    content.replace(/{{submittedAt}}/g, submittedAt)
                );
              } else {
                html = html.replace(/{{#if submittedAt}}[\s\S]*?{{\/if}}/g, "");
              }

              await emailServiceManager.sendEmail({
                companyId: currentUser.company,
                serviceId: emailService._id,
                to: reviewer.email,
                subject: `Report Submitted: ${
                  updatedResponse.templateId?.reportName || "Report"
                }`,
                html,
              });
            })
          );
        }
      } catch (emailErr) {
        console.error(
          "Failed to send email notifications for report submission:",
          emailErr
        );
      }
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

    const deletedResponse = await ReportResponse.findByIdAndUpdate(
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
