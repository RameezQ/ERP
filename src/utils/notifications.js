// src/utils/notifications.js
import { emailServiceManager } from "@/services/emailService";

// Notification templates
const notificationTemplates = {
  employeeCreated: {
    subject: "New Employee Added - {{employeeName}}",
    text: `Hello,

A new employee has been added to the system:

Employee Details:
- Name: {{employeeName}}
- Email: {{employeeEmail}}
- Department: {{departmentName}}
- Designation: {{designationTitle}}
- Joining Date: {{joiningDate}}
- Employee ID: {{employeeId}}

Please ensure all necessary onboarding procedures are followed.

Best regards,
HR Management System`,
  },

  attendanceAlert: {
    subject: "Attendance Alert - {{employeeName}} - {{alertType}}",
    text: `Hello,

Attendance alert for {{employeeName}}:

Alert Details:
- Employee: {{employeeName}} ({{employeeId}})
- Department: {{departmentName}}
- Alert Type: {{alertType}}
- Date: {{date}}
- Time: {{time}}
- Details: {{details}}

Please review and take necessary action.

Best regards,
HR Management System`,
  },

  leaveRequest: {
    subject: "Leave Request - {{employeeName}} - {{leaveType}}",
    text: `Hello,

{{employeeName}} has submitted a new leave request:

Leave Details:
- Employee: {{employeeName}} ({{employeeId}})
- Department: {{departmentName}}
- Leave Type: {{leaveType}}
- From: {{startDate}}
- To: {{endDate}}
- Duration: {{duration}} days
- Reason: {{reason}}

Please review and approve/reject the leave request.

View Details: {{actionUrl}}

Best regards,
HR Management System`,
  },

  overtimeAlert: {
    subject: "Overtime Alert - {{employeeName}} - {{overtimeHours}} hours",
    text: `Hello,

Overtime alert for {{employeeName}}:

Overtime Details:
- Employee: {{employeeName}} ({{employeeId}})
- Department: {{departmentName}}
- Date: {{date}}
- Regular Hours: {{regularHours}}
- Overtime Hours: {{overtimeHours}}
- Total Hours: {{totalHours}}

Please review and approve overtime compensation if applicable.

Best regards,
HR Management System`,
  },

  lateArrival: {
    subject: "Late Arrival Alert - {{employeeName}}",
    text: `Hello,

Late arrival alert for {{employeeName}}:

Details:
- Employee: {{employeeName}} ({{employeeId}})
- Department: {{departmentName}}
- Expected Time: {{expectedTime}}
- Actual Time: {{actualTime}}
- Late By: {{lateMinutes}} minutes
- Date: {{date}}

Please follow up as necessary.

Best regards,
HR Management System`,
  },

  absence: {
    subject: "Employee Absence Alert - {{employeeName}}",
    text: `Hello,

Employee absence alert:

Details:
- Employee: {{employeeName}} ({{employeeId}})
- Department: {{departmentName}}
- Date: {{date}}
- Status: {{status}}
- Expected Time: {{expectedTime}}

Please verify and take appropriate action.

Best regards,
HR Management System`,
  },
};

/**
 * Send notification email based on type
 */
export async function sendNotification(
  companyId,
  notificationType,
  data,
  settings = {}
) {
  try {
    const template = notificationTemplates[notificationType];
    if (!template) {
      throw new Error(`Unknown notification type: ${notificationType}`);
    }

    // Get notification settings for this type
    const notificationSettings = settings.notifications?.[notificationType];
    if (!notificationSettings?.enabled) {
      console.log(`Notification ${notificationType} is disabled`);
      return { success: false, message: "Notification disabled" };
    }

    // Get recipients
    const recipients = notificationSettings.recipients || [];
    if (recipients.length === 0) {
      console.log(`No recipients configured for ${notificationType}`);
      return { success: false, message: "No recipients configured" };
    }

    // Get email service ID (use default if not specified)
    const serviceId = notificationSettings.emailServiceId;

    // Replace template variables
    const subject = replaceTemplateVariables(template.subject, data);
    const text = replaceTemplateVariables(template.text, data);

    // Send email
    const result = await emailServiceManager.sendEmail({
      companyId,
      serviceId,
      to: recipients,
      subject,
      text,
      templateData: data,
    });

    return result;
  } catch (error) {
    console.error(`Failed to send ${notificationType} notification:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Send employee created notification
 */
export async function sendEmployeeCreatedNotification(
  companyId,
  employeeData,
  settings
) {
  return await sendNotification(
    companyId,
    "employeeCreated",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeEmail: employeeData.email,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      designationTitle: employeeData.designation?.title || "N/A",
      joiningDate: employeeData.joiningDate
        ? new Date(employeeData.joiningDate).toLocaleDateString()
        : "N/A",
    },
    settings
  );
}

/**
 * Send attendance alert notification
 */
export async function sendAttendanceAlert(
  companyId,
  employeeData,
  alertData,
  settings
) {
  return await sendNotification(
    companyId,
    "attendanceAlert",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      alertType: alertData.type,
      date: alertData.date,
      time: alertData.time,
      details: alertData.details,
    },
    settings
  );
}

/**
 * Send leave request notification
 */
export async function sendLeaveRequestNotification(
  companyId,
  employeeData,
  leaveData,
  settings
) {
  return await sendNotification(
    companyId,
    "leaveRequest",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      leaveType: leaveData.leaveType,
      startDate: new Date(leaveData.startDate).toLocaleDateString(),
      endDate: new Date(leaveData.endDate).toLocaleDateString(),
      duration: leaveData.duration,
      reason: leaveData.reason,
      actionUrl: `${process.env.NEXTAUTH_URL}/hr/leave-requests/${leaveData.id}`,
    },
    settings
  );
}

/**
 * Send overtime alert notification
 */
export async function sendOvertimeAlert(
  companyId,
  employeeData,
  overtimeData,
  settings
) {
  return await sendNotification(
    companyId,
    "overtimeAlert",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      date: overtimeData.date,
      regularHours: overtimeData.regularHours,
      overtimeHours: overtimeData.overtimeHours,
      totalHours: overtimeData.totalHours,
    },
    settings
  );
}

/**
 * Send late arrival alert notification
 */
export async function sendLateArrivalAlert(
  companyId,
  employeeData,
  attendanceData,
  settings
) {
  return await sendNotification(
    companyId,
    "lateArrival",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      expectedTime: attendanceData.expectedTime,
      actualTime: attendanceData.actualTime,
      lateMinutes: attendanceData.lateMinutes,
      date: attendanceData.date,
    },
    settings
  );
}

/**
 * Send absence alert notification
 */
export async function sendAbsenceAlert(
  companyId,
  employeeData,
  attendanceData,
  settings
) {
  return await sendNotification(
    companyId,
    "absence",
    {
      employeeName: `${employeeData.firstName} ${employeeData.lastName}`,
      employeeId: employeeData.employeeId,
      departmentName: employeeData.department?.title || "N/A",
      date: attendanceData.date,
      status: attendanceData.status,
      expectedTime: attendanceData.expectedTime,
    },
    settings
  );
}

/**
 * Replace template variables in text
 */
function replaceTemplateVariables(template, data) {
  let result = template;

  // Replace all {{variable}} placeholders
  Object.keys(data).forEach((key) => {
    const regex = new RegExp(`{{${key}}}`, "g");
    result = result.replace(regex, data[key] || "");
  });

  return result;
}

/**
 * Get available notification types
 */
export function getNotificationTypes() {
  return Object.keys(notificationTemplates).map((key) => ({
    key,
    label: key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase()),
    template: notificationTemplates[key],
  }));
}

/**
 * Validate notification settings
 */
export function validateNotificationSettings(settings) {
  const errors = [];
  const notificationTypes = Object.keys(notificationTemplates);

  notificationTypes.forEach((type) => {
    const config = settings.notifications?.[type];
    if (config?.enabled) {
      if (!config.recipients || config.recipients.length === 0) {
        errors.push(`${type}: No recipients configured`);
      }

      if (config.recipients) {
        config.recipients.forEach((email) => {
          if (!isValidEmail(email)) {
            errors.push(`${type}: Invalid email address: ${email}`);
          }
        });
      }
    }
  });

  return errors;
}

/**
 * Check if email address is valid
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export default {
  sendNotification,
  sendEmployeeCreatedNotification,
  sendAttendanceAlert,
  sendLeaveRequestNotification,
  sendOvertimeAlert,
  sendLateArrivalAlert,
  sendAbsenceAlert,
  getNotificationTypes,
  validateNotificationSettings,
};
