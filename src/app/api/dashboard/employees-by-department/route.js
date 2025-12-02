import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect.js";
import Employee from "@/models/User.js";

export async function GET() {
  try {
    await dbConnect();

    const employeesByDepartment = await Employee.aggregate([
      { $match: { status: "active" } },
      {
        $group: {
          _id: "$companyInfo.department",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const result = employeesByDepartment.map((dept) => ({
      department: dept._id || "Unassigned",
      count: dept.count,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Dashboard employees by department error:", error);
    return NextResponse.json([]);
  }
}
