// Example: Employee Shift Integration
// This example shows how to use the employee shiftType with HR settings

import HrSetting from "@/models/hrSetting";
import Employee from "@/models/User";

/**
 * Example 1: Create HR Settings with multiple shifts
 */
async function createHRSettingsWithShifts(companyId, createdById) {
  const hrSettings = await HrSetting.create({
    company: companyId,
    createdBy: createdById,
    shifts: [
      {
        shiftName: "Morning Shift",
        shiftType: "morning",
        startTime: "09:00",
        endTime: "17:00",
        bufferTime: 30,
        isDefault: true,
        workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
      },
      {
        shiftName: "Evening Shift",
        shiftType: "evening",
        startTime: "17:00",
        endTime: "01:00",
        bufferTime: 45,
        isDefault: false,
        workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
      },
      {
        shiftName: "Night Shift",
        shiftType: "night",
        startTime: "22:00",
        endTime: "06:00",
        bufferTime: 60,
        isDefault: false,
        workingDays: ["sunday", "monday", "tuesday", "wednesday", "thursday"],
      },
      {
        shiftName: "Rotational Shift",
        shiftType: "rotational",
        startTime: "08:00",
        endTime: "20:00",
        bufferTime: 30,
        isDefault: false,
        workingDays: [
          "monday",
          "tuesday",
          "wednesday",
          "thursday",
          "friday",
          "saturday",
        ],
      },
    ],
    holidayPolicy: {
      weekends: ["saturday", "sunday"],
    },
  });

  console.log("HR Settings created with multiple shifts:", hrSettings._id);
  return hrSettings;
}

/**
 * Example 2: Create employees with different shift types
 */
async function createEmployeesWithShifts(companyId) {
  const employees = await Promise.all([
    Employee.create({
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@company.com",
      employeeId: "EMP001",
      shiftType: "morning",
      company: companyId,
      // ... other employee fields
    }),
    Employee.create({
      firstName: "Jane",
      lastName: "Smith",
      email: "jane.smith@company.com",
      employeeId: "EMP002",
      shiftType: "evening",
      company: companyId,
      // ... other employee fields
    }),
    Employee.create({
      firstName: "Mike",
      lastName: "Johnson",
      email: "mike.johnson@company.com",
      employeeId: "EMP003",
      shiftType: "night",
      company: companyId,
      // ... other employee fields
    }),
    Employee.create({
      firstName: "Sarah",
      lastName: "Wilson",
      email: "sarah.wilson@company.com",
      employeeId: "EMP004",
      shiftType: "rotational",
      company: companyId,
      // ... other employee fields
    }),
  ]);

  console.log(
    "Created employees with different shifts:",
    employees.map((e) => ({
      name: `${e.firstName} ${e.lastName}`,
      shiftType: e.shiftType,
    }))
  );

  return employees;
}

/**
 * Example 3: Get employee's specific shift details
 */
async function getEmployeeShiftDetails(employeeId) {
  const employee = await Employee.findOne({ employeeId }).populate("company");
  if (!employee) {
    throw new Error("Employee not found");
  }

  const hrSettings = await HrSetting.findOne({
    company: employee.company._id,
    isActive: true,
  });

  if (!hrSettings) {
    throw new Error("HR Settings not found for company");
  }

  // Get employee's specific shift
  const employeeShift = hrSettings.getShiftByType(employee.shiftType);

  if (!employeeShift) {
    console.log(
      `No specific shift found for shiftType: ${employee.shiftType}, using default`
    );
    return null;
  }

  return {
    employee: {
      name: `${employee.firstName} ${employee.lastName}`,
      employeeId: employee.employeeId,
      shiftType: employee.shiftType,
    },
    shift: {
      name: employeeShift.shiftName,
      type: employeeShift.shiftType,
      startTime: employeeShift.startTime,
      endTime: employeeShift.endTime,
      bufferTime: employeeShift.bufferTime,
      workingDays: employeeShift.workingDays,
    },
  };
}

/**
 * Example 4: Get working hours for a specific employee on a specific day
 */
async function getEmployeeWorkingHoursForDay(employeeId, dayOfWeek) {
  const employee = await Employee.findOne({ employeeId }).populate("company");
  if (!employee) {
    throw new Error("Employee not found");
  }

  const workingHours = await HrSetting.getEmployeeWorkingHours(
    employee.company._id,
    employee.shiftType || "morning",
    dayOfWeek
  );

  return {
    employee: `${employee.firstName} ${employee.lastName}`,
    employeeShiftType: employee.shiftType,
    dayOfWeek,
    workingHours,
  };
}

/**
 * Example 5: Check if employee should be working on a specific day
 */
async function isEmployeeWorkingDay(employeeId, dayOfWeek) {
  const employee = await Employee.findOne({ employeeId }).populate("company");
  if (!employee) {
    return false;
  }

  const hrSettings = await HrSetting.findOne({
    company: employee.company._id,
    isActive: true,
  });

  if (!hrSettings) {
    return false;
  }

  // Check if employee has a specific shift for this day
  const employeeShift = hrSettings.shifts.find(
    (shift) =>
      shift.shiftType === employee.shiftType &&
      shift.workingDays.includes(dayOfWeek.toLowerCase())
  );

  if (employeeShift) {
    return true;
  }

  // Fallback to standard schedule
  const standardSchedule =
    hrSettings.workingHours.weeklySchedule[dayOfWeek.toLowerCase()];
  return standardSchedule?.isWorkingDay || false;
}

/**
 * Example 6: Get all employees by shift type
 */
async function getEmployeesByShiftType(companyId, shiftType) {
  const employees = await Employee.find({
    company: companyId,
    shiftType: shiftType,
    removed: false,
  }).select("firstName lastName employeeId email shiftType");

  const hrSettings = await HrSetting.findOne({
    company: companyId,
    isActive: true,
  });

  const shift = hrSettings?.shifts.find((s) => s.shiftType === shiftType);

  return {
    shiftType,
    shiftDetails: shift || null,
    employees: employees.map((emp) => ({
      name: `${emp.firstName} ${emp.lastName}`,
      employeeId: emp.employeeId,
      email: emp.email,
    })),
    totalEmployees: employees.length,
  };
}

// Usage examples:
export {
  createHRSettingsWithShifts,
  createEmployeesWithShifts,
  getEmployeeShiftDetails,
  getEmployeeWorkingHoursForDay,
  isEmployeeWorkingDay,
  getEmployeesByShiftType,
};

/* 
Usage Example in an API route:

// In your API route (e.g., pages/api/employee-shifts.js or app/api/employee-shifts/route.js)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const action = searchParams.get('action');
    const dayOfWeek = searchParams.get('dayOfWeek');

    switch (action) {
      case 'getShiftDetails':
        const shiftDetails = await getEmployeeShiftDetails(employeeId);
        return Response.json({ success: true, data: shiftDetails });

      case 'getWorkingHours':
        if (!dayOfWeek) {
          return Response.json({ success: false, error: 'dayOfWeek is required' });
        }
        const workingHours = await getEmployeeWorkingHoursForDay(employeeId, dayOfWeek);
        return Response.json({ success: true, data: workingHours });

      case 'isWorkingDay':
        if (!dayOfWeek) {
          return Response.json({ success: false, error: 'dayOfWeek is required' });
        }
        const isWorking = await isEmployeeWorkingDay(employeeId, dayOfWeek);
        return Response.json({ success: true, data: { isWorkingDay: isWorking } });

      default:
        return Response.json({ success: false, error: 'Invalid action' });
    }
  } catch (error) {
    return Response.json({ success: false, error: error.message });
  }
}
*/
