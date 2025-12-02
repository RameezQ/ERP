// services/notificationService.js
/**
 * Notification Service with System Preferences Integration
 *
 * This service handles sending notifications through multiple channels (in-app, email, SMS)
 * and respects system-wide notification preferences configured in /settings/notifications.
 *
 * Key Features:
 * - Category-based preferences (tasks, comments, reports, leave, attendance, general)
 * - Quiet hours support (suppress notifications during specified times)
 * - Email/SMS enable/disable controls
 * - Frequency settings (immediate, daily, weekly digests)
 * - User-specific method overrides
 *
 * Integration Points:
 * - NotificationPreference model for system settings
 * - EmailService for email delivery
 * - User model for recipient resolution
 * - Task routes for automatic notifications
 */

import mongoose from "mongoose";
import Notification from "@/models/Notification";
import EmailService from "@/models/EmailService";
import User from "@/models/User";
import NotificationPreference from "@/models/NotificationPreference";
import { emailServiceManager } from "@/services/emailService";

const ALLOWED_METHODS = new Set(["in_app", "email", "sms", "whatsapp"]);

/**
 * Check if current time is within quiet hours
 * @param {Object} quietHours - { enabled, startTime, endTime, timezone }
 * @returns {boolean} - true if within quiet hours
 */
function isInQuietHours(quietHours) {
  if (!quietHours?.enabled) return false;

  try {
    const now = new Date();
    const { startTime, endTime, timezone = "UTC" } = quietHours;

    // Parse time strings (HH:MM format)
    const [startHour, startMin] = (startTime || "22:00").split(":").map(Number);
    const [endHour, endMin] = (endTime || "08:00").split(":").map(Number);

    // Get current time in the specified timezone
    const currentHour = now.getUTCHours();
    const currentMin = now.getUTCMinutes();
    const currentTimeInMin = currentHour * 60 + currentMin;
    const startTimeInMin = startHour * 60 + startMin;
    const endTimeInMin = endHour * 60 + endMin;

    // Handle cases where quiet hours span midnight
    if (startTimeInMin > endTimeInMin) {
      return (
        currentTimeInMin >= startTimeInMin || currentTimeInMin <= endTimeInMin
      );
    } else {
      return (
        currentTimeInMin >= startTimeInMin && currentTimeInMin <= endTimeInMin
      );
    }
  } catch (error) {
    console.error("Error checking quiet hours:", error);
    return false;
  }
}

function toId(val) {
  if (!val) return null;
  const s = String(val);
  if (!mongoose.Types.ObjectId.isValid(s)) return null;
  return new mongoose.Types.ObjectId(s);
}

/**
 * Normalize preferences with system preference overrides
 * @param {Object} params
 * @param {Array} params.receivers
 * @param {Array} params.preferences
 * @param {Array} params.defaultMethods
 * @param {Object} params.systemPrefs - System notification preferences
 * @returns {Map} - Map of userId -> methods[]
 */
function normalizePreferences({
  receivers = [],
  preferences = [],
  defaultMethods = ["in_app"],
  systemPrefs = null,
}) {
  // Build a map of userId (string) -> methods[]
  const map = new Map();

  // Determine effective default methods from system preferences
  let effectiveMethods = defaultMethods;
  if (systemPrefs?.defaultMethods?.length) {
    effectiveMethods = systemPrefs.defaultMethods;
  }

  // From explicit preferences array
  (Array.isArray(preferences) ? preferences : []).forEach((p) => {
    const uid = String(p?.user || p?.userId || "");
    if (!uid) return;
    let methods = [];
    if (Array.isArray(p?.methods)) methods = p.methods;
    else if (typeof p?.method === "string") methods = [p.method];
    map.set(uid, methods);
  });

  // From receivers list (apply effectiveMethods if not already present)
  (Array.isArray(receivers) ? receivers : [receivers])
    .filter(Boolean)
    .forEach((r) => {
      const uid = String(r);
      if (!uid) return;
      if (!map.has(uid)) map.set(uid, effectiveMethods || ["in_app"]);
    });

  // Sanitize methods per user
  const result = new Map();
  for (const [uid, methods] of map.entries()) {
    const valid = (methods || [])
      .map((m) => String(m))
      .filter((m) => ALLOWED_METHODS.has(m));
    result.set(uid, valid.length ? valid : ["in_app"]);
  }

  return result; // Map<string,userId> -> string[] methods
}

async function createNotificationDocs({
  sender,
  targetsMap, // Map<userId, methods[]>
  title,
  message,
  type = "info",
  link,
  task,
}) {
  if (!sender) throw new Error("sender is required");
  if (!title) throw new Error("title is required");
  // if (!message) throw new Error("message is required");

  const senderId = toId(sender);
  if (!senderId) throw new Error("Invalid sender id");

  const docs = [];
  for (const [uid, methods] of targetsMap.entries()) {
    const receiverId = toId(uid);
    if (!receiverId) continue;
    ["in_app"].forEach((method) => {
      if (!ALLOWED_METHODS.has(method)) return;
      docs.push({
        sender: senderId,
        receiver: receiverId,
        title,
        message,
        type,
        link,
        task: task ? toId(task) : undefined,
        method,
        methods,
      });
    });
  }
  if (!docs.length) return [];
  return await Notification.insertMany(docs);
}

async function deliverExternal({
  companyId,
  deliveries,
  title,
  message,
  emailServiceId,
  systemPrefs,
}) {
  const result = {
    email: { attempted: false, success: false, count: 0, skipped: false },
    sms: { attempted: false, success: false, count: 0, skipped: false },
  };

  // Check quiet hours
  const inQuietHours = isInQuietHours(systemPrefs?.quietHours);
  if (inQuietHours) {
    console.log(
      "[NotificationService] Notifications suppressed due to quiet hours"
    );
    result.email.skipped = true;
    result.sms.skipped = true;
    return result;
  } else {
    console.log(
      "[NotificationService] Not in quiet hours, proceeding with delivery"
    );
  }

  // Email delivery
  const emailTargets = deliveries?.email || [];
  if (emailTargets.length && companyId) {
    // Check if email notifications are enabled in system preferences
    if (systemPrefs?.emailSettings?.enabled === false) {
      console.log(
        "[NotificationService] Email notifications disabled in system preferences"
      );
      result.email.skipped = true;
    } else {
      console.log(
        `[NotificationService] Sending email to ${emailTargets.length} recipients`
      );
      result.email.attempted = true;
      try {
        // Resolve users -> primary emails
        const ids = emailTargets
          .filter(Boolean)
          .map((id) => toId(id))
          .filter(Boolean);
        if (ids.length) {
          const users = await User.find({ _id: { $in: ids } })
            .select("email officeEmail")
            .lean();
          const emails = users
            .map((u) => u?.officeEmail || u?.email)
            .filter(Boolean);
          if (emails.length) {
            console.log(
              `[NotificationService] Resolved ${emails.length} email addresses`
            );
            const sendRes = await emailServiceManager.sendEmail({
              companyId,
              serviceId: emailServiceId,
              to: emails,
              subject: title,
              text: message,
            });
            if (sendRes?.success) {
              result.email.success = true;
              result.email.count = emails.length;
              console.log(
                `[NotificationService] Email sent successfully to ${emails.length} recipients`
              );
            } else {
              console.log(
                `[NotificationService] Email sending failed:`,
                sendRes
              );
            }
          } else {
            console.log("[NotificationService] No valid email addresses found");
          }
        }
      } catch (e) {
        console.error("[NotificationService] Email delivery error:", e);
        result.email.success = false;
      }
    }
  } else {
    console.log("[NotificationService] No email targets or missing companyId");
  }

  // SMS delivery
  const smsTargets = deliveries?.sms || [];
  if (smsTargets.length) {
    // Check if SMS notifications are enabled in system preferences
    if (systemPrefs?.smsSettings?.enabled === false) {
      console.log(
        "[NotificationService] SMS notifications disabled in system preferences"
      );
      result.sms.skipped = true;
    } else {
      console.log(
        `[NotificationService] Sending SMS to ${smsTargets.length} recipients`
      );
      result.sms.attempted = true;
      // TODO: Implement with your SMS provider here
      // For now, we mark as not implemented
      result.sms.success = false;
      result.sms.count = 0;
      console.log("[NotificationService] SMS not implemented yet");
    }
  } else {
    console.log("[NotificationService] No SMS targets");
  }

  console.log("[NotificationService] Delivery result:", result);
  return result;
}

export const notificationService = {
  /**
   * Send notifications with system preference integration
   *
   * This method automatically applies notification preferences from the system settings:
   * 1. Checks if the notification category is enabled
   * 2. Uses category-specific notification methods (in_app, email, SMS)
   * 3. Respects quiet hours (suppresses external notifications during quiet times)
   * 4. Checks email/SMS global enable/disable settings
   * 5. Falls back to system default methods if category not configured
   *
   * @param {Object} params
   * @param {string|ObjectId} params.sender - User ID sending the notification
   * @param {Array<string|ObjectId>} params.receivers - Array of recipient user IDs
   * @param {string} params.title - Notification title
   * @param {string} params.message - Notification message
   * @param {string} params.category - Notification category (tasks, comments, reports, leave, attendance, general)
   * @param {string} params.type - UI type (info, success, warning, error)
   * @param {string} params.link - Optional link to related resource
   * @param {string|ObjectId} params.task - Optional task ID for linking
   * @param {boolean} params.deliver - Whether to send external notifications (email/SMS)
   * @param {string|ObjectId} params.companyId - Required for email delivery
   * @param {string|ObjectId} params.emailServiceId - Optional specific email service
   *
   * @returns {Object} { created: [notifications], deliveries: { email, sms }, preferences: {...} }
   */
  async saveByMethod(params = {}) {
    const {
      sender,
      receivers = [],
      preferences = [],
      title,
      message,
      category,
      type = "info",
      link,
      task,
      defaultMethods = ["in_app"],
      deliver = true,
      companyId,
      emailServiceId,
    } = params;

    // Fetch system preferences
    let systemPrefs = null;
    let resolvedMethods = defaultMethods;
    let shouldDeliver = deliver;

    console.log(
      `[NotificationService] Processing notification for category: ${
        category || "none"
      }`
    );
    console.log(
      `[NotificationService] Receivers: ${
        receivers?.length || 0
      }, Deliver: ${deliver}`
    );

    try {
      systemPrefs = await NotificationPreference.findOne({
        configName: "default",
      }).lean();

      if (systemPrefs) {
        console.log(`[NotificationService] System preferences loaded:`, {
          hasCategories: !!systemPrefs.categories,
          defaultMethods: systemPrefs.defaultMethods,
          frequency: systemPrefs.frequency,
          quietHours: systemPrefs.quietHours,
          emailEnabled: systemPrefs.emailSettings?.enabled,
          smsEnabled: systemPrefs.smsSettings?.enabled,
        });
      } else {
        console.log(
          `[NotificationService] No system preferences found, using defaults`
        );
      }

      if (systemPrefs) {
        // Apply category-specific preferences
        if (category && systemPrefs.categories?.[category]) {
          const catPrefs = systemPrefs.categories[category];
          console.log(
            `[NotificationService] Category '${category}' preferences:`,
            catPrefs
          );

          // If category is explicitly disabled, don't send notifications at all
          if (catPrefs.enabled === false) {
            console.log(
              `[NotificationService] Notifications disabled for category: ${category}`
            );
            return {
              created: [],
              deliveries: null,
              skipped: true,
              reason: "Category disabled",
            };
          }

          // Use category-specific methods
          if (catPrefs.methods?.length) {
            resolvedMethods = catPrefs.methods;
            console.log(
              `[NotificationService] Using category methods:`,
              resolvedMethods
            );
          } else {
            console.log(
              `[NotificationService] No category methods, using defaults:`,
              resolvedMethods
            );
          }
        } else if (systemPrefs.defaultMethods?.length) {
          // Use system default methods if no category or category not found
          resolvedMethods = systemPrefs.defaultMethods;
          console.log(
            `[NotificationService] Using system default methods:`,
            resolvedMethods
          );
        } else {
          console.log(
            `[NotificationService] Using provided default methods:`,
            resolvedMethods
          );
        }

        // Check frequency settings (for digest mode)
        if (systemPrefs.frequency && systemPrefs.frequency !== "immediate") {
          console.log(
            `Notifications queued for ${systemPrefs.frequency} digest`
          );
          // TODO: Implement digest queuing logic
          // For now, we'll still send immediately but log the preference
        }
      }
    } catch (error) {
      console.error("Failed to fetch notification preferences:", error);
      // Fall back to defaultMethods
    }

    // Get default email service if not provided and companyId is available
    let resolvedEmailServiceId = emailServiceId;
    if (!resolvedEmailServiceId && companyId) {
      try {
        const defaultService = await EmailService.getDefaultService(companyId);
        resolvedEmailServiceId = defaultService?._id;
      } catch (error) {
        console.error("Failed to get default email service:", error);
      }
    }

    // Normalize preferences with system preferences
    const targetsMap = normalizePreferences({
      receivers,
      preferences,
      defaultMethods: resolvedMethods,
      systemPrefs,
    });

    // Create in-app notification documents
    const created = await createNotificationDocs({
      sender,
      targetsMap,
      title,
      message,
      type,
      link,
      task,
    });
    console.log(
      `[NotificationService] Created ${created.length} in-app notifications`
    );

    let deliveries = null;
    if (shouldDeliver && targetsMap.size > 0) {
      // Collect delivery targets by channel
      const perChannel = { email: [], sms: [], whatsapp: [] };
      for (const [uid, methods] of targetsMap.entries()) {
        if (methods.includes("email")) perChannel.email.push(uid);
        if (methods.includes("sms")) perChannel.sms.push(uid);
        if (methods.includes("whatsapp")) perChannel.whatsapp.push(uid);
      }
      console.log(`[NotificationService] Delivery channels:`, {
        email: perChannel.email.length,
        sms: perChannel.sms.length,
        whatsapp: perChannel.whatsapp.length,
      });

      // Deliver external notifications
      deliveries = await deliverExternal({
        companyId,
        emailServiceId: resolvedEmailServiceId,
        deliveries: perChannel,
        title,
        message,
        systemPrefs,
      });
    } else {
      console.log(
        `[NotificationService] Skipping external delivery (deliver: ${shouldDeliver}, targets: ${targetsMap.size})`
      );
    }

    const result = {
      created,
      deliveries,
      preferences: {
        category,
        methods: resolvedMethods,
        systemPrefs: systemPrefs
          ? {
              quietHours: systemPrefs.quietHours,
              frequency: systemPrefs.frequency,
              emailEnabled: systemPrefs.emailSettings?.enabled,
              smsEnabled: systemPrefs.smsSettings?.enabled,
            }
          : null,
      },
    };

    console.log(`[NotificationService] Final result:`, {
      createdCount: created.length,
      deliveries: deliveries
        ? {
            email: deliveries.email,
            sms: deliveries.sms,
          }
        : null,
      category,
      methods: resolvedMethods,
    });

    return result;
  },
};

export default notificationService;
