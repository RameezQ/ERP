// app/api/user-company-roles/[id]/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";

import UserCompanyRole from "@/models/UserCompanyRole";
import Role from "@/models/Role";
import Permission from "@/models/Permission";
import Company from "@/models/Company";
import Department from "@/models/Department";
import Designation from "@/models/Designation";
import User from "@/models/User";

export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;
    const userCompanyRole = await UserCompanyRole.findById(id)
      .populate({
        path: "roleId",
        populate: { path: "permissions" },
      })
      .populate("companyId", "companyName email logo")
      .populate("department", "name")
      .populate("designation", "name")
      .populate("customPermissions")
      .populate("deniedPermissions")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!userCompanyRole) {
      return NextResponse.json(
        { error: "User company role not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: userCompanyRole,
    });
  } catch (error) {
    console.error("Error fetching user company role:", error);
    return NextResponse.json(
      { error: "Failed to fetch user company role" },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();
    const {
      roleId,
      department,
      designation,
      employeeId,
      isPrimary,
      accessLevel,
      customPermissions,
      deniedPermissions,
      isActive,
    } = body;

    const { id } = await params;
    const userCompanyRole = await UserCompanyRole.findById(id);
    if (!userCompanyRole) {
      return NextResponse.json(
        { error: "User company role not found" },
        { status: 404 }
      );
    }

    // Update fields
    if (roleId) userCompanyRole.roleId = roleId;
    if (department !== undefined) userCompanyRole.department = department;
    if (designation !== undefined) userCompanyRole.designation = designation;
    if (employeeId !== undefined) userCompanyRole.employeeId = employeeId;
    if (isPrimary !== undefined) userCompanyRole.isPrimary = isPrimary;
    if (accessLevel) userCompanyRole.accessLevel = accessLevel;
    if (customPermissions !== undefined)
      userCompanyRole.customPermissions = customPermissions;
    if (deniedPermissions !== undefined)
      userCompanyRole.deniedPermissions = deniedPermissions;
    if (isActive !== undefined) userCompanyRole.isActive = isActive;

    userCompanyRole.updatedBy = session.user.id;

    await userCompanyRole.save();

    // Populate and return updated role
    const updatedRole = await UserCompanyRole.findById(userCompanyRole._id)
      .populate({
        path: "roleId",
        populate: { path: "permissions" },
      })
      .populate("companyId", "companyName email")
      .populate("department", "name")
      // .populate("designation", "name")
      .populate("customPermissions")
      .populate("deniedPermissions");
    // .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      data: updatedRole,
      message: "User company role updated successfully",
    });
  } catch (error) {
    console.error("Error updating user company role:", error);
    return NextResponse.json(
      { error: "Failed to update user company role" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;
    const userCompanyRole = await UserCompanyRole.findById(id);
    if (!userCompanyRole) {
      return NextResponse.json(
        { error: "User company role not found" },
        { status: 404 }
      );
    }

    await UserCompanyRole.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "User company role deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting user company role:", error);
    return NextResponse.json(
      { error: "Failed to delete user company role" },
      { status: 500 }
    );
  }
}
