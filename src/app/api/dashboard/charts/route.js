// app/api/dashboard/charts/route.js
import { NextResponse } from "next/server";
import { auth } from "../../../../../auth.js";
import dbConnect from "@/lib/db/connection";
import Employee from "@/models/User";
import { hasPermission } from "@/lib/auth/permissions";

export async function GET(request) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session.user, "dashboard:read")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "7d";

    await dbConnect();

    // Calculate date range based on period
    const now = new Date();
    let startDate;

    switch (period) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "1y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get employee growth data
    const employeeGrowth = await Employee.aggregate([
      {
        $match: {
          "companyInfo.startDate": { $gte: startDate },
          isActive: true,
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$companyInfo.startDate" },
            month: { $month: "$companyInfo.startDate" },
            day: { $dayOfMonth: "$companyInfo.startDate" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
    ]);

    // Get department distribution
    const departmentDistribution = await Employee.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: "departments",
          localField: "department",
          foreignField: "_id",
          as: "dept",
        },
      },
      { $unwind: "$dept" },
      {
        $group: {
          _id: "$dept.name",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // Get age distribution
    const ageDistribution = await Employee.aggregate([
      {
        $match: {
          isActive: true,
          "personalInfo.dateOfBirth": { $exists: true },
        },
      },
      {
        $addFields: {
          age: {
            $floor: {
              $divide: [
                { $subtract: [new Date(), "$personalInfo.dateOfBirth"] },
                365.25 * 24 * 60 * 60 * 1000,
              ],
            },
          },
        },
      },
      {
        $bucket: {
          groupBy: "$age",
          boundaries: [18, 25, 30, 35, 40, 45, 50, 55, 60, 100],
          default: "Other",
          output: { count: { $sum: 1 } },
        },
      },
    ]);

    const chartData = {
      employeeGrowth: employeeGrowth.map((item) => ({
        date: new Date(item._id.year, item._id.month - 1, item._id.day),
        count: item.count,
      })),
      departmentDistribution: departmentDistribution.map((item) => ({
        name: item._id,
        value: item.count,
      })),
      ageDistribution: ageDistribution.map((item) => ({
        range:
          typeof item._id === "number"
            ? `${item._id}-${item._id + 4}`
            : item._id,
        count: item.count,
      })),
    };

    return NextResponse.json({ success: true, data: chartData });
  } catch (error) {
    console.error("Dashboard Charts API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
