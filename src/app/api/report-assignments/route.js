import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import ReportAssignment from "@/models/ReportAssignment";
import Employee from "@/models/User";
import ReportTemplate from "@/models/ReportTemplate";
import company from "@/models/Company";
import { ObjectId } from "mongodb";
import notificationService from "@/services/notificationService";
import User from "@/models/User";
import Company from "@/models/Company";
import { buildCompanyFilter } from "@/lib/apiHelpers";
import EmailService from "@/models/EmailService";
import { emailServiceManager } from "@/services/emailService";

// Email template for report assignment
const reportAssignedEmailTemplate = `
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
                New Report Assignment
              </h1>
              <p style="font-size:15px; margin:0 0 18px;">
                Dear <strong>{{employeeName}}</strong>,
              </p>
              <p style="font-size:15px; margin:0 0 28px; color:#475569;">
                You have been assigned a new report by <strong>{{assignedByName}}</strong>.
                Please review the details below and submit your report as scheduled.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0"
                style="border:1px solid #e5e7eb; border-collapse:collapse;">
                <tr>
                  <td colspan="2" style="padding:16px 18px; background:#f8fafc; border-bottom:1px solid #e5e7eb;">
                    <strong style="font-size:16px; color:#1e3a8a;">{{reportName}}</strong>
                  </td>
                </tr>
                {{#if reportDescription}}
                <tr>
                  <td colspan="2" style="padding:15px 18px; font-size:14px; color:#475569; border-bottom:1px solid #e5e7eb;">
                    {{reportDescription}}
                  </td>
                </tr>
                {{/if}}
                <tr>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb; width:40%;">
                    <strong style="color:#64748b;">Frequency:</strong>
                  </td>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb; color:#1e40af;">
                    {{submissionFrequency}}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb;">
                    <strong style="color:#64748b;">Scheduled Days:</strong>
                  </td>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb; color:#1e40af;">
                    {{scheduledDays}}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb;">
                    <strong style="color:#64748b;">Due Time:</strong>
                  </td>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb; color:#1e40af;">
                    {{dueTime}}
                  </td>
                </tr>
                {{#if startDate}}
                <tr>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb;">
                    <strong style="color:#64748b;">Start Date:</strong>
                  </td>
                  <td style="padding:12px 18px; font-size:13px; border-bottom:1px solid #e5e7eb; color:#1e40af;">
                    {{startDate}}
                  </td>
                </tr>
                {{/if}}
                {{#if priority}}
                <tr>
                  <td style="padding:12px 18px; font-size:13px;">
                    <strong style="color:#64748b;">Priority:</strong>
                  </td>
                  <td style="padding:12px 18px; font-size:13px; color:#1e40af; text-transform:capitalize;">
                    {{priority}}
                  </td>
                </tr>
                {{/if}}
              </table>
              {{#if notes}}
              <div style="margin-top:20px; padding:15px; background:#fef3c7; border-left:3px solid #f59e0b;">
                <p style="margin:0; font-size:13px; color:#92400e;">
                  <strong>Note:</strong> {{notes}}
                </p>
              </div>
              {{/if}}
              <div style="margin-top:23px; margin-bottom:25px;">
                <a href="http://gms.margroup.com.pk/report/view/{{assignmentId}}" 
                  style="background:#1e3a8a; color:#ffffff; padding:6px 21px; text-decoration:none; font-size:12px; font-weight:bold; display:inline-block;">
                  View Assignment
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

// GET - Fetch report assignments
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const companyFilter = buildCompanyFilter(request, "companyId");
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const employeeId = searchParams.get("employeeId");
    const reportTemplateId = searchParams.get("reportTemplateId");
    const status = searchParams.get("status");
    const companyId = searchParams.get("companyId") || session.user.companyId;

    const query = {};
    if (companyFilter) {
      Object.assign(query, companyFilter);
    }
    if (employeeId) {
      query.employee = new ObjectId(employeeId);
    }

    if (reportTemplateId) {
      query.reportTemplate = new ObjectId(reportTemplateId);
    }

    if (status) {
      query.status = status;
    }

    // Search functionality
    let employeeIds = [];
    if (search) {
      const employees = await Employee.find({
        company: companyId,
        $or: [
          { firstName: { $regex: search, $options: "i" } },
          { lastName: { $regex: search, $options: "i" } },
          { employeeId: { $regex: search, $options: "i" } },
        ],
      }).select("_id");
      employeeIds = employees.map((emp) => emp._id);

      if (employeeIds.length > 0) {
        query.$or = [
          { employee: { $in: employeeIds } },
          { notes: { $regex: search, $options: "i" } },
        ];
      } else {
        query.notes = { $regex: search, $options: "i" };
      }
    }

    const skip = (page - 1) * limit;
    console.log("Final query:", query);
    const assignments = await ReportAssignment.find(query)
      .populate(
        "employee",
        "firstName lastName employeeId department designation avatar"
      )
      .populate("reportTemplate", "reportName category description status")
      .populate("assignedBy", "name email")
      .populate("company", "companyName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ReportAssignment.countDocuments(query);
    console.log(assignments.length, "assignments length");
    return NextResponse.json({
      success: true,
      data: assignments,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalCount: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching report assignments:", error);
    return NextResponse.json(
      { error: "Failed to fetch report assignments" },
      { status: 500 }
    );
  }
}

// POST - Create new report assignment
export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const data = await request.json();
    const {
      employeeId,
      reportTemplateId,
      daysOfWeek,
      submissionFrequency = "daily",
      dueTime = "17:00",
      startDate,
      endDate,
      allowLateSubmission = true,
      reminderSettings,
      notificationSettings,
      notes,
      priority = "medium",
      employeeNotificationSettings,
      reportingTo,
      company,
    } = data;
    console.log(employeeId);
    // Validate required fields
    if (
      !employeeId ||
      !reportTemplateId ||
      !daysOfWeek ||
      daysOfWeek.length === 0
    ) {
      return NextResponse.json(
        { error: "Employee, report template, and days of week are required" },
        { status: 400 }
      );
    }

    if (!company) {
      return NextResponse.json(
        { error: "Company is required" },
        { status: 400 }
      );
    }

    // Validate employee exists
    const employee = await Employee.findOne({ _id: employeeId });
    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Validate report template exists
    const reportTemplate = await ReportTemplate.findById(reportTemplateId);
    if (!reportTemplate) {
      return NextResponse.json(
        { error: "Report template not found" },
        { status: 404 }
      );
    }

    // Check for existing assignment
    const existingAssignment = await ReportAssignment.findOne({
      employee: employeeId,
      reportTemplate: reportTemplateId,
      isDeleted: { $ne: true },
    });

    if (existingAssignment) {
      return NextResponse.json(
        { error: "This employee is already assigned to this report template" },
        { status: 400 }
      );
    }

    // Create assignment
    const assignment = new ReportAssignment({
      employee: employeeId,
      reportTemplate: reportTemplateId,
      assignedBy: session.user.id,
      daysOfWeek,
      submissionFrequency,
      dueTime,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
      reportingTo,
      allowLateSubmission,
      reminderSettings: {
        enabled: reminderSettings?.enabled ?? true,
        reminderTime: reminderSettings?.reminderTime ?? "09:00",
        reminderDaysBefore: reminderSettings?.reminderDaysBefore ?? 0,
      },
      employeeNotificationSettings: {
        email: employeeNotificationSettings?.email ?? true,
        inApp: employeeNotificationSettings?.inApp ?? true,
        whatsapp: employeeNotificationSettings?.whatsapp ?? false,
      },
      notes,
      priority,
      company: company,
    });

    const savedAssignment = await assignment.save();

    // Populate the saved assignment for response
    await savedAssignment.populate(
      "employee",
      "firstName lastName employeeId department designation avatar email"
    );
    await savedAssignment.populate(
      "reportTemplate",
      "reportName category description status"
    );
    await savedAssignment.populate("assignedBy", "firstName lastName email");

    // Send in-app notification
    await notificationService.saveByMethod({
      sender: session.user.id,
      receivers: employeeId,
      category: "reports",
      title: "Report Assigned",
      message: `You have been assigned a new report: ${reportTemplate.reportName}`,
      type: "info",
      link: `/report/view/${savedAssignment._id}`,
      companyId: company,
      deliver: false,
    });

    // === Send Email Notification ===
    try {
      if (employee.email && company) {
        const [companyExists, emailService, assignedByUser] = await Promise.all(
          [
            Company.findById(company).lean(),
            EmailService.findOne({
              company: company,
              "status.isActive": true,
              "status.isDefault": true,
            }).lean(),
            User.findById(session.user.id).select("firstName lastName").lean(),
          ]
        );

        if (emailService && companyExists) {
          const logoUrl =
            companyExists.logo?.[0]?.url || "https://placehold.co/120x50";
          const companyName = companyExists.companyName || "Our Company";

          const employeeName =
            `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
            "Team Member";

          const assignedByName = assignedByUser
            ? `${assignedByUser.firstName || ""} ${
                assignedByUser.lastName || ""
              }`.trim() || "Administrator"
            : "Administrator";

          const dayNames = [
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
          ];
          const scheduledDays = daysOfWeek
            .map((day) => dayNames[day])
            .join(", ");

          const formattedStartDate = startDate
            ? new Date(startDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            : "";

          let html = reportAssignedEmailTemplate
            .replace(/{{logoUrl}}/g, logoUrl)
            .replace(/{{company_name}}/g, companyName)
            .replace(/{{employeeName}}/g, employeeName)
            .replace(/{{assignedByName}}/g, assignedByName)
            .replace(/{{reportName}}/g, reportTemplate.reportName || "Report")
            .replace(
              /{{submissionFrequency}}/g,
              submissionFrequency.charAt(0).toUpperCase() +
                submissionFrequency.slice(1)
            )
            .replace(/{{scheduledDays}}/g, scheduledDays)
            .replace(/{{dueTime}}/g, dueTime)
            .replace(/{{assignmentId}}/g, savedAssignment._id.toString())
            .replace(/{{year}}/g, new Date().getFullYear().toString());

          // Handle conditional blocks
          if (reportTemplate.description) {
            html = html.replace(
              /{{#if reportDescription}}([\s\S]*?){{\/if}}/g,
              (match, content) =>
                content.replace(
                  /{{reportDescription}}/g,
                  reportTemplate.description
                )
            );
          } else {
            html = html.replace(
              /{{#if reportDescription}}[\s\S]*?{{\/if}}/g,
              ""
            );
          }

          if (formattedStartDate) {
            html = html.replace(
              /{{#if startDate}}([\s\S]*?){{\/if}}/g,
              (match, content) =>
                content.replace(/{{startDate}}/g, formattedStartDate)
            );
          } else {
            html = html.replace(/{{#if startDate}}[\s\S]*?{{\/if}}/g, "");
          }

          if (priority) {
            html = html.replace(
              /{{#if priority}}([\s\S]*?){{\/if}}/g,
              (match, content) => content.replace(/{{priority}}/g, priority)
            );
          } else {
            html = html.replace(/{{#if priority}}[\s\S]*?{{\/if}}/g, "");
          }

          if (notes) {
            html = html.replace(
              /{{#if notes}}([\s\S]*?){{\/if}}/g,
              (match, content) => content.replace(/{{notes}}/g, notes)
            );
          } else {
            html = html.replace(/{{#if notes}}[\s\S]*?{{\/if}}/g, "");
          }

          await emailServiceManager.sendEmail({
            companyId: company,
            serviceId: emailService._id,
            to: employee.email,
            subject: `New Report Assignment: ${
              reportTemplate.reportName || "Report"
            }`,
            html,
          });
        }
      }
    } catch (emailErr) {
      console.error("Failed to send report assignment email:", emailErr);
      // Do not fail the request if email sending fails
    }

    return NextResponse.json(
      {
        success: true,
        data: savedAssignment,
        message: "Report assignment created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating report assignment:", error);
    return NextResponse.json(
      { error: "Failed to create report assignment" },
      { status: 500 }
    );
  }
}
