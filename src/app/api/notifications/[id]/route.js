// /api/notifications/[id]/route.js
import { dbConnect } from "@/lib/dbConnect";
import Notification from "@/models/Notification";
import mongoose from "mongoose";
import { getServerSession } from "@/lib/auth";

export async function PATCH(req, { params }) {
  await dbConnect();
  try {
    const session = await getServerSession();
    const userId = session?.user?.id || session?.user?._id;
    const { id } = await params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid notification id" }),
        { status: 400 }
      );
    }

    if (!userId) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401 }
      );
    }

    // Parse request body to get isRead value
    let isRead = true;
    try {
      const body = await req.json();
      if (typeof body?.isRead === "boolean") {
        isRead = body.isRead;
      }
    } catch (_) {
      // This handles cases where body might be empty or invalid
    }

    // Validate and convert IDs to ObjectId format
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid user ID" }),
        { status: 400 }
      );
    }

    const userIdObjectId = new mongoose.Types.ObjectId(userId);
    const notificationId = new mongoose.Types.ObjectId(id);

    // MongoDB will automatically handle string-to-ObjectId conversion for schema-defined ObjectId fields
    const updateResult = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        receiver: userIdObjectId,
      },
      {
        $set: { isRead: Boolean(isRead) },
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    // Log for debugging
    if (!updateResult) {
      console.log("Update failed - Notification ID:", id, "User ID:", userId);
      // Try to find the notification to see if it exists
      const exists = await Notification.findById(notificationId).lean();
      if (exists) {
        console.log(
          "Notification exists but receiver doesn't match. Receiver:",
          exists.receiver,
          "Expected:",
          userIdObjectId
        );
      }
    } else {
      console.log(
        "Update successful - Notification ID:",
        id,
        "isRead set to:",
        updateResult.isRead
      );
    }

    const updated = updateResult;

    if (!updated) {
      return new Response(
        JSON.stringify({
          success: false,
          error:
            "Notification not found or you are not authorized to update it",
        }),
        { status: 404 }
      );
    }

    return new Response(
      JSON.stringify({ success: true, notification: updated }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  } catch (err) {
    console.error("Error updating notification:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: err.message || "Internal server error",
      }),
      { status: 500 }
    );
  }
}
