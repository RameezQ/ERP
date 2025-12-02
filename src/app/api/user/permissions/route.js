import { NextResponse } from "next/server";
import { auth } from "../../../../../auth";
import dbConnect from "@/lib/mongodb";
import UserCompanyRole from "@/models/UserCompanyRole";

export async function GET(request) {
  try {
    // Get the session
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Get company ID from query params
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find the user's role in the specified company
    const userCompanyRole = await UserCompanyRole.findOne({
      userId: session.user.id,
      companyId: companyId,
      isActive: true,
    })
      .populate({
        path: "roleId",
        select: "name permissions", // Only get name and permissions
      })
      .lean(); // Use lean for better performance

    if (!userCompanyRole || !userCompanyRole.roleId) {
      return NextResponse.json(
        {
          data: {
            permissions: [],
            isAdmin: false,
            currentRole: null,
          },
        },
        { status: 200 }
      );
    }

    const role = userCompanyRole.roleId;

    // Check if user is admin
    const isAdmin = ["admin", "super_admin"].includes(role.name?.toLowerCase());

    // Extract only permission names/strings (not full objects)
    const permissions =
      role.permissions?.map((perm) => {
        // Handle both string permissions and object permissions
        if (typeof perm === "string") {
          return perm;
        } else if (perm.name) {
          return perm.name;
        } else if (perm.module && perm.action) {
          return `${perm.module}.${perm.action}`;
        }
        return perm;
      }) || [];

    // Return minimal data
    return NextResponse.json({
      success: true,
      data: {
        permissions: permissions.filter(Boolean), 
        isAdmin,
        currentRole: {
          id: role._id,
          name: role.name,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching user permissions:", error);
    return NextResponse.json(
      { error: "Failed to fetch permissions" },
      { status: 500 }
    );
  }
}
