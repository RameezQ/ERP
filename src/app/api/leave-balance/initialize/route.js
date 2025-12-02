import { dbConnect } from "@/lib/dbConnect";
import LeaveBalance from "@/models/LeaveBalance";
import LeaveType from "@/models/LeaveType";
import User from "@/models/User";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    await dbConnect();

    const { companyId, year, forceRecreate = false } = await req.json();

    const currentYear = year || new Date().getFullYear();

    console.log(
      `🔄 Initializing leave balances for company: ${companyId}, year: ${currentYear}`
    );

    // Get all employees for the company
    const employees = await User.find({
      company: companyId,
      removed: false,
    }).select(
      "_id firstName lastName employeeId company department designation"
    );

    if (!employees.length) {
      return NextResponse.json(
        {
          success: false,
          message: "No employees found for this company",
        },
        { status: 404 }
      );
    }

    // Get all leave types for the company
    const leaveTypes = await LeaveType.find({
      company: companyId,
      removed: false,
    });

    if (!leaveTypes.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No leave types found for this company. Please create leave types first.",
        },
        { status: 404 }
      );
    }

    console.log(
      `📊 Found ${employees.length} employees and ${leaveTypes.length} leave types`
    );

    let createdCount = 0;
    let updatedCount = 0;
    let errors = [];

    for (const employee of employees) {
      try {
        // Check if balance already exists
        let existingBalance = await LeaveBalance.findOne({
          employee: employee._id,
          year: currentYear,
        });

        if (existingBalance && !forceRecreate) {
          console.log(
            `⚠️  Balance already exists for ${employee.firstName} ${employee.lastName}`
          );
          continue;
        }

        if (existingBalance && forceRecreate) {
          // Delete existing and recreate
          await LeaveBalance.deleteOne({ _id: existingBalance._id });
          console.log(
            `🗑️  Deleted existing balance for ${employee.firstName} ${employee.lastName}`
          );
        }

        // Create balance entries for each leave type
        const balanceEntries = leaveTypes.map((leaveType) => ({
          leaveType: leaveType._id,
          total: leaveType.totalDays || 0,
          used: 0,
          remaining: leaveType.totalDays || 0,
          carryover: 0,
        }));

        // Create new balance record
        const newBalance = new LeaveBalance({
          employee: employee._id,
          year: currentYear,
          company: employee.company,
          department: employee.department,
          designation: employee.designation,
          balances: balanceEntries,
        });

        await newBalance.save();
        createdCount++;
        console.log(
          `✅ Created balance for ${employee.firstName} ${employee.lastName} with ${balanceEntries.length} leave types`
        );
      } catch (error) {
        console.error(
          `❌ Error creating balance for ${employee.firstName} ${employee.lastName}:`,
          error
        );
        errors.push({
          employee: `${employee.firstName} ${employee.lastName}`,
          error: error.message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Leave balances initialized successfully`,
      summary: {
        totalEmployees: employees.length,
        created: createdCount,
        updated: updatedCount,
        errors: errors.length,
        leaveTypesCount: leaveTypes.length,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("❌ Error initializing leave balances:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
