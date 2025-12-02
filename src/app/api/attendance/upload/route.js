import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import Employee from "@/models/User";
import * as XLSX from "xlsx";
import moment from "moment";

export async function POST(request) {
  try {
    await dbConnect();

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file uploaded" },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.ms-excel", // .xls
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid file type. Please upload .xlsx or .xls files only.",
        },
        { status: 400 }
      );
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: "File too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse Excel file
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);

    if (!data || data.length === 0) {
      return NextResponse.json(
        { success: false, error: "No data found in the Excel file" },
        { status: 400 }
      );
    }

    // Validate required fields
    const requiredFields = [
      "empNo",
      "name",
      "date",
      "checkIn",
      "checkOut",
      "status",
    ];
    const missingFields = [];

    // Check if all required fields exist in the first row
    const firstRow = data[0];
    requiredFields.forEach((field) => {
      if (!(field in firstRow)) {
        missingFields.push(field);
      }
    });

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Missing required columns: ${missingFields.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Process and validate data
    const results = {
      total: 0,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      errorDetails: [],
    };

    const validStatuses = [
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

    // Get all employees for validation
    const employees = await Employee.find(
      {},
      "empNo firstName lastName company department"
    ).lean();
    const employeeMap = new Map(employees.map((emp) => [emp.empNo, emp]));

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2; // Excel rows start from 2 (1 is header)

      try {
        // Validate required fields
        const validationErrors = [];

        if (!row.empNo) validationErrors.push("empNo is required");
        if (!row.name) validationErrors.push("name is required");
        if (!row.date) validationErrors.push("date is required");
        if (!row.status) validationErrors.push("status is required");

        // Validate employee exists
        const employee = employeeMap.get(String(row.empNo));
        if (!employee) {
          validationErrors.push(`Employee with empNo ${row.empNo} not found`);
        }

        // Validate date format
        const dateValue = moment(row.date);
        if (!dateValue.isValid()) {
          validationErrors.push("Invalid date format");
        }

        // Validate status
        if (row.status && !validStatuses.includes(row.status)) {
          validationErrors.push(
            `Invalid status: ${
              row.status
            }. Allowed values: ${validStatuses.join(", ")}`
          );
        }

        // Validate time formats (if not '--')
        if (row.checkIn && row.checkIn !== "--") {
          const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
          if (!timeRegex.test(row.checkIn)) {
            validationErrors.push("Invalid checkIn time format (use HH:MM)");
          }
        }

        if (row.checkOut && row.checkOut !== "--") {
          const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
          if (!timeRegex.test(row.checkOut)) {
            validationErrors.push("Invalid checkOut time format (use HH:MM)");
          }
        }

        if (validationErrors.length > 0) {
          results.errors++;
          results.errorDetails.push({
            row: rowNumber,
            error: validationErrors.join(", "),
          });
          continue;
        }

        // Prepare attendance data
        const attendanceData = {
          employee: employee._id,
          empNo: String(row.empNo),
          name: row.name,
          date: dateValue.toDate(),
          month: dateValue.month() + 1,
          year: dateValue.year(),
          dayOfWeek: dateValue.format("dddd"),
          checkIn: row.checkIn || "--",
          checkOut: row.checkOut || "--",
          status: row.status,
          company: employee.company,
          department: employee.department,
          scheduledIn: row.scheduledIn || "09:00",
          scheduledOut: row.scheduledOut || "17:00",
          totalHours: row.totalHours || 0,
          regularHours: row.regularHours || 0,
          overtimeHours: row.overtimeHours || 0,
          lateMinutes: row.lateMinutes || 0,
          earlyLeaveMinutes: row.earlyLeaveMinutes || 0,
        };

        // Check if attendance record already exists
        const existingRecord = await Attendance.findOne({
          empNo: String(row.empNo),
          date: dateValue.toDate(),
        });

        if (existingRecord) {
          // Check for manual edits before updating
          if (
            existingRecord.isManualEditCheckIn ||
            existingRecord.isManualEditCheckOut
          ) {
            console.log(
              `⚠️ Skipping upload update for employee ${
                row.empNo
              } on ${dateValue.format("YYYY-MM-DD")} - manual edits detected`
            );
            results.skipped = (results.skipped || 0) + 1;
            results.errorDetails.push({
              row: rowNumber,
              error: "Skipped: Attendance record has manual edits",
              empNo: row.empNo,
              date: dateValue.format("YYYY-MM-DD"),
            });
          } else {
            // Update existing record
            await Attendance.findByIdAndUpdate(
              existingRecord._id,
              attendanceData
            );
            results.updated++;
          }
        } else {
          // Create new record
          await Attendance.create(attendanceData);
          results.created++;
        }

        results.total++;
      } catch (error) {
        console.error(`Error processing row ${rowNumber}:`, error);
        results.errors++;
        results.errorDetails.push({
          row: rowNumber,
          error: error.message || "Unknown error occurred",
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Upload completed. Processed ${results.total} records.`,
      result: results,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Upload failed: " + error.message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Attendance upload API - POST method only",
    supportedFormats: [".xlsx", ".xls"],
    maxFileSize: "10MB",
    requiredFields: ["empNo", "name", "date", "checkIn", "checkOut", "status"],
    optionalFields: [
      "totalHours",
      "overtimeHours",
      "lateMinutes",
      "earlyLeaveMinutes",
      "scheduledIn",
      "scheduledOut",
    ],
  });
}
