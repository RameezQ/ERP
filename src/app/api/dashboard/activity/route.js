import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect.js";
import Employee from "@/models/User.js";

export async function GET() {
  try {
    await dbConnect();

    const recentActivity = await Employee.find({ status: "active" })
      .sort({ createdAt: -1 })
      .limit(10)
      .select(
        "personalInfo.firstName personalInfo.lastName companyInfo.department companyInfo.joiningDate createdAt"
      )
      .lean();

    const result = recentActivity.map((emp) => ({
      id: emp._id,
      type: "employee_joined",
      title: `${emp.personalInfo.firstName} ${emp.personalInfo.lastName} joined`,
      description: `New employee in ${emp.companyInfo.department} department`,
      timestamp: emp.createdAt,
      department: emp.companyInfo.department,
      date: emp.companyInfo.joiningDate,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Dashboard activity error:", error);
    return NextResponse.json([]);
  }
}
