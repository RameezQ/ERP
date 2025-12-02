import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect.js";
import Employee from "@/models/User.js";

export async function GET() {
  try {
    await dbConnect();

    const stats = await Employee.aggregate([
      {
        $facet: {
          totalEmployees: [{ $count: "count" }],
          activeEmployees: [
            { $match: { status: "active" } },
            { $count: "count" },
          ],
          recentJoinings: [
            {
              $match: {
                "companyInfo.joiningDate": {
                  $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                },
              },
            },
            { $count: "count" },
          ],
        },
      },
    ]);

    const result = {
      totalEmployees: stats[0]?.totalEmployees[0]?.count || 0,
      activeEmployees: stats[0]?.activeEmployees[0]?.count || 0,
      totalUsers: stats[0]?.activeEmployees[0]?.count || 0, // Using active employees as users for now
      recentJoinings: stats[0]?.recentJoinings[0]?.count || 0,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json({
      totalEmployees: 0,
      activeEmployees: 0,
      totalUsers: 0,
      recentJoinings: 0,
    });
  }
}
