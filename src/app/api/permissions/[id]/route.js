// app/api/permissions/[id]/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";

import Permission from "@/models/Permission";

export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const permission = await Permission.findById(params.id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!permission) {
      return NextResponse.json(
        { error: "Permission not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: permission,
    });
  } catch (error) {
    console.error("Error fetching permission:", error);
    return NextResponse.json(
      { error: "Failed to fetch permission" },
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
    const { displayName, description, isActive } = body;

    const permission = await Permission.findById(params.id);
    if (!permission) {
      return NextResponse.json(
        { error: "Permission not found" },
        { status: 404 }
      );
    }

    // Update permission
    permission.displayName = displayName || permission.displayName;
    permission.description =
      description !== undefined ? description : permission.description;
    permission.isActive =
      isActive !== undefined ? isActive : permission.isActive;
    permission.updatedBy = session.user.id;

    await permission.save();

    const updatedPermission = await Permission.findById(permission._id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      data: updatedPermission,
      message: "Permission updated successfully",
    });
  } catch (error) {
    console.error("Error updating permission:", error);
    return NextResponse.json(
      { error: "Failed to update permission" },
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

    const permission = await Permission.findById(params.id);
    if (!permission) {
      return NextResponse.json(
        { error: "Permission not found" },
        { status: 404 }
      );
    }

    await Permission.findByIdAndDelete(params.id);

    return NextResponse.json({
      success: true,
      message: "Permission deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting permission:", error);
    return NextResponse.json(
      { error: "Failed to delete permission" },
      { status: 500 }
    );
  }
}
