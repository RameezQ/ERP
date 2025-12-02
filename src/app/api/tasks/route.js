import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Task from "@/models/Task";
import Notification from "@/models/Notification";
import { notificationService } from "@/services/notificationService";
import { getServerSession } from "@/lib/auth";
import mongoose from "mongoose";
import User from "@/models/User";
import Company from "@/models/Company";
import EmailService from "@/models/EmailService";
import { emailServiceManager } from "@/services/emailService";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const taskAssignmentEmailTemplate = `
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
                New Task Assigned 
              </h1>
              <!-- Greeting -->
              <p style="font-size:15px; margin:0 0 18px;">
                Dear <strong>{{assigneeName}}</strong>,
              </p>
              <p style="font-size:15px; margin:0 0 28px; color:#475569;">
                A new task has been assigned to you by <strong>{{assignedByName}}</strong>.  
                Details are given below:
              </p>
              <!-- Task Details -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="border:1px solid #e5e7eb; border-collapse:collapse;">
                <tr>
                  <td colspan="2" style="padding:16px 18px; background:#f8fafc; border-bottom:1px solid #e5e7eb;">
                    <strong style="font-size:16px; color:#1e3a8a;">{{taskName}}</strong>
                  </td>
                </tr>
                {{#if description}}
                <tr>
                  <td colspan="2" style="padding:16px 18px; border-bottom:1px solid #e5e7eb; font-size:14px; color:#475569;">
                    <strong>Description:</strong> {{description}}
                  </td>
                </tr>
                {{/if}}
                <tr>
                  {{#if priority}}
                  <td style="padding:15px 18px; border-right:1px solid #e5e7eb; vertical-align:top; width:33%;">
                    <strong style="color:#64748b;">Priority:</strong><br>
                    <span style="background:{{priorityColor}}; color:#fff; padding:4px 10px; font-size:12px; border-radius:4px;">
                      {{priority}}
                    </span>
                  </td>
                  {{/if}}
                  {{#if status}}
                  <td style="padding:15px 18px; vertical-align:top;">
                    <strong style="color:#64748b;">Status:</strong><br>
                    <span style="color:#1e40af; font-size:13px;">{{status}}</span>
                  </td>
                  {{/if}}
                </tr>
                {{#if dueDate}}
                <tr>
                  <td colspan="2" style="padding:15px 18px; font-size:13px; border-top:1px solid #e5e7eb;">
                    <strong style="color:#64748b;">Due Date:</strong>
                    <span style="color:#1e40af;">{{dueDate}}</span>
                  </td>
                </tr>
                {{/if}}
              </table>
              <!-- Button -->
              <div style="margin-top:23px; margin-bottom:25px;">
                <a href="http://gms.margroup.com.pk/task" 
                  style="background:#1e3a8a; color:#ffffff; padding:6px 21px; text-decoration:none; font-size:12px; font-weight:bold; display:inline-block;">
                  Open Task
                </a>
              </div> 
              <p style="font-size:14px; color:#6c757d; margin-top:28px;">
                Regards,<br>
                <strong>{{company_name}} Team</strong>
              </p>
            </td>
          </tr>
          <!-- Footer -->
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
// GET /api/tasks -> returns list of tasks
export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const qs = Object.fromEntries(searchParams);
    console.log(qs, "check seacrh params");
    const page = Math.max(1, parseInt(qs.page, 10) || 1);
    const limit = Math.max(
      1,
      Math.min(100, parseInt(qs.limit || qs.pageSize, 10) || 10)
    );
    const skip = (page - 1) * limit;

    const filter = { removed: { $ne: true } };
    let session = null;
    try {
      session = await getServerSession();
    } catch (_) {
      session = null;
    }
    const isAdmin = session?.user?.role === "admin";
    console.log(isAdmin, "Admin login");
    // Helper to coerce id strings
    const toId = (val) => {
      if (!val) return null;
      if (typeof val !== "string") return null;
      if (!mongoose.Types.ObjectId.isValid(val)) return null;
      return new mongoose.Types.ObjectId(val);
    };
    // Simple filters
    if (qs.status && qs.status !== "ALL") filter.status = qs.status;
    if (qs.priority && qs.priority !== "ALL") filter.priority = qs.priority;
    if (qs._id) filter._id = qs._id;

    // Archive filter - by default, exclude archived tasks unless specifically requested
    if (qs.view === "ARCHIVED") {
      filter.isArchived = true;
    } else {
      filter.isArchived = { $ne: true };
    }
    if (qs.assignee && qs.assignee !== "ALL") {
      const assigneeId = toId(qs.assignee);
      console.log(assigneeId, "this is my assigneeId");

      if (assigneeId) {
        filter.assignedTo = assigneeId;
      }
    }
    if (qs.dueDate) {
      const date = new Date(qs.dueDate);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));
      filter.dueDate = {
        $gte: startOfDay,
        $lt: endOfDay,
      };
    }

    if (!isAdmin) {
      filter.$or = [
        { assignedTo: session.user.id },
        { assignedBy: session.user.id },
      ];
    }

    // createdBy (aka assignedBy) filter
    if (qs.createdBy) {
      if (qs.createdBy === "me") {
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
          );
        }
        filter.assignedBy = session.user.id;
      } else {
        const id = toId(qs.createdBy);
        if (id) filter.assignedBy = id;
      }
    }

    // assignedTo filter (single or multiple, supports 'me')
    if (qs.assignedTo) {
      let ids = [];
      if (qs.assignedTo === "me") {
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
          );
        }
        ids = [session.user.id];
      } else if (typeof qs.assignedTo === "string") {
        ids = qs.assignedTo
          .split(",")
          .map((s) => s.trim())
          .map(toId)
          .filter(Boolean);
      }

      if (ids.length === 1) {
        // Mongo matches arrays that contain the scalar value
        filter.assignedTo = ids[0];
      } else if (ids.length > 1) {
        filter.assignedTo = { $in: ids };
      }
    }

    // company filter (matches tasks whose assignees belong to selected companies)
    let companyAssigneeIds = null;
    if (qs.company && typeof qs.company === "string") {
      const companyIds = qs.company
        .split(",")
        .map((s) => s.trim())
        .map(toId)
        .filter(Boolean);

      if (companyIds.length === 0) {
        companyAssigneeIds = [];
      } else {
        const employees = await User.find({ company: { $in: companyIds } })
          .select("_id")
          .lean();
        companyAssigneeIds = employees.map(
          (emp) => new mongoose.Types.ObjectId(emp._id)
        );
      }
    }
    if (companyAssigneeIds) {
      if (!filter.$and) filter.$and = [];
      if (companyAssigneeIds.length === 0) {
        filter.$and.push({ assignedTo: { $in: [] } });
      } else {
        filter.$and.push({ assignedTo: { $in: companyAssigneeIds } });
      }
    }
    // Full search
    let searchConditions = null;
    if (qs.search && typeof qs.search === "string" && qs.search.trim()) {
      const searchRegex = new RegExp(qs.search.trim(), "i");

      // Get user IDs that match the search term in their name or email
      const matchingUsers = await User.find({
        $or: [{ name: searchRegex }, { email: searchRegex }],
      }).select("_id");

      const matchingUserIds = matchingUsers.map((user) => user._id);

      searchConditions = [
        { taskName: searchRegex },
        { description: searchRegex },
        { "assignedTo.name": searchRegex },
        { "assignedBy.name": searchRegex },
        { tags: searchRegex },
        { priority: searchRegex },
        { status: searchRegex },
      ];

      // Add user ID search if we found matching users
      if (matchingUserIds.length > 0) {
        searchConditions.push({
          $or: [
            { assignedTo: { $in: matchingUserIds } },
            { assignedBy: { $in: matchingUserIds } },
          ],
        });
      }
    } // Skip view restrictions for admin users
    if (qs.view && !isAdmin) {
      const v = String(qs.view).toUpperCase();
      if (
        [
          "MY_CREATED",
          "ASSIGNED_TO_ME",
          "ASSIGNED_NOT_STARTED",
          "MY_TODO",
          "ALL",
        ].includes(v)
      ) {
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: "Unauthorized" },
            { status: 401 }
          );
        }
      }
      switch (v) {
        case "ALL":
          const userOr = [
            { assignedBy: session.user.id },
            { assignedTo: session.user.id },
          ];
          if (searchConditions) {
            filter.$and = [{ $or: userOr }, { $or: searchConditions }];
          } else {
            filter.$or = userOr;
          }
          break;

        case "MY_CREATED":
          filter.assignedBy = session.user.id;
          if (searchConditions) filter.$or = searchConditions;
          break;

        case "ASSIGNED_TO_ME":
          filter.assignedTo = session.user.id;
          if (searchConditions) filter.$or = searchConditions;
          break;

        case "ASSIGNED_NOT_STARTED":
          filter.status = "not_started";
          filter.assignedTo = session.user.id;
          if (searchConditions) filter.$or = searchConditions;
          break;

        case "MY_TODO":
          filter.assignedTo = session.user.id;
          if (searchConditions) filter.$or = searchConditions;
          break;

        case "COMPLETED":
          filter.status = "completed";
          if (searchConditions) filter.$or = searchConditions;
          break;

        case "IN_PROGRESS":
          filter.status = "in_progress";
          if (searchConditions) filter.$or = searchConditions;
          break;
        default:
          if (searchConditions && !filter.$or) {
            filter.$or = searchConditions;
          }
      }
    } else if (!isAdmin) {
      const userOr = [
        { assignedBy: session?.user?.id },
        { assignedTo: session?.user?.id },
      ];
      if (searchConditions) {
        filter.$and = [{ $or: userOr }, { $or: searchConditions }];
      } else {
        filter.$or = userOr;
      }
    } else if (searchConditions) {
      // For admin users, just apply search conditions if any
      filter.$or = searchConditions;
    }

    const tasksQuery = Task.find(filter)
      .populate({
        path: "assignedTo",
        select: " firstName lastName employeeId email avatar company",
        populate: {
          path: "company",
          select: " companyName name",
        },
        strictPopulate: false,
      })
      .populate(
        "assignedBy",
        " firstName lastName employeeId email avatar companyId "
      )
      .populate({
        path: "comments.user",
        select: " firstName lastName employeeId email avatar",
        strictPopulate: false,
      })
      .populate({
        path: "notifications.user",
        select: " firstName lastName employeeId email",
        strictPopulate: false,
      })
      .populate({
        path: "subtasks.assignedTo",
        select: "firstName lastName avatar",
        strictPopulate: false,
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const [tasks, total] = await Promise.all([
      tasksQuery,
      Task.countDocuments(filter),
    ]);

    // Normalize shape for consumers while storing scalar values:
    // - assignedTo: return as single-element array for backward compatibility
    // - skills: derive from scalar skill
    const normalized = (tasks || []).map((t) => ({
      ...t,
      skills: t.skill
        ? [t.skill]
        : Array.isArray(t.skills) && t.skills.length
        ? [t.skills[0]]
        : [],
    }));

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return NextResponse.json({
      success: true,
      tasks: normalized,
      total,
      page,
      pageSize: limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

// POST /api/tasks -> create a task
export async function POST(request) {
  try {
    await dbConnect();
    const body = await request.json();

    // Get current session to determine logged-in user's company
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch the current logged-in user's company
    const currentUser = await User.findById(session.user.id)
      .select("company")
      .lean();

    if (!currentUser?.company) {
      return NextResponse.json(
        { success: false, error: "User company not found" },
        { status: 400 }
      );
    }

    // Normalize assignedTo (scalar) and skill (scalar)
    const normalizeAssigneeInput = (value) => {
      if (Array.isArray(value)) {
        return value
          .map((v) => (typeof v === "string" ? v.trim() : v))
          .filter((v) => v !== undefined && v !== null && v !== "");
      }
      if (value === undefined || value === null || value === "") return [];
      return [value];
    };

    const requestedAssignees = normalizeAssigneeInput(body.assignedTo);
    const notifyOnlyInput = normalizeAssigneeInput(body.notifyOnlyUsers);

    let skill = body.skill;
    if (!skill && Array.isArray(body.skills) && body.skills.length)
      skill = body.skills[0];

    // Normalize duration to a single field in milliseconds
    let duration = Number(body.duration || 0);
    if (!Number.isFinite(duration) || duration < 0) duration = 0;

    // Normalize comments to array of {text,user}
    let comments = body.comments;
    if (typeof comments === "string") {
      const t = comments.trim();
      comments = t
        ? [{ text: t, user: body.assignedBy || body.createdBy }]
        : [];
    } else if (Array.isArray(comments)) {
      comments = comments.map((c) =>
        typeof c === "string"
          ? { text: c, user: body.assignedBy || body.createdBy }
          : c
      );
    } else if (!comments) {
      comments = [];
    }

    // Helper: resolve a user reference which may be an ObjectId string,
    // an employee code (employeeId), or an object with _id
    const toObjectId = (val) => {
      const s = String(val || "").trim();
      if (!s) return null;
      if (!mongoose.Types.ObjectId.isValid(s)) return null;
      return new mongoose.Types.ObjectId(s);
    };

    const resolveUserId = async (val) => {
      if (!val) return null;
      // If object with _id
      if (typeof val === "object" && val._id) {
        const id = toObjectId(val._id);
        if (id) return id;
      }
      // If plain string id
      const asId = toObjectId(val);
      if (asId) return asId;
      const s = String(val).trim();
      if (!s) return null;
      // Try by employeeId first
      let userDoc = await User.findOne({ employeeId: s }).select("_id").lean();
      // Optionally try email if it looks like one
      if (!userDoc && s.includes("@")) {
        userDoc = await User.findOne({ email: s.toLowerCase() })
          .select("_id")
          .lean();
      }
      return userDoc?._id ? new mongoose.Types.ObjectId(userDoc._id) : null;
    };

    // Resolve assignee and actor (assignedBy/createdBy) to ObjectIds
    const [assigneeCandidates, notifyOnlyCandidates, actorId] =
      await Promise.all([
        Promise.all(requestedAssignees.map((val) => resolveUserId(val))),
        Promise.all(notifyOnlyInput.map((val) => resolveUserId(val))),
        resolveUserId(body.assignedBy || body.createdBy || session.user.id),
      ]);

    const assignedToIds = [];
    assigneeCandidates.forEach((id) => {
      if (!id) return;
      const existing = assignedToIds.find(
        (stored) => stored.toString() === id.toString()
      );
      if (!existing) assignedToIds.push(id);
    });

    const notifyOnlyIds = [];
    notifyOnlyCandidates.forEach((id) => {
      if (!id) return;
      const isAssignee = assignedToIds.some(
        (stored) => stored.toString() === id.toString()
      );
      if (isAssignee) return;
      const exists = notifyOnlyIds.find(
        (stored) => stored.toString() === id.toString()
      );
      if (!exists) notifyOnlyIds.push(id);
    });

    // Normalize notifications array and resolve user ids
    const ALLOWED_METHODS = new Set(["in_app", "email", "sms", "none"]);
    let notifications = [];
    if (Array.isArray(body.notifications)) {
      const tmp = body.notifications
        .map((n) => {
          const user = n?.user || n?.userId;
          let methods = [];
          if (Array.isArray(n?.methods)) {
            methods = n.methods.filter((m) => ALLOWED_METHODS.has(m));
          } else if (typeof n?.method === "string") {
            methods = ALLOWED_METHODS.has(n.method) ? [n.method] : [];
          }
          return user ? { user, methods } : null;
        })
        .filter(Boolean);
      const resolved = await Promise.all(
        tmp.map(async (n) => {
          const uid = await resolveUserId(n.user);
          return uid ? { user: uid, methods: n.methods } : null;
        })
      );
      notifications = resolved.filter(Boolean);
    }

    if (notifyOnlyIds.length) {
      const existingIds = new Set(notifications.map((n) => n.user.toString()));
      notifyOnlyIds.forEach((id) => {
        if (existingIds.has(id.toString())) return;
        notifications.push({ user: id, methods: ["in_app"] });
      });
    }

    // Attach actor to comments where missing and ensure user is ObjectId
    const commentsResolved = await Promise.all(
      (comments || []).map(async (c) => {
        const uid = await resolveUserId(c?.user || actorId);
        return { ...c, user: uid || undefined };
      })
    );

    // If an assignee value was provided but couldn't be resolved, return a clear error
    if (requestedAssignees.length > 0 && assignedToIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Assignee not found or invalid" },
        { status: 400 }
      );
    }

    // Resolve subtask assignees
    const subtasksResolved = await Promise.all(
      (body.subtasks || []).map(async (st) => {
        if (!st.assignee) return st;
        const assigneeId = await resolveUserId(st.assignee);
        return {
          ...st,
          assignedTo: assigneeId || undefined,
        };
      })
    );

    // Handle recurring task fields
    const isRecurring = Boolean(body.isRecurring);
    const recurrenceType =
      isRecurring && body.recurrenceType ? body.recurrenceType : null;
    const recurrenceDays =
      isRecurring && Array.isArray(body.recurrenceDays)
        ? body.recurrenceDays
        : [];

    const created = await Task.create({
      ...body,
      assignedTo: assignedToIds.length ? assignedToIds : undefined,
      assignedBy: actorId || body.assignedBy || undefined,
      skill,
      duration,
      comments: commentsResolved,
      notifications,
      notifyOnlyUsers: notifyOnlyIds.length ? notifyOnlyIds : undefined,
      subtasks: subtasksResolved,
      isRecurring,
      recurrenceType,
      recurrenceDays,
    });

    // Use current logged-in user as sender
    const sender = actorId || session.user.id;
    const receivers = assignedToIds;
    const notificationReceivers = [
      ...receivers,
      ...notifyOnlyIds.filter(
        (id) =>
          !receivers.some((assignee) => assignee.toString() === id.toString())
      ),
    ];

    try {
      if (sender && notificationReceivers.length > 0) {
        await notificationService.saveByMethod({
          sender,
          receivers: notificationReceivers,
          title: "Task Assigned",
          type: "info",
          link: `/task?id=${created._id}`,
          task: created?._id,
          deliver: false,
          message: `New task: ${created.taskName || "Untitled"}`,
          category: "tasks",
          companyId: currentUser.company,
        });
      }
    } catch (notifyErr) {
      console.error("Failed to create notifications for task:", notifyErr);
    }

    // Send email notifications using CURRENT USER'S COMPANY email service
    try {
      if (assignedToIds.length > 0) {
        // Find email service for the CURRENT USER'S company
        const emailService = await EmailService.findOne({
          company: currentUser.company,
          "status.isActive": true,
          "status.isDefault": true,
        });

        if (emailService) {
          // Fetch CURRENT USER'S company details
          const companyExists = await Company.findById(
            currentUser.company
          ).lean();

          console.log("=== EMAIL DEBUG ===");
          console.log("Current User Company ID:", currentUser.company);
          console.log("Company Record:", companyExists);
          console.log("Company Logos:", companyExists?.logo);

          if (companyExists) {
            const logoUrl =
              companyExists.logo?.[0]?.url || "https://placehold.co/120x50";
            const companyName = companyExists.companyName || "Our Company";

            // Fetch assignee and assignedBy user details
            const [assignees, assignedByUser] = await Promise.all([
              User.find({ _id: { $in: assignedToIds } })
                .select("firstName lastName email")
                .lean(),
              sender
                ? User.findById(sender).select("firstName lastName").lean()
                : null,
            ]);

            // Helper function to get priority color
            const getPriorityColor = (priority) => {
              const colors = {
                high: "#ef4444",
                medium: "#f59e0b",
                low: "#10b981",
              };
              return colors[priority?.toLowerCase()] || "#64748b";
            };

            // Format due date if exists
            const formatDueDate = (date) => {
              if (!date) return null;
              try {
                const d = new Date(date);
                return d.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                });
              } catch {
                return null;
              }
            };

            const assignedByName = assignedByUser
              ? `${assignedByUser.firstName || ""} ${
                  assignedByUser.lastName || ""
                }`.trim() || "Admin"
              : "Admin";

            // Send email to each assignee
            await Promise.all(
              assignees.map(async (assignee) => {
                if (!assignee.email) return;

                const assigneeName =
                  `${assignee.firstName || ""} ${
                    assignee.lastName || ""
                  }`.trim() || "User";

                let html = taskAssignmentEmailTemplate
                  .replace(/{{logoUrl}}/g, logoUrl)
                  .replace(/{{company_name}}/g, companyName)
                  .replace(/{{assigneeName}}/g, assigneeName)
                  .replace(/{{assignedByName}}/g, assignedByName)
                  .replace(/{{taskName}}/g, created.taskName || "New Task")
                  .replace(/{{taskId}}/g, created._id.toString())
                  .replace(/{{year}}/g, new Date().getFullYear());

                // Handle conditionals - process in reverse order to avoid tag conflicts
                const dueDate = formatDueDate(created.dueDate);
                if (dueDate) {
                  html = html.replace(
                    /{{#if dueDate}}([\s\S]*?){{\/if}}/g,
                    (match, content) => content.replace(/{{dueDate}}/g, dueDate)
                  );
                } else {
                  html = html.replace(/{{#if dueDate}}[\s\S]*?{{\/if}}/g, "");
                }

                if (created.status) {
                  html = html.replace(
                    /{{#if status}}([\s\S]*?){{\/if}}/g,
                    (match, content) =>
                      content.replace(/{{status}}/g, created.status)
                  );
                } else {
                  html = html.replace(/{{#if status}}[\s\S]*?{{\/if}}/g, "");
                }

                if (created.priority) {
                  const priorityColor = getPriorityColor(created.priority);
                  html = html.replace(
                    /{{#if priority}}([\s\S]*?){{\/if}}/g,
                    (match, content) =>
                      content
                        .replace(/{{priority}}/g, created.priority)
                        .replace(/{{priorityColor}}/g, priorityColor)
                  );
                } else {
                  html = html.replace(/{{#if priority}}[\s\S]*?{{\/if}}/g, "");
                }

                if (created.description) {
                  html = html.replace(
                    /{{#if description}}([\s\S]*?){{\/if}}/g,
                    (match, content) =>
                      content.replace(/{{description}}/g, created.description)
                  );
                } else {
                  html = html.replace(
                    /{{#if description}}[\s\S]*?{{\/if}}/g,
                    ""
                  );
                }

                await emailServiceManager.sendEmail({
                  companyId: currentUser.company,
                  serviceId: emailService._id,
                  to: assignee.email,
                  subject: `New Task Assigned: ${created.taskName || "Task"}`,
                  html,
                });
              })
            );
          }
        } else {
          console.warn(
            "No active email service found for company:",
            currentUser.company
          );
        }
      }
    } catch (emailErr) {
      console.error("Failed to send email notifications for task:", emailErr);
      // Do not fail the request if emails fail
    }

    return NextResponse.json(
      { success: true, task: created, message: "Task created successfully" },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to create task" },
      { status: 400 }
    );
  }
}
