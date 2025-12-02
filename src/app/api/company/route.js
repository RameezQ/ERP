import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Company from "@/models/Company";

export async function GET() {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // With new permission system, get user's companies through UserCompanyRole
    const UserCompanyRole = (await import("@/models/UserCompanyRole")).default;

    const userCompanyRoles = await UserCompanyRole.find({
      userId: session.user.id,
      isActive: true,
    }).populate("companyId");

    if (!userCompanyRoles.length) {
      return NextResponse.json(
        { error: "No companies associated with user" },
        { status: 400 }
      );
    }

    // Get primary company or first company
    const primaryRole = userCompanyRoles.find((role) => role.isPrimary);
    const company = primaryRole?.companyId || userCompanyRoles[0]?.companyId;

    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: company,
    });
  } catch (error) {
    console.error("Company API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
