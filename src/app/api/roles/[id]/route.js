// app/api/roles/[id]/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";

import Role from "@/models/Role";
import Permission from "@/models/Permission";

export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { id } = await params;
    const role = await Role.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .populate("permissions");

    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: role,
    });
  } catch (error) {
    console.error("Error fetching role:", error);
    return NextResponse.json(
      { error: "Failed to fetch role" },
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
    const { displayName, description, permissions, isActive } = body;

    const { id } = await params;
    const role = await Role.findById(id);
    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    // Check if it's a system role and prevent deletion
    if (role.isSystem && isActive === false) {
      return NextResponse.json(
        { error: "Cannot deactivate system roles" },
        { status: 400 }
      );
    }

    // Validate permissions if provided
    if (permissions && permissions.length > 0) {
      const validPermissions = await Permission.find({
        _id: { $in: permissions },
        isActive: true,
      });

      if (validPermissions.length !== permissions.length) {
        return NextResponse.json(
          { error: "Some permissions are invalid" },
          { status: 400 }
        );
      }
    }

    // Update role
    role.displayName = displayName || role.displayName;
    role.description =
      description !== undefined ? description : role.description;
    role.permissions =
      permissions !== undefined ? permissions : role.permissions;
    role.isActive = isActive !== undefined ? isActive : role.isActive;
    role.updatedBy = session.user.id;
    role.createdBy = role.createdBy ? role.createdBy : session.user.id;

    await role.save();

    const updatedRole = await Role.findById(role._id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .populate("permissions");

    return NextResponse.json({
      success: true,
      data: updatedRole,
      message: "Role updated successfully",
    });
  } catch (error) {
    console.error("Error updating role:", error);
    return NextResponse.json(
      { error: "Failed to update role" },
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
    const role = await Role.findById(id);
    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    // Check if it's a system role
    if (role.isSystem) {
      return NextResponse.json(
        { error: "Cannot delete system roles" },
        { status: 400 }
      );
    }

    await Role.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "Role deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting role:", error);
    return NextResponse.json(
      { error: "Failed to delete role" },
      { status: 500 }
    );
  }
}
