// app/api/dashboard/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db/connection";
import Employee from "@/models/User";
import User from "@/models/User";
import Department from "@/models/Department";

export async function GET(request) {
  try {
    await dbConnect();

    // Get dashboard statistics
    const [
      totalEmployees,
      activeEmployees,
      totalUsers,
      recentJoinings,
      employeesByDepartment,
      recentActivity,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: "active" }),
      User.countDocuments({ isActive: true }),
      Employee.countDocuments({
        "companyInfo.joiningDate": {
          $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        },
      }),
      Employee.aggregate([
        { $match: { status: "active" } },
        {
          $group: {
            _id: "$companyInfo.department",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Employee.find({ status: "active" })
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "personalInfo.firstName personalInfo.lastName companyInfo.department companyInfo.joiningDate createdAt"
        )
        .lean(),
    ]);

    // Transform recent activity
    const transformedActivity = recentActivity.map((emp) => ({
      id: emp._id,
      type: "employee_joined",
      title: `${emp.personalInfo.firstName} ${emp.personalInfo.lastName} joined`,
      description: `New employee in ${emp.companyInfo.department} department`,
      timestamp: emp.createdAt,
      department: emp.companyInfo.department,
    }));

    // Transform departments data
    const transformedDepartments = employeesByDepartment.map((dept) => ({
      department: dept._id || "Unassigned",
      count: dept.count,
    }));

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalEmployees,
          activeEmployees,
          totalUsers,
          recentJoinings,
        },
        employeesByDepartment: transformedDepartments,
        recentActivity: transformedActivity,
      },
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch dashboard data",
      },
      { status: 500 }
    );
  }
}

// POST endpoint for dashboard actions
export async function POST(request) {
  try {
    await dbConnect();

    const { action, data } = await request.json();

    switch (action) {
      case "quick_stats":
        const quickStats = await Employee.aggregate([
          {
            $facet: {
              totalActive: [
                { $match: { status: "active" } },
                { $count: "count" },
              ],
              onLeave: [
                { $match: { status: "on-leave" } },
                { $count: "count" },
              ],
              newHires: [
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

        return NextResponse.json({
          success: true,
          data: {
            active: quickStats[0].totalActive[0]?.count || 0,
            onLeave: quickStats[0].onLeave[0]?.count || 0,
            newHires: quickStats[0].newHires[0]?.count || 0,
          },
        });

      default:
        return NextResponse.json(
          {
            success: false,
            error: "Invalid action",
          },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Dashboard POST error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process dashboard action",
      },
      { status: 500 }
    );
  }
}
