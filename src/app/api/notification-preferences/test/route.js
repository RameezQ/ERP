import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { notificationService } from "@/services/notificationService";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// POST /api/notification-preferences/test -> Send a test notification
export async function POST(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    // Only authenticated users can test notifications
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { configName = "default" } = body;

    // Send a test notification to the current user
    const result = await notificationService.saveByMethod({
      sender: session.user.id,
      receivers: [session.user.id],
      title: "Test Notification",
      message:
        "This is a test notification to verify your notification preferences are working correctly.",
      category: "general",
      type: "info",
      deliver: true,
      companyId: session.user.company, // Assuming user has company info
    });

    if (result.created && result.created.length > 0) {
      return NextResponse.json({
        success: true,
        message: "Test notification sent successfully",
        notificationId: result.created[0]._id,
        deliveries: result.deliveries,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create test notification",
        },
        { status: 500 }
      );
    }
  } catch (err) {
    console.error("POST /api/notification-preferences/test error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to send test notification",
      },
      { status: 500 }
    );
  }
}
