// Example: Integration with existing employee creation API
// Update your existing /api/employees/route.js to send notifications

import { sendEmployeeCreatedNotification } from "@/utils/notifications";
import HrSetting from "@/models/hrSetting";

// In your existing POST function for creating employees:

export async function POST(request) {
  try {
    // ... your existing employee creation code ...

    const created = await Employee.create({
      // ... employee data ...
    });

    // Populate references
    const newEmployee = await Employee.findById(created._id)
      .populate("company", "companyName")
      .populate("department", "title")
      .populate("designation", "title");

    // Send notification if HR settings enable it
    try {
      const hrSettings = await HrSetting.findOne({
        company: newEmployee.company._id,
        isActive: true,
      });

      if (hrSettings) {
        await sendEmployeeCreatedNotification(
          newEmployee.company._id,
          newEmployee,
          hrSettings
        );
      }
    } catch (notificationError) {
      console.error(
        "Failed to send employee creation notification:",
        notificationError
      );
      // Don't fail the employee creation if notification fails
    }

    return NextResponse.json({
      success: true,
      message: "Employee created successfully",
      data: newEmployee,
    });
  } catch (error) {
    // ... your existing error handling ...
  }
}
