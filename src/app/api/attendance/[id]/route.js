import dbConnect from "@/lib/db/connection";
import Attendance from "@/models/Attendance";
import Designation from "@/models/Designation";
import { NextResponse } from "next/server";

export async function PUT(req, context) {
  const params = await context.params;
  const { id } = params;
  console.log("params received:", params);

  try {
    const body = await req.json();
    const {
      checkIn,
      checkOut,
      status,
      isManualEditCheckIn,
      isManualEditCheckOut,
    } = body;

    await dbConnect();

    // First, check if the attendance record has manual edits
    const existingRecord = await Attendance.findById(id);
    if (!existingRecord) {
      return NextResponse.json(
        { message: "Attendance record not found" },
        { status: 404 }
      );
    }

    const updated = await Attendance.findByIdAndUpdate(
      id,
      { checkIn, checkOut, status, isManualEditCheckIn, isManualEditCheckOut },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
export async function GET(request, context) {
  try {
    await dbConnect();
    const params = await context.params;
    const { id } = params;

    const record = await Attendance.findById(id)
      .populate("department")
      .populate(
        "employee",
        "firstName lastName email phone avatar designation department location joinDate status"
      )
      .populate({ path: "employee", populate: { path: "designation" } })
      .lean();

    if (!record) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, attendance: record });
  } catch (error) {
    console.error("Attendance detail error:", error);
    return NextResponse.json(
      { error: "Failed to fetch record" },
      { status: 500 }
    );
  }
}
