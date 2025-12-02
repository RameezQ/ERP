import { dbConnect } from "@/lib/dbConnect";
import LeaveBalance from "@/models/LeaveBalance";
import User from "@/models/User";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = searchParams.get("year") || new Date().getFullYear();
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const search = searchParams.get("search") || "";

    // If specific employeeId is provided, use simpler approach
    if (employeeId) {
      const leaveBalance = await LeaveBalance.findOne({
        employee: employeeId,
        year: parseInt(year),
      }).populate("balances.leaveType");

      if (!leaveBalance) {
        return NextResponse.json({
          success: true,
          result: [],
          currentPage: 1,
          totalPages: 0,
          totalRecords: 0,
          hasNextPage: false,
          hasPrevPage: false,
        });
      }

      // Calculate remaining for each balance if not already calculated
      leaveBalance.balances.forEach((balance) => {
        if (
          typeof balance.remaining === "undefined" ||
          balance.remaining === null
        ) {
          balance.remaining = (balance.total || 0) - (balance.used || 0);
        }
      });

      return NextResponse.json({
        success: true,
        result: [leaveBalance],
        currentPage: 1,
        totalPages: 1,
        totalRecords: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });
    }

    // Build query
    let query = {};
    if (employeeId) {
      query.employee = employeeId;
    }
    if (year) {
      query.year = parseInt(year);
    }

    // Build aggregation pipeline
    let pipeline = [
      { $match: query },
      // Populate employee details
      {
        $lookup: {
          from: "users",
          localField: "employee",
          foreignField: "_id",
          as: "employeeDetails",
        },
      },
      {
        $unwind: { path: "$employeeDetails", preserveNullAndEmptyArrays: true },
      },
      // Populate company details
      {
        $lookup: {
          from: "companies",
          localField: "company",
          foreignField: "_id",
          as: "companyDetails",
        },
      },
      {
        $unwind: { path: "$companyDetails", preserveNullAndEmptyArrays: true },
      },
      // Populate leave type details in balances array
      {
        $lookup: {
          from: "leavetypes",
          localField: "balances.leaveType",
          foreignField: "_id",
          as: "leaveTypeDetails",
        },
      },
      // Transform balances to include leave type details
      {
        $addFields: {
          balances: {
            $map: {
              input: "$balances",
              as: "balance",
              in: {
                $mergeObjects: [
                  "$$balance",
                  {
                    leaveType: {
                      $arrayElemAt: [
                        {
                          $filter: {
                            input: "$leaveTypeDetails",
                            cond: {
                              $eq: ["$$this._id", "$$balance.leaveType"],
                            },
                          },
                        },
                        0,
                      ],
                    },
                  },
                ],
              },
            },
          },
        },
      },
      // Remove the temporary leaveTypeDetails field
      {
        $unset: "leaveTypeDetails",
      },
    ];

    // Add search filter if provided
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "employeeDetails.firstName": { $regex: search, $options: "i" } },
            { "employeeDetails.lastName": { $regex: search, $options: "i" } },
            { "employeeDetails.employeeId": { $regex: search, $options: "i" } },
            { "companyDetails.name": { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Add sorting
    pipeline.push({
      $sort: { year: -1, "employeeDetails.firstName": 1 },
    });

    // Get total count
    const countPipeline = [...pipeline, { $count: "total" }];
    const totalResult = await LeaveBalance.aggregate(countPipeline);
    const totalRecords = totalResult.length > 0 ? totalResult[0].total : 0;
    const totalPages = Math.ceil(totalRecords / limit);

    // Add pagination
    const skip = (page - 1) * limit;
    pipeline.push({ $skip: skip }, { $limit: limit });

    // Execute aggregation
    const balances = await LeaveBalance.aggregate(pipeline);

    return NextResponse.json({
      success: true,
      result: balances,
      currentPage: page,
      totalPages,
      totalRecords,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (error) {
    console.error("Error fetching leave balances:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await dbConnect();

    const body = await req.json();
    const { employeeId, year, balances, company, department, designation } =
      body;

    if (!employeeId) {
      return NextResponse.json(
        { success: false, message: "Employee ID is required" },
        { status: 400 }
      );
    }

    // Check if employee exists
    const employee = await User.findById(employeeId);
    if (!employee) {
      return NextResponse.json(
        { success: false, message: "Employee not found" },
        { status: 404 }
      );
    }

    const currentYear = year || new Date().getFullYear();

    // Check if balance already exists
    let leaveBalance = await LeaveBalance.findOne({
      employee: employeeId,
      year: currentYear,
    });

    if (leaveBalance) {
      // Update existing balance
      if (balances) {
        Object.keys(balances).forEach((type) => {
          if (leaveBalance.balances[type]) {
            leaveBalance.balances[type] = {
              ...leaveBalance.balances[type],
              ...balances[type],
            };
            // Recalculate remaining
            leaveBalance.balances[type].remaining =
              leaveBalance.balances[type].total -
              leaveBalance.balances[type].used;
          }
        });
      }

      leaveBalance.company = company || employee.company;
      leaveBalance.department = department || employee.department;
      leaveBalance.designation = designation || employee.designation;
      leaveBalance.isCustom = true;
      leaveBalance.lastUpdated = new Date();

      await leaveBalance.save();
    } else {
      // Create new balance
      leaveBalance = new LeaveBalance({
        employee: employeeId,
        year: currentYear,
        company: company || employee.company,
        department: department || employee.department,
        designation: designation || employee.designation,
        isCustom: balances ? true : false,
      });

      if (balances) {
        Object.keys(balances).forEach((type) => {
          if (leaveBalance.balances[type]) {
            leaveBalance.balances[type] = {
              ...leaveBalance.balances[type],
              ...balances[type],
            };
            // Recalculate remaining
            leaveBalance.balances[type].remaining =
              leaveBalance.balances[type].total -
              leaveBalance.balances[type].used;
          }
        });
      }

      await leaveBalance.save();
    }

    return NextResponse.json({
      success: true,
      message: "Leave balance saved successfully",
      leaveBalance,
    });
  } catch (error) {
    console.error("Error saving leave balance:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    await dbConnect();

    const body = await req.json();
    const { id, balances } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Leave balance ID is required" },
        { status: 400 }
      );
    }

    const leaveBalance = await LeaveBalance.findById(id);
    if (!leaveBalance) {
      return NextResponse.json(
        { success: false, message: "Leave balance not found" },
        { status: 404 }
      );
    }

    // Update balances
    if (balances) {
      Object.keys(balances).forEach((type) => {
        if (leaveBalance.balances[type]) {
          leaveBalance.balances[type] = {
            ...leaveBalance.balances[type],
            ...balances[type],
          };
          // Recalculate remaining
          leaveBalance.balances[type].remaining =
            leaveBalance.balances[type].total -
            leaveBalance.balances[type].used;
        }
      });
    }

    leaveBalance.isCustom = true;
    leaveBalance.lastUpdated = new Date();
    await leaveBalance.save();

    return NextResponse.json({
      success: true,
      message: "Leave balance updated successfully",
      leaveBalance,
    });
  } catch (error) {
    console.error("Error updating leave balance:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Leave balance ID is required" },
        { status: 400 }
      );
    }

    const leaveBalance = await LeaveBalance.findByIdAndDelete(id);
    if (!leaveBalance) {
      return NextResponse.json(
        { success: false, message: "Leave balance not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Leave balance deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting leave balance:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
