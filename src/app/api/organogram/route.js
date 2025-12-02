import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import UserCompanyRole from "@/models/UserCompanyRole";
import Company from "@/models/Company";
import Designation from "@/models/Designation";
import Department from "@/models/Department";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { success: false, message: "Company ID is required" },
        { status: 400 }
      );
    }

    // First, find all users associated with the company through UserCompanyRole
    const userCompanyRoles = await UserCompanyRole.find({
      //   companyId: companyId,
      isActive: true,
    }).select("userId");

    const userIds = userCompanyRoles.map((role) => role.userId);

    // Fetch all users for the company with populated reportsTo data
    const employees = await User.find({
      //   _id: { $in: userIds },
      removed: { $ne: true },
      isSystem: { $ne: true },
    })
      .populate({
        path: "reportsTo",
        select: "fullName firstName lastName email department designation",
      })
      .populate({
        path: "company",
        select: "name",
      })
      .populate({
        path: "department",
        select: "name",
      })
      .populate({
        path: "designation",
        select: "name title",
      })
      .select(
        "fullName firstName lastName email department designation reportsTo company avatar name"
      )
      .lean();

    // Build hierarchical structure
    const buildHierarchy = (employees) => {
      const employeeMap = new Map();
      const roots = [];

      // Create employee map
      employees.forEach((emp) => {
        employeeMap.set(emp._id.toString(), {
          ...emp,
          children: [],
        });
      });

      // Build hierarchy
      employees.forEach((emp) => {
        if (emp.reportsTo && emp.reportsTo.length > 0) {
          // If employee has a supervisor in the same company
          const supervisorId = emp.reportsTo[0]._id?.toString();
          const supervisor = employeeMap.get(supervisorId);

          if (supervisor) {
            supervisor.children.push(employeeMap.get(emp._id.toString()));
          } else {
            // Supervisor not in this company, treat as root
            roots.push(employeeMap.get(emp._id.toString()));
          }
        } else {
          // No supervisor, this is a root employee
          roots.push(employeeMap.get(emp._id.toString()));
        }
      });

      return roots;
    };

    const hierarchy = buildHierarchy(employees);

    return NextResponse.json({
      success: true,
      data: {
        hierarchy,
        totalEmployees: employees.length,
      },
    });
  } catch (error) {
    console.error("Error fetching organogram:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch organogram data",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
