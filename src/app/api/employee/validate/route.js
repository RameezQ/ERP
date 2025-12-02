import { NextResponse } from "next/server";
import Employee from "@/models/User";
import { dbConnect } from "@/lib/dbConnect";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const attendanceId = searchParams.get("id");

    if (!attendanceId) {
      return NextResponse.json(
        { error: "Attendance ID is required" },
        { status: 400 }
      );
    }

    const exists = await Employee.exists({
      attendanceId: attendanceId,
      removed: false,
    });

    return NextResponse.json({
      success: true,
      result: !exists,
      message: exists
        ? "Attendance ID already exists"
        : "Attendance ID is available",
    });
  } catch (error) {
    console.error("Company API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
