import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import NotificationPreference from "@/models/NotificationPreference";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// GET /api/notification-preferences -> Get system-wide notification preferences
export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const configName = searchParams.get("configName") || "default";

    let preferences = await NotificationPreference.findOne({
      configName,
    }).lean();

    // If no preferences exist, return default structure
    if (!preferences) {
      preferences = NotificationPreference.getDefaultPreferences();
    }

    return NextResponse.json({
      success: true,
      preferences,
    });
  } catch (err) {
    console.error("GET /api/notification-preferences error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch preferences" },
      { status: 500 }
    );
  }
}

// POST /api/notification-preferences -> Create or update system-wide notification preferences
export async function POST(request) {
  try {
    await dbConnect();
    const session = await getServerSession();
    const body = await request.json();

    // Only admins can update system preferences
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const configName = body.configName || "default";

    // Validate required fields
    if (
      !body.defaultMethods ||
      !Array.isArray(body.defaultMethods) ||
      body.defaultMethods.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "At least one default notification method is required",
        },
        { status: 400 }
      );
    }

    // Find existing preferences or create new ones
    let preferences = await NotificationPreference.findOne({
      configName,
    });

    if (preferences) {
      // Update existing
      Object.assign(preferences, body);
      preferences.updatedAt = new Date();
      await preferences.save();
    } else {
      // Create new with defaults merged
      const defaultPrefs = NotificationPreference.getDefaultPreferences();
      preferences = await NotificationPreference.create({
        configName,
        ...defaultPrefs,
        ...body,
      });
    }

    return NextResponse.json(
      {
        success: true,
        preferences,
        message: "Notification preferences saved successfully",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/notification-preferences error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save preferences" },
      { status: 400 }
    );
  }
}

// PUT /api/notification-preferences -> Update specific preference fields
export async function PUT(request) {
  try {
    await dbConnect();
    const session = await getServerSession();
    const body = await request.json();

    // Only admins can update system preferences
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const configName = body.configName || "default";
    const updateData = {};
    const allowedFields = [
      "defaultMethods",
      "categories",
      "quietHours",
      "frequency",
      "emailSettings",
      "smsSettings",
      "companyId",
    ];

    // Only allow updating specific fields
    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields to update" },
        { status: 400 }
      );
    }

    // Validate defaultMethods if being updated
    if (
      updateData.defaultMethods &&
      (!Array.isArray(updateData.defaultMethods) ||
        updateData.defaultMethods.length === 0)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "At least one default notification method is required",
        },
        { status: 400 }
      );
    }

    updateData.updatedAt = new Date();

    const preferences = await NotificationPreference.findOneAndUpdate(
      { configName },
      { $set: updateData },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json({
      success: true,
      preferences,
      message: "Notification preferences updated successfully",
    });
  } catch (err) {
    console.error("PUT /api/notification-preferences error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update preferences" },
      { status: 400 }
    );
  }
}
