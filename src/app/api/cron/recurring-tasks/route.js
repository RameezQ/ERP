import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Task from "@/models/Task";
import { notificationService } from "@/services/notificationService";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * API endpoint to manually trigger recurring task creation
 * Can be called by external cron services or for testing
 * GET /api/cron/recurring-tasks
 */
export async function GET(request) {
  try {
    // Optional: Add authentication/authorization here
    // For example, check for a secret token in headers
    // const authHeader = request.headers.get("authorization");
    // const cronSecret = process.env.CRON_SECRET || "your-secret-key";

    // if (authHeader !== `Bearer ${cronSecret}`) {
    //   return NextResponse.json(
    //     { success: false, error: "Unauthorized" },
    //     { status: 401 }
    //   );
    // }

    await dbConnect();
    const today = new Date();
    const dayOfWeek = today.toLocaleDateString("en-US", { weekday: "long" });
    const dayOfMonth = today.getDate();

    // Find all active recurring tasks
    const recurringTasks = await Task.find({
      isRecurring: true,
      removed: { $ne: true },
    })
      .populate("assignedTo", "firstName lastName email")
      .populate("assignedBy", "firstName lastName email")
      .lean();

    console.log(`📋 Found ${recurringTasks.length} recurring tasks`);

    const createdTasks = [];
    const errors = [];

    for (const template of recurringTasks) {
      let shouldCreate = false;

      // Check if task should be created today
      if (template.recurrenceType === "daily") {
        shouldCreate = true;
      } else if (template.recurrenceType === "weekly") {
        // Check if today is one of the selected days
        shouldCreate =
          Array.isArray(template.recurrenceDays) &&
          template.recurrenceDays.includes(dayOfWeek);
      } else if (template.recurrenceType === "monthly") {
        // Create on the same day of month as the original task
        const originalDay = template.dueDate
          ? new Date(template.dueDate).getDate()
          : 1;
        shouldCreate = dayOfMonth === originalDay;
      }

      if (!shouldCreate) continue;

      try {
        // Calculate new due date (today + original task duration)
        const originalDueDate = template.dueDate
          ? new Date(template.dueDate)
          : new Date();
        const daysUntilDue =
          Math.ceil(
            (originalDueDate - new Date(template.createdAt)) /
              (1000 * 60 * 60 * 24)
          ) || 1;
        const newDueDate = new Date(today);
        newDueDate.setDate(newDueDate.getDate() + daysUntilDue);

        // Create new task instance
        const newTask = await Task.create({
          taskName: template.taskName,
          description: template.description,
          assignedTo: template.assignedTo?.map((a) => a._id || a) || [],
          assignedBy: template.assignedBy?._id || template.assignedBy,
          dueDate: newDueDate,
          priority: template.priority,
          status: "not_started",
          skill: template.skill,
          attachments: template.attachments || [],
          tags: template.tags || [],
          subtasks:
            template.subtasks?.map((st) => ({
              ...st,
              completed: false, // Reset completion status
            })) || [],
          notifications: template.notifications || [],
          notifyOnlyUsers: template.notifyOnlyUsers || [],
          companyId: template.companyId,
        });

        createdTasks.push({
          taskId: newTask.taskId,
          taskName: newTask.taskName,
          _id: newTask._id,
        });

        console.log(
          `✅ Created recurring task: ${newTask.taskName} (ID: ${newTask._id})`
        );

        // Send notifications to assignees
        const assigneeIds = template.assignedTo?.map((a) => a._id || a) || [];
        const sender = template.assignedBy?._id || template.assignedBy;

        if (sender && assigneeIds.length > 0) {
          try {
            await notificationService.saveByMethod({
              sender,
              receivers: assigneeIds,
              title: "Recurring Task Created",
              type: "info",
              link: `/task?id=${newTask._id}`,
              task: newTask._id,
              message: `Recurring task created: ${
                newTask.taskName || "Untitled"
              }`,
              category: "tasks",
              companyId: template.companyId,
            });
          } catch (notifyErr) {
            console.error(
              "Failed to create notifications for recurring task:",
              notifyErr
            );
          }
        }
      } catch (taskErr) {
        console.error(
          `❌ Failed to create instance of recurring task ${template.taskName}:`,
          taskErr
        );
        errors.push({
          templateTaskName: template.taskName,
          error: taskErr.message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Created ${createdTasks.length} recurring task(s)`,
      data: {
        createdCount: createdTasks.length,
        createdTasks,
        totalRecurringTasks: recurringTasks.length,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (error) {
    console.error("❌ Error in recurring tasks cron endpoint:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create recurring tasks",
      },
      { status: 500 }
    );
  }
}
