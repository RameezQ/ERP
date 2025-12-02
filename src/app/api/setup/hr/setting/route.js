import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import HrSetting from "@/models/hrSetting";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Build query
    const query = { isActive: true };

    if (companyId) {
      query.company = companyId;
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    const settings = await HrSetting.find(query)
      .populate("company", "companyName email")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort(sort)
      .lean();

    return NextResponse.json({
      success: true,
      settings,
      total: settings.length,
    });
  } catch (error) {
    console.error("GET /api/setup/hr/setting error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { companyId } = body;

    if (!companyId) {
      return NextResponse.json(
        { success: false, error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Check if settings already exist
    const existingSettings = await HrSetting.findOne({
      company: companyId,
      isActive: true,
    });

    if (existingSettings) {
      return NextResponse.json(
        { success: false, error: "HR settings already exist for this company" },
        { status: 409 }
      );
    }

    // Create default settings
    const defaultSettings = {
      company: companyId,
      workingHours: {
        standardWorkDay: {
          startTime: "09:00",
          endTime: "18:00",
          totalHours: 8,
          breakTime: 60, // Changed from object to number (minutes)
        },
        weeklySchedule: {
          monday: { isWorkingDay: true, startTime: "09:00", endTime: "18:00" },
          tuesday: { isWorkingDay: true, startTime: "09:00", endTime: "18:00" },
          wednesday: {
            isWorkingDay: true,
            startTime: "09:00",
            endTime: "18:00",
          },
          thursday: {
            isWorkingDay: true,
            startTime: "09:00",
            endTime: "18:00",
          },
          friday: { isWorkingDay: true, startTime: "09:00", endTime: "18:00" },
          saturday: {
            isWorkingDay: false,
            startTime: "09:00",
            endTime: "18:00",
          },
          sunday: { isWorkingDay: false, startTime: "09:00", endTime: "18:00" },
        },
      },
      attendancePolicy: {
        lateGracePeriod: 15,
        halfDayThreshold: 4,
        requireCheckOut: true,
        autoCheckOut: false,
        autoCheckOutTime: "18:00",
      },
      overtime: {
        enabled: false,
        calculation: "hourly",
        rate: 1.5,
        minimumHours: 1,
      },
      breakPolicy: {
        enabled: true,
        duration: 60,
        paid: true,
        flexible: false,
      },
      holidayPolicy: {
        weekends: ["saturday", "sunday"],
        publicHolidays: [],
      },
      advancePolicy: {
        enabled: true,
        startDay: 15,
        endDay: 25,
        capType: "percent",
        capValue: 30, // 30% of gross salary by default
        maxAmount: 0, // legacy field (unused when capType is percent)
        // Employees must wait this many months between advances
        minMonthsBetweenAdvances: 2,
      },
      createdBy: "68831f1d108e8b4dac13ce1b",
    };

    const settings = await HrSetting.create(defaultSettings);
    const populatedSettings = await HrSetting.findById(settings._id).populate(
      "company",
      "companyName"
    );

    return NextResponse.json(
      {
        success: true,
        settings: populatedSettings,
        message: "HR settings created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/hr/settings error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
