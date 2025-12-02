import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Role from "@/models/Role";
import Permission from "@/models/Permission";

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const includePermissions =
      searchParams.get("includePermissions") === "true";

    let query = Role.find({ isActive: true });
    if (includePermissions) query = query.populate("permissions");

    const roles = await query.sort({ isSystem: -1, displayName: 1 });

    return NextResponse.json({
      success: true,
      data: roles,
      total: roles.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch roles" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const body = await request.json();
    const { name, displayName, permissions = [] } = body;

    const existingRole = await Role.findOne({ name });
    if (existingRole) {
      return NextResponse.json(
        { error: "Role already exists" },
        { status: 400 }
      );
    }

    const role = await Role.create({
      name,
      displayName,
      permissions,
      isSystem: false,
    });

    const populatedRole = await Role.findById(role._id).populate("permissions");

    return NextResponse.json(
      {
        success: true,
        data: populatedRole,
        message: "Role created",
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create role" },
      { status: 500 }
    );
  }
}
