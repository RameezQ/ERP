import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import moment from "moment-timezone";

function parseDate(dateString, timezone = "UTC") {
  if (!dateString) return null;

  try {
    // Handle invalid date strings that might cause parsing errors
    if (typeof dateString !== "string" || dateString.trim() === "") {
      return null;
    }

    // Check for obviously invalid date patterns
    if (dateString.includes("+275760") || dateString.length > 25) {
      console.warn("Invalid date string detected:", dateString);
      return null;
    }

    // Use moment to parse the date with timezone awareness
    const parsedDate = moment.tz(dateString, timezone);

    // Check if valid date and not too far in the future/past
    if (!parsedDate.isValid()) {
      return null;
    }

    const year = parsedDate.year();
    if (year < 1900 || year > 2100) {
      console.warn(
        "Date year out of reasonable range:",
        year,
        "for date string:",
        dateString
      );
      return null;
    }

    return parsedDate.toDate();
  } catch (error) {
    console.error("Date parsing error for:", dateString, error);
    return null;
  }
}

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);

    // --- Pagination ---
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);
    const skip = (page - 1) * pageSize;

    // --- Filters ---
    const search = searchParams.get("search") || "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const status = searchParams.get("status");
    const department = searchParams.get("department");
    const timezone = searchParams.get("timezone") || "UTC";
    const searchFields = searchParams.get("searchFields")
      ? searchParams.get("searchFields").split(",")
      : ["firstName", "lastName"];

    // --- Sorting ---
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? -1 : 1;

    // --- Pipeline start ---
    const pipeline = [];

    // Stage 1: Initial match
    const initialMatch = { removed: false };
    let pipelineForStats = [{ $match: { removed: false } }];
    // Date handling with timezone awareness
    let dateMatch = {};
    const hasDateFilters = from || to;

    if (hasDateFilters) {
      // Use provided date filters
      if (from) {
        const fromDate = parseDate(from, timezone);
        if (fromDate) {
          dateMatch.$gte = fromDate;
        }
      }
      if (to) {
        const toDate = parseDate(to, timezone);
        if (toDate) {
          dateMatch.$lte = toDate;
        }
      }
    } else {
      // Default to current date for stats when no date filters provided
      const currentDate = moment.tz(timezone).startOf("day");
      const endOfDay = moment.tz(timezone).endOf("day");
      dateMatch.$gte = currentDate.toDate();
      dateMatch.$lte = endOfDay.toDate();
    }

    if (Object.keys(dateMatch).length > 0) {
      // Apply date filtering to main query only if explicit date filters were provided
      if (hasDateFilters) {
        initialMatch.date = dateMatch;
      }
      // Always apply date filtering to stats
      pipelineForStats.push({ $match: { date: dateMatch } });
    }

    if (status && status !== "all") {
      initialMatch.status = status;
    }
    pipeline.push({ $match: initialMatch });

    // Stage 2: Lookup employee data (legacy)
    pipeline.push({
      $lookup: {
        from: "users",
        localField: "employee",
        foreignField: "_id",
        as: "employeeInfo",
      },
    });

    // Stage 3: Unwind employee data (allow missing)
    pipeline.push({
      $unwind: { path: "$employeeInfo", preserveNullAndEmptyArrays: true },
    });

    // Stage 3b: Lookup user data by attendanceId (maps from Attendance.empNo)
    pipeline.push({
      $lookup: {
        from: "users",
        let: { empNo: "$empNo" },
        pipeline: [
          { $match: { $expr: { $eq: ["$attendanceId", "$$empNo"] } } },
        ],
        as: "userInfo",
      },
    });
    pipeline.push({
      $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true },
    });

    // Stage 4: Populate department data for employee
    pipeline.push({
      $lookup: {
        from: "departments",
        let: { deptId: "$employeeInfo.department" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$deptId"] } } },
          { $project: { _id: 1, title: 1 } },
        ],
        as: "employeeInfo.department",
      },
    });
    pipeline.push({
      $lookup: {
        from: "designations",
        let: { deptId: "$employeeInfo.designation" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$deptId"] } } },
          { $project: { _id: 1, title: 1 } },
        ],
        as: "employeeInfo.designation",
      },
    });
    pipeline.push({
      $unwind: {
        path: "$employeeInfo.designation",
        preserveNullAndEmptyArrays: true,
      },
    });
    // Stage 5: Unwind department
    pipeline.push({
      $unwind: {
        path: "$employeeInfo.department",
        preserveNullAndEmptyArrays: true,
      },
    });

    // Stage 4b: Populate department and designation for user
    pipeline.push({
      $lookup: {
        from: "departments",
        let: { deptId: "$userInfo.department" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$deptId"] } } },
          { $project: { _id: 1, title: 1 } },
        ],
        as: "userInfo.department",
      },
    });
    pipeline.push({
      $unwind: {
        path: "$userInfo.department",
        preserveNullAndEmptyArrays: true,
      },
    });
    pipeline.push({
      $lookup: {
        from: "designations",
        let: { deptId: "$userInfo.designation" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$deptId"] } } },
          { $project: { _id: 1, title: 1 } },
        ],
        as: "userInfo.designation",
      },
    });
    pipeline.push({
      $unwind: {
        path: "$userInfo.designation",
        preserveNullAndEmptyArrays: true,
      },
    });

    // Stage 6: Filter joined data across employee and user
    const andClauses = [];
    if (department && department !== "all") {
      const deptId = new mongoose.Types.ObjectId(department);
      andClauses.push({
        $or: [
          { "employeeInfo.department._id": deptId },
          { "userInfo.department._id": deptId },
        ],
      });
    }
    if (search && searchFields.length > 0) {
      const orClauses = [];
      for (const field of searchFields) {
        orClauses.push({
          [`employeeInfo.${field}`]: { $regex: search, $options: "i" },
        });
        orClauses.push({
          [`userInfo.${field}`]: { $regex: search, $options: "i" },
        });
      }
      // Also allow matching on fullName/name for users
      orClauses.push({
        "userInfo.fullName": { $regex: search, $options: "i" },
      });
      orClauses.push({ "userInfo.name": { $regex: search, $options: "i" } });
      andClauses.push({ $or: orClauses });
    }
    if (andClauses.length > 0) {
      pipeline.push({
        $match: andClauses.length === 1 ? andClauses[0] : { $and: andClauses },
      });
    }

    // --- Total count ---
    const countPipeline = [...pipeline, { $count: "total" }];
    const totalResult = await Attendance.aggregate(countPipeline);
    const total = totalResult.length > 0 ? totalResult[0].total : 0;

    // --- Stats ---
    const statsPipeline = [
      ...pipelineForStats,
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ];
    const statsResult = await Attendance.aggregate(statsPipeline);
    const stats = statsResult.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    // Calculate total count for all statuses
    const totalStatsCount = Object.values(stats).reduce(
      (sum, count) => sum + count,
      0
    );
    stats.all = totalStatsCount;

    // --- Paginated data ---
    const dataPipeline = [
      ...pipeline,
      { $sort: { [sortBy]: sortOrder } },
      { $skip: skip },
      { $limit: pageSize },
      { $addFields: { employee: "$employeeInfo", user: "$userInfo" } },
      { $project: { employeeInfo: 0, userInfo: 0 } },
    ];
    const attendance = await Attendance.aggregate(dataPipeline);

    return NextResponse.json({
      success: true,
      attendance,
      total,
      stats,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
      searchTerm: search,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
export async function POST(req) {
  await dbConnect();

  const body = await req.json();

  try {
    const existingAttendance = await Attendance.findOne({
      empNo: body.empNo,
      date: new Date(body.date),
      removed: false,
      month: body.month,
      year: body.year,
      dayOfWeek: body.dayOfWeek,
    });

    if (existingAttendance) {
      return Response.json(
        {
          success: false,
          error: `Attendance record already exists for employee ${body.empNo} on ${body.date}`,
        },
        { status: 409 } // 409 Conflict status code
      );
    }

    // If no duplicate found, create the new attendance record
    const created = await Attendance.create(body);

    const newAttendance = await Attendance.findById(created._id);
    return Response.json({
      success: true,
      Attendance: newAttendance,
      message: "Attendance created successfully",
    });
  } catch (error) {
    // Handle MongoDB duplicate key error (if you have unique index)
    if (error.code === 11000) {
      return Response.json(
        {
          success: false,
          error: "Attendance record already exists for this employee and date",
        },
        { status: 409 }
      );
    }

    return Response.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
