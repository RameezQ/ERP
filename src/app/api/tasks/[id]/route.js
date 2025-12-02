import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Task from "@/models/Task";
import { notificationService } from "@/services/notificationService";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request, context) {
  try {
    await dbConnect();
    const { id } = await context.params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid task ID format" },
        { status: 400 }
      );
    }

    const task = await Task.findById(id)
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
      })
      .populate("archivedBy", "firstName lastName employeeId email")
      .lean();

    if (!task) {
      return NextResponse.json(
        { success: false, error: "Task not found" },
        { status: 404 }
      );
    }

    // Return shape normalized for consumers
    const normalized = {
      ...task,
      assignedTo: Array.isArray(task.assignedTo)
        ? task.assignedTo
        : task.assignedTo
        ? [task.assignedTo]
        : [],
      skills: task.skill
        ? [task.skill]
        : Array.isArray(task.skills) && task.skills.length
        ? [task.skills[0]]
        : [],
    };

    return NextResponse.json({ success: true, task: normalized });
  } catch (err) {
    console.error("GET /api/tasks/[id] error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch task" },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/[id] -> soft delete a task
export async function DELETE(request, context) {
  try {
    await dbConnect();

    const { id } = await context.params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid task ID format" },
        { status: 400 }
      );
    }

    const deleted = await Task.findByIdAndUpdate(
      id,
      { $set: { removed: true } },
      { new: true }
    );

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    console.error("DELETE /api/tasks/[id] error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete task" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    await dbConnect();

    // ✅ Await params
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Missing task id" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const update = {};

    if (body.taskName !== undefined) update.taskName = body.taskName;
    if (typeof body.status === "string") update.status = body.status;
    if (typeof body.duration === "number") {
      const duration = Math.max(0, Math.floor(body.duration));
      update.duration = duration;
    }
    if (body.assignedTo !== undefined) {
      if (Array.isArray(body.assignedTo)) {
        update.assignedTo = body.assignedTo.filter(
          (v) => v !== undefined && v !== null && v !== ""
        );
      } else if (
        body.assignedTo === null ||
        body.assignedTo === "" ||
        body.assignedTo === false
      ) {
        update.assignedTo = [];
      } else {
        update.assignedTo = [body.assignedTo];
      }
    }
    if (body.assignedBy !== undefined) update.assignedBy = body.assignedBy;
    if (body.dueDate !== undefined) update.dueDate = body.dueDate;
    if (body.priority !== undefined) update.priority = body.priority;
    if (body.description !== undefined) update.description = body.description;
    if (body.comments !== undefined) update.comments = body.comments;
    if (typeof body.skill === "string") update.skill = body.skill;
    else if (Array.isArray(body.skills)) update.skill = body.skills[0];
    if (Array.isArray(body.attachments)) update.attachments = body.attachments;
    if (Array.isArray(body.subtasks)) update.subtasks = body.subtasks;

    // Handle archive fields
    if (body.isArchived !== undefined) {
      update.isArchived = Boolean(body.isArchived);
      if (body.isArchived) {
        update.archivedAt = new Date();
        if (body.archivedBy) update.archivedBy = body.archivedBy;
      } else {
        update.archivedAt = null;
        update.archivedBy = null;
      }
    }

    // Normalize notifications if provided
    if (body.notifications !== undefined) {
      const ALLOWED_METHODS = new Set(["in_app", "email", "sms", "none"]);
      if (Array.isArray(body.notifications)) {
        update.notifications = body.notifications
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
      } else {
        update.notifications = [];
      }
    }

    if (body.newComment && typeof body.newComment.text === "string") {
      const comment = {
        user: body.newComment.user || body.updatedBy || undefined,
        text: body.newComment.text,
        createdAt: new Date(),
        attachments: Array.isArray(body.newComment.attachments)
          ? body.newComment.attachments
          : [],
      };
      if (!comment.user) delete comment.user;
      await Task.findByIdAndUpdate(
        id,
        {
          $set: update,
          $push: { comments: comment },
        },
        { new: false }
      );
    }

    const updated = await Task.findByIdAndUpdate(
      id,
      { $set: update },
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
      })
      .populate("archivedBy", "firstName lastName employeeId email");

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Task not found" },
        { status: 404 }
      );
    }

    // --- Notification Logic ---
    if (update.status && updated.assignedBy) {
      try {

        const senderId = updated.assignedTo?.[0]?._id || updated.assignedBy._id;
        if (senderId) {
          const statusLabels = {
            in_progress: "In Progress",
            completed: "Completed",
            not_started: "Not Started",
            blocked: "Blocked",
            on_hold: "On Hold",
          };
          const readableStatus = statusLabels[update.status] || update.status;

          await notificationService.saveByMethod({
            sender: senderId,
            receivers: [updated.assignedBy._id],
            title: `Task Status Updated`,
            message: `Task '${updated.taskName}' is now ${readableStatus}`,
            category: "tasks",
            link: `/tasks?id=${updated._id}`,
            task: updated._id,
            type: "info",
          });
        }
      } catch (notifError) {
        console.error("Failed to send task status notification:", notifError);
        // Don't block the response
      }
    }
    // --------------------------

    return NextResponse.json({
      success: true,
      task: updated,
      message: "Task updated",
    });
  } catch (err) {
    console.error("PATCH /api/tasks/[id] error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update task" },
      { status: 400 }
    );
  }
}
