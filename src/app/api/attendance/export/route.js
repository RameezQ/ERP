import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import Employee from "@/models/User";
import moment from "moment";

export async function GET(request) {
  try {
    await dbConnect();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const department = searchParams.get("department");
    const empNo = searchParams.get("empNo");
    const preview = searchParams.get("preview") === "true";
    const exportMode = searchParams.get("export") === "true";

    // Validate required parameters for date-based queries
    if (!from || !to) {
      return NextResponse.json(
        {
          success: false,
          error: "Both 'from' and 'to' date parameters are required",
        },
        { status: 400 }
      );
    }

    // Validate date format
    const fromDate = moment(from);
    const toDate = moment(to);

    if (!fromDate.isValid() || !toDate.isValid()) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid date format. Use YYYY-MM-DD",
        },
        { status: 400 }
      );
    }

    if (fromDate.isAfter(toDate)) {
      return NextResponse.json(
        {
          success: false,
          error: "From date cannot be after to date",
        },
        { status: 400 }
      );
    }

    // Build base query
    let query = {
      date: {
        $gte: fromDate.startOf("day").toDate(),
        $lte: toDate.endOf("day").toDate(),
      },
    };

    // Add filters
    if (status) query.status = status;
    if (empNo) query.empNo = empNo;

    // Build aggregation pipeline
    let pipeline = [
      { $match: query },
      {
        $lookup: {
          from: "users",
          localField: "employee",
          foreignField: "_id",
          as: "employee",
        },
      },
      {
        $unwind: {
          path: "$employee",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "departments",
          localField: "employee.department",
          foreignField: "_id",
          as: "employee.department",
        },
      },
      {
        $unwind: {
          path: "$employee.department",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "designations",
          localField: "employee.designation",
          foreignField: "_id",
          as: "employee.designation",
        },
      },
      {
        $unwind: {
          path: "$employee.designation",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    // Add additional filters
    if (department) {
      pipeline.push({
        $match: {
          "employee.department.title": { $regex: department, $options: "i" },
        },
      });
    }

    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "employee.firstName": { $regex: search, $options: "i" } },
            { "employee.lastName": { $regex: search, $options: "i" } },
            { empNo: { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Add sorting
    pipeline.push({
      $sort: { date: 1, "employee.firstName": 1 },
    });

    // For preview mode - just get count and stats
    if (preview) {
      const countPipeline = [...pipeline, { $count: "total" }];
      const countResult = await Attendance.aggregate(countPipeline);
      const total = countResult[0]?.total || 0;

      // Get statistics
      const stats = {};
      const allStatuses = await Attendance.aggregate([
        { $match: query },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);

      allStatuses.forEach((stat) => {
        stats[stat._id] = stat.count;
      });

      // Get available statuses
      const availableStatuses = [
        "present",
        "absent",
        "late",
        "halfDay",
        "leave",
        "holiday",
        "weekend",
        "onDuty",
        "workFromHome",
        "sick",
      ];

      return NextResponse.json({
        success: true,
        total: total,
        stats: stats,
        availableStatuses: availableStatuses,
      });
    }

    // For export mode - get all data and format for Excel
    if (exportMode) {
      // Execute main aggregation
      const attendance = await Attendance.aggregate(pipeline);

      if (!attendance || attendance.length === 0) {
        return NextResponse.json({
          success: false,
          error: "No attendance records found for the selected criteria",
        });
      }

      // Transform data for Excel export
      const exportData = attendance.map((record) => ({
        "Employee ID": record.employee?.empNo || record.empNo || "N/A",
        "Employee Name":
          `${record.employee?.firstName || ""} ${
            record.employee?.lastName || ""
          }`.trim() || "N/A",
        Department: record.employee?.department?.title || "N/A",
        Designation: record.employee?.designation?.title || "N/A",
        Date: moment(record.date).format("YYYY-MM-DD"),
        Day: moment(record.date).format("dddd"),
        Status: record.status || "N/A",
        "Check In":
          record.checkIn && record.checkIn !== "--" ? record.checkIn : "N/A",
        "Check Out":
          record.checkOut && record.checkOut !== "--" ? record.checkOut : "N/A",
        "Scheduled In": record.scheduledIn || "N/A",
        "Scheduled Out": record.scheduledOut || "N/A",
        "Total Hours": record.totalHours || "N/A",
        "Regular Hours": record.regularHours || "N/A",
        "Overtime Hours": record.overtimeHours || "N/A",
        "Late Minutes": record.lateMinutes || "N/A",
        "Early Leave Minutes": record.earlyLeaveMinutes || "N/A",
        Notes: record.notes || "",
      }));
      const columnConfig = [
        { wch: 15 }, // Employee ID
        { wch: 25 }, // Employee Name
        { wch: 20 }, // Department
        { wch: 20 }, // Designation
        { wch: 12 }, // Date
        { wch: 10 }, // Day
        { wch: 15 }, // Status
        { wch: 12 }, // Check In
        { wch: 12 }, // Check Out
        { wch: 12 }, // Scheduled In
        { wch: 12 }, // Scheduled Out
        { wch: 12 }, // Total Hours
        { wch: 12 }, // Regular Hours
        { wch: 12 }, // Overtime Hours
        { wch: 12 }, // Late Minutes
        { wch: 15 }, // Early Leave Minutes
        { wch: 30 }, // Notes
      ];

      // Generate filename
      const filename = `Attendance_Report_${fromDate.format(
        "YYYY-MM-DD"
      )}_to_${toDate.format("YYYY-MM-DD")}`;

      return NextResponse.json({
        success: true,
        exportData: exportData,
        filename: filename,
        sheetName: "Attendance Records",
        columnConfig: columnConfig,
        total: exportData.length,
        message: "Data ready for export",
      });
    }

    // Regular mode - return data for display (your existing logic)
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await Attendance.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Add limit for regular requests
    pipeline.push({ $limit: 1000 });

    const attendance = await Attendance.aggregate(pipeline);

    // Calculate statistics
    const stats = {};
    const allStatuses = await Attendance.aggregate([
      { $match: query },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    allStatuses.forEach((stat) => {
      stats[stat._id] = stat.count;
    });

    // Regular response format for display
    const responseData = {
      success: true,
      attendance: attendance.map((record) => ({
        _id: record._id,
        empNo: record.empNo,
        name: record.name,
        date: record.date,
        month: record.month,
        year: record.year,
        dayOfWeek: record.dayOfWeek,
        status: record.status,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        totalHours: record.totalHours,
        regularHours: record.regularHours,
        overtimeHours: record.overtimeHours,
        lateMinutes: record.lateMinutes,
        earlyLeaveMinutes: record.earlyLeaveMinutes,
        scheduledIn: record.scheduledIn,
        scheduledOut: record.scheduledOut,
        notes: record.notes,
        employee: {
          _id: record.employee?._id,
          attendanceId: record.employee?.empNo || record.empNo,
          firstName: record.employee?.firstName,
          lastName: record.employee?.lastName,
          fullName: `${record.employee?.firstName || ""} ${
            record.employee?.lastName || ""
          }`.trim(),
          department: record.employee?.department
            ? {
                _id: record.employee.department._id,
                title: record.employee.department.title,
              }
            : null,
          designation: record.employee?.designation
            ? {
                _id: record.employee.designation._id,
                title: record.employee.designation.title,
              }
            : null,
        },
      })),
      total: total,
      stats: stats,
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Export/Preview error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process request: " + error.message,
      },
      { status: 500 }
    );
  }
}
