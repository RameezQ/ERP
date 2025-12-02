import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import UserCompanyRole from "@/models/UserCompanyRole";
import Role from "@/models/Role";
import Permission from "@/models/Permission";
import Company from "@/models/Company";
import Department from "@/models/Department";

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const userIdFromQuery = searchParams.get("userId");
    const companyId = searchParams.get("companyId");

    // Use userId from query params or session
    const userId = userIdFromQuery || session.user.id;

    console.log(
      "🔍 GET user-company-roles - userId:",
      userId,
      "companyId:",
      companyId,
      "sessionUserId:",
      session.user.id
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

    // If user is system admin, return ALL companies
    if (isSystemAdmin) {
      console.log("🔑 System admin - returning all companies");

      const allCompanies = await Company.find({ removed: { $ne: true } })
        .select("companyName email logo brandColor")
        .sort({ companyName: 1 });

      console.log("✅ Found companies for system admin:", allCompanies.length);

      // Transform companies to match UserCompanyRole structure
      const transformedData = allCompanies.map((company, index) => ({
        _id: company._id,
        userId: userId,
        companyId: company,
        roleId: null,
        isSystemAdmin: true,
        isPrimary: index === 0, // Make first one primary by default
        isActive: true,
        accessLevel: "system",
      }));

      return NextResponse.json({
        success: true,
        data: transformedData,
        total: transformedData.length,
        isSystemAdmin: true,
      });
    }

    const query = { userId, isActive: true };
    if (companyId) query.companyId = companyId;

    const userCompanyRoles = await UserCompanyRole.find(query)
      .populate({
        path: "roleId",
        populate: { path: "permissions" },
      })
      .populate("companyId", "companyName email logo brandColor")
      .populate("department", "title name")
      .sort({ isPrimary: -1 });

    console.log("✅ Found UserCompanyRoles:", userCompanyRoles.length);

    return NextResponse.json({
      success: true,
      data: userCompanyRoles,
      total: userCompanyRoles.length,
    });
  } catch (error) {
    console.error("❌ Error fetching user company roles:", error);
    return NextResponse.json(
      { error: "Failed to fetch user company roles", details: error.message },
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

    console.log("📝 POST user-company-roles body:", body);

    const {
      userId,
      companyId,
      roleId,
      department,
      employeeId,
      accessLevel = "company",
      isPrimary = false,
      isActive = true,
      customPermissions = [],
      deniedPermissions = [],
    } = body;

    // Validate required fields
    if (!userId || !companyId || !roleId) {
      return NextResponse.json(
        { error: "Missing required fields: userId, companyId, roleId" },
        { status: 400 }
      );
    }

    const existingRole = await UserCompanyRole.findOne({ userId, companyId });
    if (existingRole) {
      return NextResponse.json(
        { error: "User already has a role in this company" },
        { status: 400 }
      );
    }

    const userCompanyRoleData = {
      userId,
      companyId,
      roleId,
      accessLevel,
      isPrimary,
      isActive,
      customPermissions,
      deniedPermissions,
      assignedBy: session.user.id, // Add the user who is creating the assignment
      createdBy: session.user.id, // Required field
    };

    // Add optional fields if provided
    if (department) userCompanyRoleData.department = department;
    if (employeeId) userCompanyRoleData.employeeId = employeeId;

    console.log("🚀 Creating UserCompanyRole with data:", userCompanyRoleData);

    // Debug: Check the exact accessLevel value and type
    console.log("🔍 AccessLevel debug:", {
      value: accessLevel,
      type: typeof accessLevel,
      length: accessLevel?.length,
    });

    // Create the user company role (enum validation temporarily disabled in model)
    const userCompanyRole = await UserCompanyRole.create(userCompanyRoleData);

    const populated = await UserCompanyRole.findById(userCompanyRole._id)
      .populate({ path: "roleId", populate: { path: "permissions" } })
      .populate("companyId", "companyName email logo")
      .populate("department", "title name");

    console.log("✅ Created UserCompanyRole:", populated);

    return NextResponse.json(
      {
        success: true,
        data: populated,
        message: "User role assignment created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Error creating user company role:", error);
    return NextResponse.json(
      { error: "Failed to create user company role", details: error.message },
      { status: 500 }
    );
  }
}
