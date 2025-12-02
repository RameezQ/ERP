import cron from "node-cron";
import { dbConnect } from "@/lib/dbConnect";
import Task from "@/models/Task";
import Notification from "@/models/Notification";
import { notificationService } from "@/services/notificationService";

/**
 * Cron job to automatically create recurring tasks
 * Runs every day at midnight (00:00)
 */
export function startRecurringTasksCron() {
  // Run at midnight every day
  cron.schedule("0 0 * * *", async () => {
    console.log("🔄 Running recurring tasks cron job...");

    try {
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

      let createdCount = 0;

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
            // Mark that this was auto-generated from a recurring task
            relatedReport: {
              ...template.relatedReport,
              questionTitle: `Auto-generated from recurring task: ${template.taskName}`,
            },
          });

          createdCount++;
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
                deliver: false,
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
        }
      }

      console.log(
        `✨ Recurring tasks cron completed. Created ${createdCount} new task(s).`
      );
    } catch (error) {
      console.error("❌ Error in recurring tasks cron job:", error);
    }
  });

  console.log("✅ Recurring tasks cron job scheduled (runs daily at midnight)");
}
