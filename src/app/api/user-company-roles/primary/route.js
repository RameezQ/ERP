// app/api/user-company-roles/primary/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";

import UserCompanyRole from "@/models/UserCompanyRole";
import Company from "@/models/Company";

export async function PUT(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();
    const { userId, companyId } = body;

    console.log("🔍 Debug - Session user:", {
      sessionUserId: session?.user?.id,
      sessionUserEmail: session?.user?.email,
      requestUserId: userId,
      companyId: companyId,
    });

    if (!userId || !companyId) {
      return NextResponse.json(
        { error: "userId and companyId are required" },
        { status: 400 }
      );
    }

    // Check if user has access to this company
    console.log("🔍 Searching for UserCompanyRole with:", {
      userId,
      companyId,
    });

    // First, let's see what UserCompanyRoles exist for this user
    const allUserRoles = await UserCompanyRole.find({ userId }).populate(
      "companyId",
      "companyName"
    );
    console.log(
      "🔍 All roles for user:",
      allUserRoles.map((r) => ({
        id: r._id,
        companyId: r.companyId?._id,
        companyName: r.companyId?.companyName,
        isActive: r.isActive,
      }))
    );

    // Check if user is a system admin
    const User = require("@/models/User").default;
    const user = await User.findById(userId);
    const isSystemAdmin =
      user &&
      (user.isSystem ||
        user.role === "admin" ||
        user.email === "admin@system.com");

    console.log("🔍 User admin status:", {
      isSystemAdmin,
      userRole: user?.role,
      userEmail: user?.email,
    });

    // If user is system admin, allow full access without saving UserCompanyRole
    if (isSystemAdmin) {
      console.log(
        "🔑 System admin access - allowing primary company setting without role creation"
      );

      // Just update the user's default company field
      console.log("� Updating user's default company field...");
      await User.findByIdAndUpdate(userId, {
        company: companyId, // Set the default company
        updatedBy: session.user.id,
      });

      console.log("✅ Updated user's default company to:", companyId);

      // Get company details for response
      const company = await Company.findById(companyId).select(
        "companyName email logo brandColor"
      );

      return NextResponse.json({
        success: true,
        data: {
          userId,
          companyId: company,
          isPrimary: true,
          isSystemAdmin: true,
        },
        message: "Primary company updated successfully (System Admin)",
      });
    }

    const userCompanyRole = await UserCompanyRole.findOne({
      userId,
      companyId,
      isActive: true,
    });

    console.log("🔍 Found userCompanyRole:", userCompanyRole ? "YES" : "NO");

    // If user is system admin but no explicit role exists, allow the operation
    if (!userCompanyRole && isSystemAdmin) {
      console.log("🔑 System admin access - allowing primary company setting");
      // For system admins, we'll create a UserCompanyRole if it doesn't exist
      const newUserCompanyRole = new UserCompanyRole({
        userId,
        companyId,
        roleId: null, // System admin doesn't need explicit role
        isActive: true,
        isPrimary: false,
        assignedBy: session.user.id,
      });
      await newUserCompanyRole.save();
      console.log("✅ Created UserCompanyRole for system admin");
    } else if (!userCompanyRole) {
      return NextResponse.json(
        { error: "User does not have access to this company" },
        { status: 404 }
      );
    }

    // Set as primary company
    await UserCompanyRole.setPrimaryCompany(userId, companyId, session.user.id);

    // Also update the user's default company field
    console.log("🔄 Updating user's default company field...");
    await User.findByIdAndUpdate(userId, {
      company: companyId, // Set the default company
      updatedBy: session.user.id,
      
    });

    console.log("✅ Updated user's default company to:", companyId);

    // Get updated primary company
    const primaryCompany = await UserCompanyRole.findOne({
      userId,
      companyId,
      isPrimary: true,
    }).populate("companyId", "companyName email logo brandColor");

    return NextResponse.json({
      success: true,
      data: primaryCompany,
      message: "Primary company updated successfully",
    });
  } catch (error) {
    console.error("Error setting primary company:", error);
    return NextResponse.json(
      { error: "Failed to set primary company" },
      { status: 500 }
    );
  }
}
