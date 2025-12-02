import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Task from "@/models/Task";
import User from "@/models/User";
import Company from "@/models/Company";
import EmailService from "@/models/EmailService";
import { notificationService } from "@/services/notificationService";
import { emailServiceManager } from "@/services/emailService";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const commentEmailTemplate = `
<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background:#f2f4f7; font-family:Arial, sans-serif; color:#1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f7;">
    <tr>
      <td align="center" style="padding:40px 12px;">
        <!-- Main Container -->
        <table width="630" cellpadding="0" cellspacing="0"
          style="background:#ffffff; border:1px solid #d9dee6; box-shadow:0 4px 18px rgba(0,0,0,0.08)">
          <tr>
            <!-- Left Accent Bar -->
            <td width="6" style="background:#1e40af;"></td>
            <!-- Content Cell -->
            <td style="padding:26px 26px 45px;"> 
              <!-- Logo -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:30px;">
                <tr>
                  <td align="left">
                    <img src="{{logoUrl}}" alt="Company Logo" width="110"
                      style="display:block; max-width:120px;">
                  </td>
                </tr>
              </table>
              <!-- Title -->
              <h1 style="margin:0 0 25px; font-size:22px; color:#0f172a;">
                New Comment on Task
              </h1>
              <!-- Greeting -->
              <p style="font-size:15px; margin:0 0 18px;">
                Dear <strong>{{recipientName}}</strong>,
              </p>
              <p style="font-size:15px; margin:0 0 28px; color:#475569;">
                <strong>{{commenterName}}</strong> has added a comment to the task <strong>{{taskName}}</strong>.
              </p>
              <!-- Comment Box -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="border:1px solid #e5e7eb; border-collapse:collapse; margin-bottom:20px;">
                <tr>
                  <td style="padding:20px; background:#f8fafc; border-bottom:1px solid #e5e7eb;">
                    <div style="display:flex; align-items:center; margin-bottom:12px;">
                      <strong style="font-size:14px; color:#1e3a8a;">{{commenterName}}</strong>
                      <span style="margin-left:8px; font-size:12px; color:#64748b;">{{commentDate}}</span>
                    </div>
                    <div style="font-size:14px; color:#475569; line-height:1.6;">
                      {{commentText}}
                    </div>
                  </td>
                </tr>
              </table>
              <!-- Task Details -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="border:1px solid #e5e7eb; border-collapse:collapse;">
                <tr>
                  <td colspan="2" style="padding:16px 18px; background:#f8fafc; border-bottom:1px solid #e5e7eb;">
                    <strong style="font-size:16px; color:#1e3a8a;">Task: {{taskName}}</strong>
                  </td>
                </tr>
                {{#if priority}}
                <tr>
                  <td style="padding:15px 18px; border-right:1px solid #e5e7eb; vertical-align:top; width:50%;">
                    <strong style="color:#64748b;">Priority:</strong><br>
                    <span style="background:{{priorityColor}}; color:#fff; padding:4px 10px; font-size:12px; border-radius:4px;">
                      {{priority}}
                    </span>
                  </td>
                  {{#if status}}
                  <td style="padding:15px 18px; vertical-align:top;">
                    <strong style="color:#64748b;">Status:</strong><br>
                    <span style="color:#1e40af; font-size:13px;">{{status}}</span>
                  </td>
                  {{/if}}
                </tr>
                {{/if}}
              </table>
              <!-- Button -->
              <div style="margin-top:23px; margin-bottom:25px;">
                <a href="{{taskLink}}" 
                  style="background:#1e3a8a; color:#ffffff; padding:6px 21px; text-decoration:none; font-size:12px; font-weight:bold; display:inline-block;">
                  View Task
                </a>
              </div> 
              <p style="font-size:14px; color:#6c757d; margin-top:28px;">
                Regards,<br>
                <strong>{{companyName}} Team</strong>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

/**
 * POST /api/tasks/[id]/comments
 * Add a comment to a task and send notifications
 */
export async function POST(request, context) {
  try {
    await dbConnect();

    const { id } = await context.params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid task ID format" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { text, user, attachments = [] } = body;

    if (!text?.trim()) {
      return NextResponse.json(
        { error: "Comment text is required" },
        { status: 400 }
      );
    }

    if (!user) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Find the task with populated fields
    const task = await Task.findById(id)
      .populate("assignedTo", "firstName lastName email company")
      .populate("assignedBy", "firstName lastName email")
      .lean();

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Create the comment
    const comment = {
      user,
      text: text.trim(),
      createdAt: new Date(),
      attachments: attachments.map((f) => ({
        name: f.name,
        url: f.url,
      })),
    };

    // Add comment to task
    const updatedTask = await Task.findByIdAndUpdate(
      id,
      { $push: { comments: comment } },
      { new: true }
    )
      .populate("assignedTo", "firstName lastName employeeId email")
      .populate("assignedBy", "firstName lastName employeeId email")
      .populate({
        path: "subtasks.assignedTo",
        select: "firstName lastName employeeId email",
        strictPopulate: false,
      })
      .populate({
        path: "comments.user",
        select: "firstName lastName employeeId email avatar",
        strictPopulate: false,
      })
      .populate({
        path: "notifications.user",
        select: "firstName lastName employeeId email",
        strictPopulate: false,
      });

    // Get the commenter's details
    const commenter = await User.findById(user)
      .select("firstName lastName email company")
      .lean();

    if (!commenter) {
      return NextResponse.json(
        { error: "Commenter not found" },
        { status: 404 }
      );
    }

    // Prepare notification recipients
    const recipients = [];
    const recipientEmails = [];

    // Add task assignees
    const assignees = Array.isArray(task.assignedTo)
      ? task.assignedTo
      : task.assignedTo
      ? [task.assignedTo]
      : [];

    assignees.forEach((assignee) => {
      const assigneeId = assignee._id || assignee.id || assignee;
      // Don't notify the commenter
      if (assigneeId.toString() !== user.toString()) {
        recipients.push(assigneeId);
        if (assignee.email) {
          recipientEmails.push({
            id: assigneeId,
            email: assignee.email,
            name: assignee.firstName || "User",
          });
        }
      }
    });

    // Add task creator (assignedBy) if different from commenter
    if (task.assignedBy) {
      const creatorId =
        task.assignedBy._id || task.assignedBy.id || task.assignedBy;
      if (
        creatorId.toString() !== user.toString() &&
        !recipients.some((r) => r.toString() === creatorId.toString())
      ) {
        recipients.push(creatorId);
        if (task.assignedBy.email) {
          recipientEmails.push({
            id: creatorId,
            email: task.assignedBy.email,
            name: task.assignedBy.firstName || "User",
          });
        }
      }
    }

    // Send in-app and email notifications
    if (recipients.length > 0) {
      try {
        // Send in-app notifications
        await notificationService.saveByMethod({
          sender: user,
          receivers: recipients,
          title: "New Comment on Task",
          message: `${commenter.firstName || "Someone"} commented on task: ${
            task.taskName || "Untitled"
          }`,
          category: "comments",
          type: "info",
          link: `/task?id=${id}`,
          task: id,
          deliver: false, // We'll handle email separately
          companyId: commenter.company,
        });

        // Send email notifications
        if (recipientEmails.length > 0) {
          // Get company and email service
          const company = await Company.findById(commenter.company).lean();
          const emailService = await EmailService.findOne({
            company: commenter.company,
            "status.isActive": true,
            "status.isDefault": true,
          });

          if (company && emailService) {
            const logoUrl =
              company.logo?.[0]?.url || "https://placehold.co/120x50";
            const companyName = company.companyName || "Our Company";
            const taskLink = `http://gms.margroup.com.pk/task?id=${id}`;

            // Get priority color
            const getPriorityColor = (priority) => {
              const colors = {
                critical: "#dc2626",
                high: "#ea580c",
                medium: "#f59e0b",
                low: "#10b981",
              };
              return colors[priority] || "#6b7280";
            };

            const priorityColor = getPriorityColor(task.priority);
            const commentDate = new Date().toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });

            // Send individual emails to each recipient
            for (const recipient of recipientEmails) {
              const emailBody = commentEmailTemplate
                .replace(/{{logoUrl}}/g, logoUrl)
                .replace(/{{recipientName}}/g, recipient.name)
                .replace(/{{commenterName}}/g, commenter.firstName || "User")
                .replace(/{{taskName}}/g, task.taskName || "Untitled Task")
                .replace(/{{commentText}}/g, text)
                .replace(/{{commentDate}}/g, commentDate)
                .replace(/{{priority}}/g, task.priority || "medium")
                .replace(/{{priorityColor}}/g, priorityColor)
                .replace(/{{status}}/g, task.status || "not_started")
                .replace(/{{taskLink}}/g, taskLink)
                .replace(/{{companyName}}/g, companyName);

              await emailServiceManager.sendEmail({
                companyId: commenter.company,
                serviceId: emailService._id,
                to: [recipient.email],
                subject: `New Comment on Task: ${task.taskName || "Untitled"}`,
                html: emailBody,
              });
            }

            console.log(
              `Sent comment notification emails to ${recipientEmails.length} recipients`
            );
          }
        }
      } catch (notifyErr) {
        console.error("Failed to send comment notifications:", notifyErr);
        // Don't fail the request if notifications fail
      }
    }

    return NextResponse.json({
      success: true,
      task: updatedTask,
      message: "Comment added successfully",
    });
  } catch (err) {
    console.error("POST /api/tasks/[id]/comments error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to add comment" },
      { status: 500 }
    );
  }
}
