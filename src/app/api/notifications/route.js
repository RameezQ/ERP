// /api/notifications/route.js
import { dbConnect } from "@/lib/dbConnect";
import Notification from "@/models/Notification";
import mongoose from "mongoose";
import { getServerSession } from "@/lib/auth";
import { notificationService } from "@/services/notificationService";

export async function GET(req) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const receiver = searchParams.get("receiver");
    const method = searchParams.get("method");

    const query = {};
    if (receiver && receiver !== "undefined" && receiver !== "null") {
      if (!mongoose.Types.ObjectId.isValid(receiver)) {
        return new Response(
          JSON.stringify({ success: false, error: "Invalid receiver id" }),
          { status: 400 }
        );
      }
      query.receiver = receiver; // filter for specific user
    }
    if (method && ["in_app", "email", "sms"].includes(method)) {
      if (method === "in_app") {
        query.$or = [{ method: "in_app" }, { method: { $exists: false } }];
      } else {
        query.method = method;
      }
    }

    const notifications = await Notification.find(query)
      .populate({
        path: "sender",
        select: "firstName lastName",
      })
      .populate({
        path: "receiver",
        select: "firstName lastName",
      })
      .sort({ createdAt: -1 })
      .lean();

    return new Response(JSON.stringify({ success: true, notifications }), {
      status: 200,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 }
    );
  }
}

// POST /api/notifications -> create notifications (in_app/email/sms) based on method(s)
export async function POST(req) {
  await dbConnect();
  try {
    const session = await getServerSession().catch(() => null);
    const body = await req.json();
    // Infer sender from session if not provided
    const sender = body.sender || session?.user?.id || session?.user?._id;

    // Support multiple shapes:
    // 1) { receivers: [userId], methods: ["in_app","email"], title, message }
    // 2) { preferences: [{ user, methods: [] }, ...], title, message }
    // 3) { items: [{ receiver, methods, title, message, type, link, task }], sender? }
    let receivers = body.receivers || (body.receiver ? [body.receiver] : []);
    let preferences = Array.isArray(body.preferences) ? body.preferences : [];
    const defaultMethods = Array.isArray(body.methods)
      ? body.methods
      : typeof body.method === "string"
      ? [body.method]
      : ["in_app"]; // default channel

    let title = body.title;
    let message = body.message;
    let type = body.type || "info";
    let link = body.link;
    let task = body.task;
    const deliver = Boolean(body.deliver);
    const companyId = body.companyId || session?.user?.company || null;
    const emailServiceId = body.emailServiceId || null;

    // If items array is provided, derive preferences/receivers from it
    if (Array.isArray(body.items) && body.items.length) {
      // When using items, we require common title/message unless each item has its own
      const aggregatedPrefs = [];
      const aggregatedReceivers = [];
      // If any item has distinct title/message/type/link/task, we don't aggregate and instead run save per item
      const hasDistinct = body.items.some(
        (it) => it.title || it.message || it.type || it.link || it.task
      );

      if (hasDistinct) {
        // Process each item separately to preserve per-item fields
        const createdAll = [];
        for (const it of body.items) {
          const res = await notificationService.saveByMethod({
            sender: it.sender || sender,
            receivers: Array.isArray(it.receivers)
              ? it.receivers
              : it.receiver
              ? [it.receiver]
              : [],
            preferences: Array.isArray(it.preferences) ? it.preferences : [],
            defaultMethods: Array.isArray(it.methods)
              ? it.methods
              : typeof it.method === "string"
              ? [it.method]
              : ["in_app"],
            title: it.title || body.title,
            message: it.message || body.message,
            type: it.type || body.type || "info",
            link: it.link || body.link,
            task: it.task || body.task,
            deliver: Boolean(it.deliver ?? deliver),
            companyId: it.companyId || companyId,
            emailServiceId: it.emailServiceId || emailServiceId,
          });
          createdAll.push(...(res?.created || []));
        }
        return new Response(
          JSON.stringify({ success: true, created: createdAll }),
          { status: 201 }
        );
      } else {
        // Aggregate targets and reuse top-level title/message
        body.items.forEach((it) => {
          const recs = Array.isArray(it.receivers)
            ? it.receivers
            : it.receiver
            ? [it.receiver]
            : [];
          aggregatedReceivers.push(...recs);
          const prefArray = Array.isArray(it.preferences)
            ? it.preferences
            : recs.map((r) => ({
                user: r,
                methods: Array.isArray(it.methods)
                  ? it.methods
                  : typeof it.method === "string"
                  ? [it.method]
                  : ["in_app"],
              }));
          aggregatedPrefs.push(...prefArray);
        });
        receivers = [...receivers, ...aggregatedReceivers];
        preferences = [...preferences, ...aggregatedPrefs];
      }
    }

    if (!sender) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401 }
      );
    }
    if (!title || !message) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "title and message are required",
        }),
        { status: 400 }
      );
    }
    if (!Array.isArray(receivers) && !Array.isArray(preferences)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "receivers or preferences required",
        }),
        { status: 400 }
      );
    }

    const res = await notificationService.saveByMethod({
      sender,
      receivers,
      preferences,
      defaultMethods,
      title,
      message,
      type,
      link,
      task,
      deliver,
      companyId,
      emailServiceId,
    });

    return new Response(
      JSON.stringify({
        success: true,
        created: res?.created || [],
        deliveries: res?.deliveries || null,
      }),
      { status: 201 }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: err.message }),
      { status: 500 }
    );
  }
}
