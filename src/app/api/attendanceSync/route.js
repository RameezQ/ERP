import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import Employee from "@/models/User";
import HrSetting from "@/models/hrSetting";

import { syncAttendanceData } from "@/services/attendanceService";

export async function POST(request) {
  await dbConnect();

  try {
    const body = await request.json();
    console.log("📦 Sync request:", body);
    let findEmployees = await Employee.countDocuments({ removed: false });
    let currentSyncBody = {};
    let previousSyncBody = {};

    if (body.type === "today") {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      const todayString = today.toISOString().split("T")[0];
      const yesterdayString = yesterday.toISOString().split("T")[0];

      currentSyncBody = {
        from: `${todayString} 00:00:00`,
        to: `${todayString} 00:00:00`,
        pageSize: findEmployees * 4,
      };

      previousSyncBody = {
        from: `${yesterdayString} 00:00:00`,
        to: `${yesterdayString} 00:00:00`,
        pageSize: findEmployees * 4,
      };
    } else if (body.from && body.to) {
      const previousDate = new Date(body.from);
      previousDate.setDate(previousDate.getDate());
      const prevDateString = previousDate.toISOString().split("T")[0];
      currentSyncBody = {
        from: body.from,
        to: body.from,
        pageSize: findEmployees * 4,
      };

      previousSyncBody = {
        from: `${prevDateString} 00:00:00`,
        to: `${prevDateString} 00:00:00`,
        pageSize: findEmployees * 4,
      };
    } else {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      const todayString = today.toISOString().split("T")[0];
      const yesterdayString = yesterday.toISOString().split("T")[0];

      currentSyncBody = {
        from: `${todayString} 00:00:00`,
        to: `${todayString} 00:00:00`,
        pageSize: findEmployees * 4,
      };

      previousSyncBody = {
        from: `${yesterdayString} 00:00:00`,
        to: `${yesterdayString} 00:00:00`,
        pageSize: findEmployees * 4,
      };
    }

    const [currentResult] = await Promise.all([
      syncAttendanceData(currentSyncBody),
      // syncAttendanceData(previousSyncBody),
    ]);

    return NextResponse.json(
      {
        success: true,
        message:
          "Attendance synchronization completed for both current and previous periods.",
        result: currentResult,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Attendance sync API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to start sync process",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    let syncBody = {};

    if (date) {
      // Sync specific date
      syncBody = {
        from: `${date} 00:00:00`,
        to: `${date} 00:00:00`,
        pageSize: 100,
      };
    } else {
      // Sync today by default
      const today = new Date();
      const dateString = today.toISOString().split("T")[0];
      syncBody = {
        from: `${dateString} 00:00:00`,
        to: `${dateString} 00:00:00`,
        pageSize: 100,
      };
    }

    const result = await syncAttendanceData(syncBody);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Attendance sync error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
