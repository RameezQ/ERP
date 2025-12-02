import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import designation from "@/models/Designation";
import User from "@/models/User";
import Request from "@/models/Request";
import Task from "@/models/Task"; // Add Task import
import { NextResponse } from "next/server";
import moment from "moment-timezone";
import mongoose from "mongoose";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const timezone = searchParams.get("timezone") || "UTC";
    const month = searchParams.get("month") || moment().format("YYYY-MM");

    if (!employeeId) {
      return NextResponse.json(
        { success: false, error: "Employee ID is required" },
        { status: 400 }
      );
    }

    // Fetch employee info
    const employee = await User.findById(employeeId)
      .populate("department", "title")
      .populate("designation", "title")
      .select("name email role department designation attendanceId avatar");

    if (!employee) {
      return NextResponse.json(
        { success: false, error: "Employee not found" },
        { status: 404 }
      );
    }

    // Calculate date range for the month
    const startDate = moment
      .tz(month, "YYYY-MM", timezone)
      .startOf("month")
      .toDate();
    const endDate = moment
      .tz(month, "YYYY-MM", timezone)
      .endOf("month")
      .toDate();

    // Fetch attendance records for the month
    const attendanceRecords = await Attendance.find({
      empNo: employee.attendanceId,
      date: { $gte: startDate, $lte: endDate },
      removed: false,
    })
      .sort({ date: -1 })
      .lean();

    // Format attendance data
    const formattedAttendance = attendanceRecords.map((record) => {
      return {
        _id: record._id,
        date: moment.tz(record.date, timezone).format("YYYY-MM-DD"),
        day: moment.tz(record.date, timezone).format("dddd"),
        checkIn:
          record.checkIn && record.checkIn !== "--" ? record.checkIn : "-",
        checkOut:
          record.checkOut && record.checkOut !== "--" ? record.checkOut : "-",
        status: record.status || "absent",
        hours: record.totalHours
          ? `${Math.floor(record.totalHours)}:${((record.totalHours % 1) * 60)
              .toFixed(0)
              .padStart(2, "0")}`
          : "0:00",
        remarks: record.remarks || "",
      };
    });

    // Get today's date
    const today = moment.tz(timezone).startOf("day").toDate();
    const todayRecord = attendanceRecords.find(
      (record) =>
        moment.tz(record.date, timezone).startOf("day").toDate().getTime() ===
        today.getTime()
    );

    // Calculate attendance statistics
    const stats = {
      presentDays: attendanceRecords.filter((r) => r.status === "present")
        .length,
      lateDays: attendanceRecords.filter((r) => r.status === "late").length,
      absentDays: attendanceRecords.filter((r) => r.status === "absent").length,
      totalDays: attendanceRecords.length,
      attendanceRate:
        attendanceRecords.length > 0
          ? (
              (attendanceRecords.filter(
                (r) => r.status === "present" || r.status === "late"
              ).length /
                attendanceRecords.length) *
              100
            ).toFixed(2)
          : 0,
    };

    // Calculate total hours worked
    const totalHours = attendanceRecords.reduce((sum, record) => {
      return sum + (record.totalHours || 0);
    }, 0);

    const totalHoursFormatted = `${Math.floor(totalHours)}:${(
      (totalHours % 1) *
      60
    )
      .toFixed(0)
      .padStart(2, "0")}`;

    // ✅ Fetch pending tasks assigned to this employee
    const pendingTasks = await Task.find({
      assignedTo: employeeId,
      status: { $in: ["not_started", "in_progress", "blocked", "on_hold"] },
      removed: false,
    })
      .populate("assignedBy", "firstName lastName email")
      .populate("assignedTo", "firstName lastName email")
      .sort({ dueDate: 1, priority: -1 }) 
      .limit(20)
      .lean();
   
    console.log("Pending tasks found:", pendingTasks.length);
 
    // Format tasks
    const formattedTasks = pendingTasks.map((task) => {
      const priorityColors = {
        urgent: { bg: "bg-red-100", text: "text-red-700", label: "Urgent" },
        high: { bg: "bg-orange-100", text: "text-orange-700", label: "High" },
        medium: {
          bg: "bg-yellow-100",
          text: "text-yellow-700",
          label: "Medium",
        },
        low: { bg: "bg-green-100", text: "text-green-700", label: "Low" },
      };

      const priorityInfo =
        priorityColors[task.priority] || priorityColors.medium;

      // Status display 
      const statusLabels = { 
        not_started: "Not Started",
        in_progress: "In Progress",
        blocked: "Blocked",
        on_hold: "On Hold",
        completed: "Completed",
      };

      // Assigned by info
      const assignedByName = task.assignedBy
        ? `${task.assignedBy.firstName || ""} ${
            task.assignedBy.lastName || ""
          }`.trim() || task.assignedBy.email 
        : "System";

      // Due date formatting
      const dueDate = task.dueDate
        ? moment(task.dueDate).format("MMM DD, YYYY")
        : "No due date";

      const isOverdue =
        task.dueDate && moment(task.dueDate).isBefore(moment(), "day");
      const isDueSoon =
        task.dueDate &&
        moment(task.dueDate).diff(moment(), "days") <= 3 &&
        !isOverdue;

      return {
        id: task._id,
        taskId: task.taskId,
        taskName: task.taskName,
        description: task.description || "",
        status: task.status,
        statusLabel: statusLabels[task.status] || task.status,
        priority: task.priority,
        priorityLabel: priorityInfo.label,
        priorityColor: priorityInfo,
        dueDate: dueDate,
        isOverdue,
        isDueSoon,
        assignedBy: assignedByName,
        tags: task.tags || [],
        createdAt: task.createdAt,
      };
    });

    const recentAttendance = formattedAttendance;

    // ✅ Keep existing request fetching for backwards compatibility if needed
    const pendingRequests = await Request.find({
      employee: employeeId,
      status: { $in: ["PENDING", "pending"] },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate({
        path: "approvals.userId",
        select: "firstName lastName email",
      })
      .lean();

    // Format requests (keeping existing logic)
    const formattedRequests = pendingRequests.map((request) => {
      const approvers = Array.isArray(request?.approvals)
        ? request.approvals.map((approval) => ({
            userDetails: approval?.userId
              ? {
                  firstName: approval.userId.firstName || "",
                  lastName: approval.userId.lastName || "",
                  email: approval.userId.email || "",
                }
              : null,
          }))
        : [];

      if (request.category === "leave") {
        const details = request.details || {};
        const start = details.startDate
          ? moment(details.startDate).format("MMM D")
          : "—";
        const end = details.endDate
          ? moment(details.endDate).format("MMM D, YYYY")
          : "—";
        const typeTitle = details.type || "Leave";

        return {
          type: `Leave - ${typeTitle}`,
          details: `${start} - ${end}`,
          status: request.status.toString().toLowerCase(),
          approvers,
          approvals: Array.isArray(request.approvals) ? request.approvals : [],
          isReviewed: request.isReviewed || false,
          createdAt: request.createdAt || new Date(),
        };
      }

      if (request.category === "resignation") {
        const details = request.details || {};
        const lastDay = details.lastDay
          ? moment(details.lastDay).format("MMM D, YYYY")
          : "—";
        const typeLabel = details.type
          ? details.type
              .split("_")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ")
          : "Resignation";

        return {
          type: `Resignation - ${typeLabel}`,
          details: `Last Day: ${lastDay}`,
          status: request.status.toString().toLowerCase(),
          approvers,
          approvals: Array.isArray(request.approvals) ? request.approvals : [],
          isReviewed: request.isReviewed || false,
          createdAt: request.createdAt || new Date(),
        };
      }

      if (request.category === "advance") {
        const details = request.details || {};
        const amount = details.requestedAmount || 0;

        return {
          type: "Advance Salary",
          details: `Amount: Rs. ${amount.toLocaleString()}`,
          status: request.status.toString().toLowerCase(),
          approvers,
          approvals: Array.isArray(request.approvals) ? request.approvals : [],
          isReviewed: request.isReviewed || false,
          createdAt: request.createdAt || new Date(),
        };
      }

      return {
        type: request.category || "Request",
        details: "—",
        status: request.status.toString().toLowerCase(),
        approvers,
        approvals: Array.isArray(request.approvals) ? request.approvals : [],
        isReviewed: request.isReviewed || false,
        createdAt: request.createdAt || new Date(),
      };
    });

    // Sort requests by creation date
    const sortedRequests = formattedRequests.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });

    return NextResponse.json({
      success: true,
      data: {
        employee: {
          id: employee._id,
          name: employee.name,
          email: employee.email,
          role: employee.role,
          department: employee.department?.title || "N/A",
          designation: employee.designation?.title || "N/A",
          avatar: employee.avatar || null,
        },
        todayHours: todayRecord?.totalHours || "0:00",
        totalHours: totalHoursFormatted,
        attendance: recentAttendance,
        allAttendance: formattedAttendance,
        stats,
        pendingTasks: formattedTasks, // ✅ Return tasks instead of requests
        pendingRequests: sortedRequests, // Keep for backwards compatibility
        month,
      },
    });
  } catch (error) {
    console.error("Error fetching employee dashboard:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
