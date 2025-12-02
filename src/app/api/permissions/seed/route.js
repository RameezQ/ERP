// app/api/permissions/seed/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

import Permission from "@/models/Permission";
import Role from "@/models/Role";
import { dbConnect } from "@/lib/dbConnect";

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 401 }
      );
    }

    await dbConnect();

    // Seed permissions first
    await Permission.seedDefaultPermissions(session.user.id);

    // Then seed roles
    const permissions = await Permission.find({});
    await Role.seedDefaultRoles(session.user.id, permissions);

    // Get the created data
    const roles = await Role.find({}).populate("permissions");
    const permissionsCount = await Permission.countDocuments({});

    return NextResponse.json({
      success: true,
      message: "Permissions and roles seeded successfully",
      data: {
        permissions: permissionsCount,
        roles: roles.length,
        rolesData: roles,
      },
    });
  } catch (error) {
    console.error("Error seeding permissions:", error);
    return NextResponse.json(
      { error: "Failed to seed permissions and roles" },
      { status: 500 }
    );
  }
}
