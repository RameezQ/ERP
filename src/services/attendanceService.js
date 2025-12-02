import moment from "moment-timezone";

import { dbConnect } from "@/lib/dbConnect";
import Attendance from "@/models/Attendance";
import Employee from "@/models/User";
import HrSetting from "@/models/hrSetting";
import Request from "@/models/Request"; // Changed from Leave to Request
import { getAllTransactions } from "@/lib/api/zktApi";

/**
 * Helper function to calculate working hours based on employee shift type
 * @param {string} checkIn - Check in time (HH:mm format)
 * @param {string} checkOut - Check out time (HH:mm format)
 * @param {Object} hrSettings - HR settings object
 * @param {string} employeeShiftType - Employee's shift type
 * @returns {number} - Working hours calculated
 */
function calculateWorkingHoursForShift(
  checkIn,
  checkOut,
  hrSettings,
  employeeShiftType = "morning"
) {
  if (!checkIn || !checkOut || checkIn === "--" || checkOut === "--") return 0;

  try {
    // Use the HR settings method if available, otherwise fallback to basic calculation
    if (hrSettings && hrSettings.calculateWorkingHoursForEmployee) {
      return hrSettings.calculateWorkingHoursForEmployee(
        checkIn,
        checkOut,
        employeeShiftType
      );
    }

    // Basic calculation for fallback
    const start = new Date(`2000-01-01 ${checkIn}`);
    const end = new Date(`2000-01-01 ${checkOut}`);
    let hours = (end - start) / (1000 * 60 * 60);

    // Handle overnight shifts (e.g., night shifts)
    if (hours < 0) {
      hours += 24;
    }

    // Subtract break time
    const breakHours =
      hrSettings?.workingHours?.standardWorkDay?.breakTime / 60 || 1;
    return Math.max(0, hours - breakHours);
  } catch (error) {
    return 0;
  }
}

/**
 * Check if an employee is on approved leave for a specific date
 * @param {string} employeeId - Employee ID
 * @param {string} dateStr - Date in YYYY-MM-DD format
 * @returns {Object|null} - Leave record if on leave, null otherwise
 */
async function checkEmployeeLeaveStatus(employeeId, dateStr) {
  try {
    // Convert the date string to a Date object for comparison
    const checkDate = moment.utc(dateStr, "YYYY-MM-DD").toDate();

    // Find approved leave requests that cover the given date
    const leaveRecord = await Request.findOne({
      employee: employeeId,
      category: "leave",
      status: "APPROVED",
      removed: false,
      "details.startDate": { $lte: checkDate },
      "details.endDate": { $gte: checkDate },
    }).populate("details.type");

    if (leaveRecord && leaveRecord.details) {
      // Check if it's the last day and if it's a half day
      const isLastDay = moment(checkDate).isSame(
        moment(leaveRecord.details.endDate),
        "day"
      );
      const isHalfDay = isLastDay && leaveRecord.details.lastDayType === "half";

      return {
        ...leaveRecord.toObject(),
        isHalfDay,
        lastHalf: isHalfDay ? leaveRecord.details.lastHalf : null,
        startDate: leaveRecord.details.startDate,
        endDate: leaveRecord.details.endDate,
      };
    }

    return null;
  } catch (error) {
    console.error("Error checking employee leave status:", error);
    return null;
  }
}

/**
 * Update isOnLeave flag to false for employees whose leave has ended
 * @param {string} currentDate - Current date in YYYY-MM-DD format
 */
async function updateExpiredLeaveStatus(currentDate) {
  try {
    const syncDate = moment
      .utc(currentDate, "YYYY-MM-DD")
      .startOf("day")
      .toDate();
    const today = moment.utc().startOf("day").toDate(); // Actual current date

    console.log(`🔍 Updating expired leave status:`, {
      syncDate: currentDate,
      actualToday: moment.utc().format("YYYY-MM-DD"),
      checkingForExpiredLeaves: true,
    });

    // Find employees who are marked as on leave
    const employeesOnLeave = await Employee.find({
      isOnLeave: true,
      removed: false,
      isSystem: false,
      isActive: true,
    });

    let updatedCount = 0;

    for (const employee of employeesOnLeave) {
      // Check if employee has any active approved leave that covers TODAY (not the sync date)
      // Only update isOnLeave=false if their leave has actually expired as of today
      const activeLeave = await Request.findOne({
        employee: employee._id,
        category: "leave",
        status: "APPROVED",
        removed: false,
        "details.endDate": { $gte: today }, // Leave end date is TODAY or in future
      });

      console.log(
        `🔍 Checking employee ${employee.firstName} ${employee.lastName}:`,
        {
          currentlyMarkedOnLeave: employee.isOnLeave,
          hasActiveLeaveTODAY: !!activeLeave,
          activeLeaveEndDate: activeLeave?.details?.endDate
            ? moment(activeLeave.details.endDate).format("YYYY-MM-DD")
            : null,
          syncingDate: currentDate,
          actualToday: moment.utc().format("YYYY-MM-DD"),
        }
      );

      // Only update isOnLeave to false if they have NO active leave as of TODAY
      // Don't update based on the sync date - that's handled separately in the main sync logic
      if (!activeLeave) {
        await Employee.findByIdAndUpdate(employee._id, {
          isOnLeave: false,
        });
        updatedCount++;
        console.log(
          `✅ Updated isOnLeave to false for employee ${employee.firstName} ${employee.lastName} - leave has ended as of today`
        );
      } else {
        console.log(
          `📅 Employee ${employee.firstName} ${
            employee.lastName
          } still has active leave until ${moment(
            activeLeave.details.endDate
          ).format("YYYY-MM-DD")} - keeping isOnLeave=true`
        );
      }
    }

    return {
      success: true,
      message: `Updated ${updatedCount} employees with expired leave status`,
      updatedCount,
    };
  } catch (error) {
    console.error("Error updating expired leave status:", error);
    return {
      success: false,
      error: error.message,
      updatedCount: 0,
    };
  }
}

function createLocalDate(dateStr) {
  if (!dateStr) {
    return moment.utc().startOf("day").toDate();
  }

  // Get just the date part to avoid any time components
  const datePart = dateStr.split("T")[0].split(" ")[0];

  // Create a moment object in UTC to avoid timezone shifts.
  const utcMoment = moment.utc(datePart, "YYYY-MM-DD");

  if (!utcMoment.isValid()) {
    return moment.utc().startOf("day").toDate();
  }

  // Return the start of the day in UTC as a Date object.
  const createdDate = utcMoment.startOf("day").toDate();

  return createdDate;
}

function determineAttendanceStatus(
  checkInDateTime,
  hrSettings,
  employeeName,
  employeeShiftType = "morning"
) {
  if (!hrSettings) {
    return "present";
  }

  const timezone = hrSettings.systemSettings?.timezone || "UTC";
  const checkInMoment = moment.tz(checkInDateTime, timezone);
  const dayOfWeek = checkInMoment.format("dddd").toLowerCase();

  // Get employee's specific shift based on their shiftType
  const employeeShift = hrSettings.shifts.find(
    (shift) =>
      shift.shiftType === employeeShiftType &&
      shift.workingDays.includes(dayOfWeek)
  );

  // Use employee's shift if found, otherwise fallback to standard schedule
  let scheduleForToday = hrSettings.workingHours.weeklySchedule[dayOfWeek];
  let scheduledStartStr = scheduleForToday?.startTime;
  let checkInStartStr = hrSettings.workingHours.standardWorkDay.checkInStart;

  if (employeeShift) {
    scheduledStartStr = employeeShift.startTime;

    // For specific shifts, allow check-in slightly before the shift start time
    const bufferMinutes = employeeShift.bufferTime || 30;
    const shiftStartMoment = moment.tz(
      `${checkInMoment.format("YYYY-MM-DD")} ${employeeShift.startTime}`,
      "YYYY-MM-DD HH:mm",
      timezone
    );
    const checkInAllowedMoment = shiftStartMoment
      .clone()
      .subtract(bufferMinutes, "minutes");
    checkInStartStr = checkInAllowedMoment.format("HH:mm");
  }

  if (!scheduleForToday || !scheduleForToday.isWorkingDay) {
    // If employee has a shift for this day, consider it a working day
    if (employeeShift) {
      scheduleForToday = {
        isWorkingDay: true,
        startTime: employeeShift.startTime,
        endTime: employeeShift.endTime,
      };
    } else {
      return "present"; // Non-working day
    }
  }

  const checkInStartMoment = moment.tz(
    `${checkInMoment.format("YYYY-MM-DD")} ${checkInStartStr}`,
    "YYYY-MM-DD HH:mm",
    timezone
  );

  const scheduledStartMoment = moment.tz(
    `${checkInMoment.format("YYYY-MM-DD")} ${scheduledStartStr}`,
    "YYYY-MM-DD HH:mm",
    timezone
  );

  // Handle flexible hours if enabled
  if (
    hrSettings.workingHours.flexibleHours &&
    hrSettings.workingHours.flexibleHours.enabled
  ) {
    const flexibleStart = moment.tz(
      `${checkInMoment.format("YYYY-MM-DD")} ${
        hrSettings.workingHours.flexibleHours.earliestStartTime
      }`,
      "YYYY-MM-DD HH:mm",
      timezone
    );

    const coreHoursStart = moment.tz(
      `${checkInMoment.format("YYYY-MM-DD")} ${
        hrSettings.workingHours.flexibleHours.coreHours.startTime
      }`,
      "YYYY-MM-DD HH:mm",
      timezone
    );

    // If within flexible hours range
    if (checkInMoment.isBetween(flexibleStart, coreHoursStart)) {
      return "present";
    }

    // If after core hours start
    if (checkInMoment.isAfter(coreHoursStart)) {
      return "late";
    }
  }

  // Handle night shift / early check-ins
  if (checkInMoment.isBefore(checkInStartMoment)) {
    // Check if employee's shift type is night or if it's within their specific shift
    if (
      employeeShiftType === "night" ||
      (employeeShift && employeeShift.shiftType === "night")
    ) {
      return "present";
    }

    // For non-night shift employees, check if they're checking in for their specific shift
    if (employeeShift) {
      const shiftStartMoment = moment.tz(
        `${checkInMoment.format("YYYY-MM-DD")} ${employeeShift.startTime}`,
        "YYYY-MM-DD HH:mm",
        timezone
      );
      const bufferMinutes = employeeShift.bufferTime || 30;
      const allowedCheckInMoment = shiftStartMoment
        .clone()
        .subtract(bufferMinutes, "minutes");

      if (
        checkInMoment.isAfter(allowedCheckInMoment) &&
        checkInMoment.isBefore(
          shiftStartMoment.clone().add(bufferMinutes, "minutes")
        )
      ) {
        return "present";
      }
    }

    // If employee arrived very early (before the allowed check-in time)
    return "present";
  }

  // Calculate late threshold with grace period
  let lateThresholdMoment = scheduledStartMoment.clone();
  const gracePolicy = hrSettings.attendancePolicy?.graceTime;

  if (gracePolicy?.enabled && gracePolicy.minutes > 0) {
    lateThresholdMoment.add(gracePolicy.minutes, "minutes");
  }

  // Check if employee arrived on time (including grace period)
  const minutesLate = checkInMoment.diff(scheduledStartMoment, "minutes");

  // Determine final status
  if (checkInMoment.isAfter(lateThresholdMoment)) {
    const latePolicy = hrSettings.attendancePolicy?.lateArrival || {
      afterGracePeriod: "late",
    };

    switch (latePolicy.afterGracePeriod) {
      case "halfDay":
        return "halfDay";
      case "absent":
        return "absent";
      case "deduction":
      case "warning":
      default:
        return "late";
    }
  }

  return "present";
}

function filterValidPunches(punches, checkInStartTime, dateStr) {
  return punches.filter((punch) => {
    const punchTime = moment(punch.checkTime);
    const punchHour = punchTime.hour();
    const punchMinute = punchTime.minute();

    // Filter out punches that are clearly invalid (e.g., after midnight but before reasonable early hours)
    if (punchHour >= 0 && punchHour < 5) {
      // Only allow very early punches if they're within 3 hours of the standard check-in start
      const checkInStart = moment(
        `${dateStr} ${checkInStartTime}`,
        "YYYY-MM-DD HH:mm"
      );
      const nextDayCheckInStart = checkInStart.clone().add(1, "day");
      const timeDiffHours = Math.abs(
        punchTime.diff(nextDayCheckInStart, "hours")
      );

      if (timeDiffHours > 3) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Intelligent check-in/out determination based on work schedule and existing records
 */
function determineCheckInOut(
  validPunches,
  checkInStartTime,
  dateStr,
  existingRecord = null
) {
  if (validPunches.length === 0) {
    return { checkIn: "--", checkOut: "--", checkInPunch: null };
  }

  const checkInStartMoment = moment(
    `${dateStr} ${checkInStartTime}`,
    "YYYY-MM-DD HH:mm"
  );

  if (validPunches.length === 1) {
    const singlePunch = validPunches[0];
    const punchTime = moment(singlePunch.checkTime);
    const workEndTime = checkInStartMoment.clone().add(9, "hours"); // Assume 9-hour workday

    // If we have an existing record with check-in but no check-out
    if (
      existingRecord &&
      existingRecord.checkIn &&
      existingRecord.checkIn !== "--" &&
      (existingRecord.checkOut === "--" || !existingRecord.checkOut)
    ) {
      const existingCheckInTime = moment(
        `${dateStr} ${existingRecord.checkIn}`,
        "YYYY-MM-DD HH:mm"
      );

      // If punch is after existing check-in and after midday, treat as check-out
      if (punchTime.isAfter(existingCheckInTime) && punchTime.hour() > 12) {
        return {
          checkIn: existingRecord.checkIn, // Keep existing check-in
          checkOut: punchTime.format("HH:mm"), // New punch as check-out
          checkInPunch: null, // We're not changing check-in
        };
      }
    }

    // For NEW records, check if this is likely a check-out time based on hour
    if (!existingRecord || existingRecord.isNew !== false) {
      // Evening punches (after 6 PM) are very likely check-out times
      if (punchTime.hour() >= 18) {
        // Return with no check-in (indicating absent for morning) but check-out recorded
        return {
          checkIn: "--",
          checkOut: punchTime.format("HH:mm"),
          checkInPunch: null,
        };
      }
    }

    // If punch is before 2 PM, treat as check-in
    if (punchTime.isBefore(workEndTime) && punchTime.hour() < 14) {
      // Treat as check-in
      return {
        checkIn: punchTime.format("HH:mm"),
        checkOut: existingRecord?.checkOut || "--",
        checkInPunch: singlePunch,
      };
    } else {
      // Late evening punch without existing check-in - likely missed morning check-in
      return {
        checkIn: punchTime.format("HH:mm"),
        checkOut: "--",
        checkInPunch: singlePunch,
      };
    }
  }

  // Multiple punches - use intelligent pairing
  const sortedPunches = validPunches.sort((a, b) =>
    moment(a.checkTime).diff(moment(b.checkTime))
  );

  // Find the punch closest to standard check-in time for check-in
  const punchesWithDistance = sortedPunches.map((punch) => ({
    punch,
    distanceFromStart: Math.abs(
      moment(punch.checkTime).diff(checkInStartMoment, "minutes")
    ),
  }));

  punchesWithDistance.sort((a, b) => a.distanceFromStart - b.distanceFromStart);
  const checkInPunch = punchesWithDistance[0].punch;
  const checkInTime = moment(checkInPunch.checkTime);

  // For check-out, find latest punch that's at least 30 minutes after check-in
  const minCheckOutTime = checkInTime.clone().add(30, "minutes");
  const validCheckOutPunches = sortedPunches.filter((punch) =>
    moment(punch.checkTime).isAfter(minCheckOutTime)
  );

  let checkOutTime = "--";
  if (validCheckOutPunches.length > 0) {
    // Get the latest valid punch as check-out
    const checkOutPunch = validCheckOutPunches[validCheckOutPunches.length - 1];
    checkOutTime = moment(checkOutPunch.checkTime).format("HH:mm");
  }

  return {
    checkIn: checkInTime.format("HH:mm"),
    checkOut: checkOutTime,
    checkInPunch: checkInPunch,
  };
}

export async function syncAttendanceData(body = {}) {
  try {
    let transactionResponse;
    try {
      // Wrap the API call in its own try/catch to provide more detailed error information

      // Ensure we have proper date format for API call
      const apiRequestBody = { ...body };

      // If we have a date range without proper time formatting, add 00:00:00 to both
      if (apiRequestBody.from && !apiRequestBody.from.includes(":")) {
        apiRequestBody.from = `${apiRequestBody.from} 00:00:00`;
      }
      if (apiRequestBody.to && !apiRequestBody.to.includes(":")) {
        apiRequestBody.to = `${apiRequestBody.to} 00:00:00`;
      }

      transactionResponse = await getAllTransactions(apiRequestBody);
    } catch (apiError) {
      console.error("❌ Failed to fetch transactions:", apiError.message);
      return {
        success: false,
        message: "Failed to fetch transactions from SmartIn API",
        error: apiError.message,
        requestDetails: {
          from: body.from,
          to: body.to,
          pageSize: body.pageSize,
        },
      };
    }

    if (
      !transactionResponse?.data?.data ||
      transactionResponse.data.data.length === 0
    ) {
      return {
        success: true,
        message: "No transaction data found for the specified period.",
      };
    }

    const transactions = transactionResponse.data.data;

    const employeeDailyPunches = {};
    for (const t of transactions) {
      if (!t.empNo || !t.checkTime) continue;
      const empId = t.empNo;
      const dateStr = moment(t.checkTime).format("YYYY-MM-DD");
      if (!employeeDailyPunches[empId]) employeeDailyPunches[empId] = {};
      if (!employeeDailyPunches[empId][dateStr])
        employeeDailyPunches[empId][dateStr] = [];
      employeeDailyPunches[empId][dateStr].push(t);
    }

    await dbConnect();

    // Update expired leave status for employees whose leave has ended
    let requestedDate = null;
    if (body.from) {
      const rawInput = body.from;
      const datePart = rawInput.split(" ")[0].split("T")[0];
      requestedDate = moment.utc(datePart).format("YYYY-MM-DD");

      // Update expired leave status based on the requested date
      const leaveUpdateResult = await updateExpiredLeaveStatus(requestedDate);
      console.log(`📅 Leave status update: ${leaveUpdateResult.message}`);
    }

    const syncResults = {
      processedDays: 0,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
      errorDetails: [],
    };

    let results = []; // Array to collect all saved records

    for (const empNo in employeeDailyPunches) {
      for (const dateStr in employeeDailyPunches[empNo]) {
        if (requestedDate && dateStr !== requestedDate) continue; // Only process requested date

        try {
          const dailyTransactions = employeeDailyPunches[empNo][dateStr].sort(
            (a, b) => moment(a.checkTime).diff(moment(b.checkTime))
          );

          const employee = await Employee.findOne({
            attendanceId: empNo,
            removed: false,
            isSystem: false,
            isActive: true,
          }).populate("company");

          if (!employee) {
            syncResults.errors++;
            syncResults.errorDetails.push({
              empNo,
              date: dateStr,
              error: `Employee not found`,
            });
            continue; // Skip to next iteration
          }

          const hrSettings = employee.company
            ? await HrSetting.findOne({
                company: employee.company._id,
                isActive: true,
              })
            : null;

          // Create a consistent UTC date for MongoDB queries
          const utcStartOfDay = moment.utc(dateStr).startOf("day");
          const utcEndOfDay = moment.utc(dateStr).endOf("day");

          // Process current day attendance - use date range query instead of exact match
          let attendanceRecord = await Attendance.findOne({
            employee: employee._id,
            date: {
              $gte: utcStartOfDay.toDate(),
              $lte: utcEndOfDay.toDate(),
            },
          });

          // Skip updating if attendance has manual edits
          if (
            attendanceRecord &&
            (attendanceRecord.isManualEditCheckIn ||
              attendanceRecord.isManualEditCheckOut)
          ) {
            console.log(
              `⚠️ Skipping update for employee ${empNo} on ${dateStr} - manual edits detected`
            );
            results.push({
              empNo: empNo,
              employeeName: `${employee.firstName} ${
                employee.lastName || ""
              }`.trim(),
              date: dateStr,
              checkIn: attendanceRecord.checkIn,
              checkOut: attendanceRecord.checkOut,
              status: attendanceRecord.status,
              recordType: "SKIPPED - MANUAL EDIT",
              punchCount: dailyTransactions.length,
            });
            syncResults.skipped = (syncResults.skipped || 0) + 1;
            continue; // Skip to next employee/date
          }

          if (!attendanceRecord) {
            // Create a consistent UTC date for new records
            const companyTimezone =
              hrSettings?.systemSettings?.timezone || "UTC";
            const attendanceDate = createLocalDate(dateStr, companyTimezone);

            attendanceRecord = new Attendance({
              employee: employee._id,
              date: attendanceDate,
              checkIn: "--",
              checkOut: "--",
              status: "absent",
              // ...other required fields...
            });
          }

          // Set required fields
          attendanceRecord.empNo = empNo;
          attendanceRecord.name = `${employee.firstName} ${
            employee.lastName || ""
          }`.trim();
          attendanceRecord.company = employee.company?._id;
          attendanceRecord.department = employee.department;
          // Use company's timezone to calculate dayOfWeek to avoid timezone issues
          const companyTimezone = hrSettings?.systemSettings?.timezone || "UTC";
          const dateInCompanyTZ = moment.tz(
            dateStr,
            "YYYY-MM-DD",
            companyTimezone
          );
          attendanceRecord.dayOfWeek = dateInCompanyTZ.format("dddd");
          attendanceRecord.month = dateInCompanyTZ.month() + 1;
          attendanceRecord.year = dateInCompanyTZ.year();

          // Get the day of week for checking working days and alternative week off
          const dayOfWeek = dateInCompanyTZ.format("dddd").toLowerCase();

          // Check if this date falls on an alternative week off
          if (
            hrSettings?.holidayPolicy?.isAlternativeWeekOff &&
            hrSettings?.holidayPolicy?.alternativeWeekOffDate
          ) {
            const alternativeWeekOffDate = moment.utc(
              hrSettings.holidayPolicy.alternativeWeekOffDate
            );
            const currentDate = moment.utc(dateStr, "YYYY-MM-DD");

            // Calculate the number of weeks between the reference date and current date
            const weeksDiff = currentDate.diff(alternativeWeekOffDate, "weeks");

            // Get the day of week for the alternative week off reference date
            const alternativeWeekOffDay = alternativeWeekOffDate
              .format("dddd")
              .toLowerCase();

            // Check if current date is on alternative week (even weeks from reference)
            // and matches the alternative week off day
            if (
              weeksDiff >= 0 &&
              weeksDiff % 2 === 0 &&
              dayOfWeek === alternativeWeekOffDay
            ) {
              console.log(
                `⏭️ Skipping attendance for employee ${employee.firstName} ${employee.lastName} on ${dateStr} (${dayOfWeek}) - alternative week off`
              );
              results.push({
                empNo: empNo,
                employeeName: `${employee.firstName} ${
                  employee.lastName || ""
                }`.trim(),
                date: dateStr,
                checkIn: "--",
                checkOut: "--",
                status: "alternativeWeekOff",
                recordType: "SKIPPED - ALTERNATIVE WEEK OFF",
                punchCount: dailyTransactions.length,
              });
              syncResults.skipped = (syncResults.skipped || 0) + 1;
              continue; // Skip to next employee/date
            }
          }

          const checkInStart =
            hrSettings?.workingHours?.standardWorkDay?.checkInStart || "09:00";
          const checkInStartMoment = moment(
            `${dateStr} ${checkInStart}`,
            "YYYY-MM-DD HH:mm"
          );

          // Improved logic to handle multiple punches and determine check-in/out intelligently
          if (dailyTransactions.length > 0) {
            // Filter out invalid punches (late night entries, etc.)
            const validPunches = filterValidPunches(
              dailyTransactions,
              checkInStart,
              dateStr
            );

            if (validPunches.length === 0) {
              attendanceRecord.status = "absent";
              attendanceRecord.checkIn = "--";
              attendanceRecord.checkOut = "--";
            } else {
              // Use intelligent check-in/out determination
              const { checkIn, checkOut, checkInPunch } = determineCheckInOut(
                validPunches,
                checkInStart,
                dateStr,
                attendanceRecord // Pass existing record to help determine if punch is check-in or check-out
              );

              attendanceRecord.checkIn = checkIn;
              attendanceRecord.checkOut = checkOut;

              // Calculate working hours based on employee's shift type
              if (checkIn !== "--" && checkOut !== "--") {
                attendanceRecord.workingHours = calculateWorkingHoursForShift(
                  checkIn,
                  checkOut,
                  hrSettings,
                  employee.shiftType || "morning"
                );
              } else {
                attendanceRecord.workingHours = 0;
              }

              // Determine status based on the actual check-in punch that we determined
              let statusSource = "";
              let statusCheckTime = "";

              if (checkInPunch) {
                statusSource = "check-in punch";
                statusCheckTime = moment(checkInPunch.checkTime).format(
                  "HH:mm:ss"
                );

                attendanceRecord.status = determineAttendanceStatus(
                  checkInPunch.checkTime,
                  hrSettings,
                  employee.firstName,
                  employee.shiftType || "morning"
                );
              } else {
                // Fallback to earliest punch if no specific check-in punch identified
                const sortedValidPunches = validPunches.sort((a, b) =>
                  moment(a.checkTime).diff(moment(b.checkTime))
                );

                statusSource = "earliest punch (fallback)";
                statusCheckTime = moment(
                  sortedValidPunches[0].checkTime
                ).format("HH:mm:ss");

                attendanceRecord.status = determineAttendanceStatus(
                  sortedValidPunches[0].checkTime,
                  hrSettings,
                  employee.firstName,
                  employee.shiftType || "morning"
                );
              }
            }
          } else {
            attendanceRecord.status = "absent";
            attendanceRecord.checkIn = "--";
            attendanceRecord.checkOut = "--";
            attendanceRecord.workingHours = 0; // No working hours for absent
          }

          // Check if employee is on leave for this date (check regardless of isOnLeave flag)
          const leaveStatus = await checkEmployeeLeaveStatus(
            employee._id,
            dateStr
          );

          if (leaveStatus) {
            console.log(
              `📅 Employee ${employee.firstName} has approved leave on ${dateStr}:`,
              {
                leaveId: leaveStatus._id,
                startDate: moment(leaveStatus.startDate).format("YYYY-MM-DD"),
                endDate: moment(leaveStatus.endDate).format("YYYY-MM-DD"),
                isHalfDay: leaveStatus.isHalfDay,
              }
            );

            // Employee is on approved leave for this date
            if (leaveStatus.isHalfDay) {
              // Handle half-day leave
              attendanceRecord.status = "halfDay";
              console.log(
                `✅ Employee ${employee.firstName} is on half-day leave on ${dateStr}`
              );
              // Keep existing check-in/out times if any punches exist
              // Half-day logic: if first half leave, they should check in after noon
              // if second half leave, they should check out before noon
            } else {
              // Full day leave
              attendanceRecord.status = "leave";
              attendanceRecord.checkIn = "--";
              attendanceRecord.checkOut = "--";
              attendanceRecord.workingHours = 0;
              console.log(
                `✅ Employee ${employee.firstName} is on full leave on ${dateStr}`
              );
            }

            // Ensure employee is marked as on leave if they have active leave
            if (!employee.isOnLeave) {
              await Employee.findByIdAndUpdate(employee._id, {
                isOnLeave: true,
              });
              console.log(
                `🔄 Updated isOnLeave to true for employee ${employee.firstName} ${employee.lastName}`
              );
            }
          } else if (employee.isOnLeave) {
            // Employee is marked as on leave but has no leave for this specific date
            // Only update the flag if they have NO active leave covering today or future
            const today = moment.utc().startOf("day").toDate();
            const anyActiveLeave = await Request.findOne({
              employee: employee._id,
              category: "leave",
              status: "APPROVED",
              removed: false,
              "details.endDate": { $gte: today }, // Check against TODAY, not sync date
            });

            console.log(
              `🔍 Employee ${employee.firstName} marked as on leave but no leave for sync date ${dateStr}:`,
              {
                hasActiveLeaveTODAY: !!anyActiveLeave,
                activeLeaveEndDate: anyActiveLeave?.details?.endDate
                  ? moment(anyActiveLeave.details.endDate).format("YYYY-MM-DD")
                  : null,
                syncDate: dateStr,
                actualToday: moment.utc().format("YYYY-MM-DD"),
              }
            );

            if (!anyActiveLeave) {
              // No active leave found as of today, update the flag
              await Employee.findByIdAndUpdate(employee._id, {
                isOnLeave: false,
              });
              console.log(
                `🔄 Updated isOnLeave to false for employee ${employee.firstName} ${employee.lastName} - no active leave as of today`
              );
            } else {
              console.log(
                `📅 Employee ${employee.firstName} ${employee.lastName} still has active leave - keeping isOnLeave=true`
              );
            }
          }

          const savedRecord = await attendanceRecord.save();

          // Collect the saved record data for return
          results.push({
            empNo: empNo,
            employeeName: attendanceRecord.name,
            date: dateStr,
            checkIn: attendanceRecord.checkIn,
            checkOut: attendanceRecord.checkOut,
            status: attendanceRecord.status,
            recordType: attendanceRecord.isNew !== false ? "NEW" : "UPDATE",
            punchCount: dailyTransactions.length,
          });

          syncResults.processedDays++;

          // Track created vs updated
          if (attendanceRecord.isNew === false) {
            syncResults.updated++;
          } else {
            syncResults.created++;
          }
        } catch (error) {
          console.error(
            `❌ Error processing day ${dateStr} for employee ${empNo}:`,
            error
          );
          syncResults.errors++;
          syncResults.errorDetails.push({
            empNo,
            date: dateStr,
            error: error.message,
          });
        }
      }
    }

    // Handle employees missing from transaction response (mark as absent)
    if (requestedDate) {
      // Get all employees that should be tracked for attendance
      const allEmployees = await Employee.find({
        removed: false,
        isSystem: false,
        isActive: true,
      }).populate("company");
      const processedEmployeeIds = Object.keys(employeeDailyPunches);

      for (const employee of allEmployees) {
        // Skip if this employee already had transactions
        if (processedEmployeeIds.includes(employee.attendanceId)) {
          continue;
        }

        try {
          // Create consistent UTC date range for MongoDB query
          const utcStartOfDay = moment.utc(requestedDate).startOf("day");
          const utcEndOfDay = moment.utc(requestedDate).endOf("day");

          // Check if attendance record already exists using date range
          let attendanceRecord = await Attendance.findOne({
            employee: employee._id,
            date: {
              $gte: utcStartOfDay.toDate(),
              $lte: utcEndOfDay.toDate(),
            },
          });

          // Skip updating if attendance has manual edits
          if (
            attendanceRecord &&
            (attendanceRecord.isManualEditCheckIn ||
              attendanceRecord.isManualEditCheckOut)
          ) {
            console.log(
              `⚠️ Skipping absent update for employee ${employee.attendanceId} on ${requestedDate} - manual edits detected`
            );
            results.push({
              empNo: employee.attendanceId,
              employeeName: `${employee.firstName} ${
                employee.lastName || ""
              }`.trim(),
              date: requestedDate,
              checkIn: attendanceRecord.checkIn,
              checkOut: attendanceRecord.checkOut,
              status: attendanceRecord.status,
              recordType: "SKIPPED - MANUAL EDIT",
              punchCount: 0,
            });
            syncResults.skipped = (syncResults.skipped || 0) + 1;
            continue; // Skip to next employee
          }

          if (!attendanceRecord) {
            // Get company's HR settings for timezone
            const employeeHrSettings = employee.company
              ? await HrSetting.findOne({
                  company: employee.company._id,
                  isActive: true,
                })
              : null;
            const companyTimezone =
              employeeHrSettings?.systemSettings?.timezone;
            attendanceRecord = new Attendance({
              employee: employee._id,
              date: createLocalDate(requestedDate, companyTimezone),
              checkIn: "--",
              checkOut: "--",
              status: "absent",
              workingHours: 0,
            });
          } else {
            // Update existing record to mark as absent
            attendanceRecord.checkIn = "--";
            attendanceRecord.checkOut = "--";
            attendanceRecord.status = "absent";
            attendanceRecord.workingHours = 0;
          }

          // Set required fields
          attendanceRecord.empNo = employee.attendanceId;
          attendanceRecord.name = `${employee.firstName} ${
            employee.lastName || ""
          }`.trim();
          attendanceRecord.company = employee.company?._id;
          attendanceRecord.department = employee.department;
          // Get company's HR settings for timezone
          const employeeHrSettings = employee.company
            ? await HrSetting.findOne({
                company: employee.company._id,
                isActive: true,
              })
            : null;
          const companyTimezone =
            employeeHrSettings?.systemSettings?.timezone || "UTC";
          const dateInCompanyTZ = moment.tz(
            requestedDate,
            "YYYY-MM-DD",
            companyTimezone
          );
          attendanceRecord.dayOfWeek = dateInCompanyTZ.format("dddd");
          attendanceRecord.month = dateInCompanyTZ.month() + 1;
          attendanceRecord.year = dateInCompanyTZ.year();

          // Check if this day is a working day for the employee's shift
          const dayOfWeek = dateInCompanyTZ.format("dddd").toLowerCase();
          const employeeShift = employeeHrSettings?.shifts?.find(
            (shift) => shift.shiftType === employee.shiftType
          );

          // Skip marking as absent if it's not a working day for this employee
          if (employeeShift && !employeeShift.workingDays.includes(dayOfWeek)) {
            console.log(
              `⏭️ Skipping absent record for employee ${employee.firstName} ${employee.lastName} on ${requestedDate} (${dayOfWeek}) - not a working day for shift ${employee.shiftType}`
            );
            syncResults.skipped = (syncResults.skipped || 0) + 1;
            continue; // Skip to next employee
          }

          // Also check weekly schedule if no shift or shift doesn't have this day
          const weeklySchedule =
            employeeHrSettings?.workingHours?.weeklySchedule?.[dayOfWeek];
          if (
            !employeeShift &&
            weeklySchedule &&
            !weeklySchedule.isWorkingDay
          ) {
            console.log(
              `⏭️ Skipping absent record for employee ${employee.firstName} ${employee.lastName} on ${requestedDate} (${dayOfWeek}) - not a working day per weekly schedule`
            );
            syncResults.skipped = (syncResults.skipped || 0) + 1;
            continue; // Skip to next employee
          }

          // Check if this date falls on an alternative week off
          if (
            employeeHrSettings?.holidayPolicy?.isAlternativeWeekOff &&
            employeeHrSettings?.holidayPolicy?.alternativeWeekOffDate
          ) {
            const alternativeWeekOffDate = moment.utc(
              employeeHrSettings.holidayPolicy.alternativeWeekOffDate
            );
            const currentDate = moment.utc(requestedDate, "YYYY-MM-DD");

            // Calculate the number of weeks between the reference date and current date
            const weeksDiff = currentDate.diff(alternativeWeekOffDate, "weeks");

            // Get the day of week for the alternative week off reference date
            const alternativeWeekOffDay = alternativeWeekOffDate
              .format("dddd")
              .toLowerCase();

            // Check if current date is on alternative week (even weeks from reference)
            // and matches the alternative week off day
            if (
              weeksDiff >= 0 &&
              weeksDiff % 2 === 0 &&
              dayOfWeek === alternativeWeekOffDay
            ) {
              console.log(
                `⏭️ Skipping absent record for employee ${employee.firstName} ${employee.lastName} on ${requestedDate} (${dayOfWeek}) - alternative week off`
              );
              syncResults.skipped = (syncResults.skipped || 0) + 1;
              continue; // Skip to next employee
            }
          }

          // Check if employee is on leave for this date (for employees with no punches)
          // Check regardless of isOnLeave flag to ensure accurate status
          const leaveStatus = await checkEmployeeLeaveStatus(
            employee._id,
            requestedDate
          );

          if (leaveStatus) {
            console.log(
              `📅 Employee ${employee.firstName} (no punches) has approved leave on ${requestedDate}:`,
              {
                leaveId: leaveStatus._id,
                startDate: moment(leaveStatus.startDate).format("YYYY-MM-DD"),
                endDate: moment(leaveStatus.endDate).format("YYYY-MM-DD"),
                isHalfDay: leaveStatus.isHalfDay,
              }
            );

            // Employee is on approved leave for this date
            if (leaveStatus.isHalfDay) {
              // Handle half-day leave
              attendanceRecord.status = "halfDay";
              console.log(
                `✅ Employee ${employee.firstName} is on half-day leave on ${requestedDate} (no punches)`
              );
            } else {
              // Full day leave
              attendanceRecord.status = "leave";
              console.log(
                `✅ Employee ${employee.firstName} is on full leave on ${requestedDate} (no punches)`
              );
            }
            // Keep checkIn and checkOut as "--" since no punches
            attendanceRecord.workingHours = 0;

            // Ensure employee is marked as on leave if they have active leave
            if (!employee.isOnLeave) {
              await Employee.findByIdAndUpdate(employee._id, {
                isOnLeave: true,
              });
              console.log(
                `🔄 Updated isOnLeave to true for employee ${employee.firstName} ${employee.lastName} (no punches)`
              );
            }
          } else if (employee.isOnLeave) {
            // Employee is marked as on leave but has no leave for this specific date (no punches scenario)
            // Only update the flag if they have NO active leave covering today or future
            const today = moment.utc().startOf("day").toDate();
            const anyActiveLeave = await Request.findOne({
              employee: employee._id,
              category: "leave",
              status: "APPROVED",
              removed: false,
              "details.endDate": { $gte: today }, // Check against TODAY, not sync date
            });

            console.log(
              `🔍 Employee ${employee.firstName} (no punches) marked as on leave but no leave for sync date ${requestedDate}:`,
              {
                hasActiveLeaveTODAY: !!anyActiveLeave,
                activeLeaveEndDate: anyActiveLeave?.details?.endDate
                  ? moment(anyActiveLeave.details.endDate).format("YYYY-MM-DD")
                  : null,
                syncDate: requestedDate,
                actualToday: moment.utc().format("YYYY-MM-DD"),
              }
            );

            if (!anyActiveLeave) {
              // No active leave found as of today, update the flag
              await Employee.findByIdAndUpdate(employee._id, {
                isOnLeave: false,
              });
              console.log(
                `🔄 Updated isOnLeave to false for employee ${employee.firstName} ${employee.lastName} - no active leave as of today (no punches)`
              );
            } else {
              console.log(
                `📅 Employee ${employee.firstName} ${employee.lastName} still has active leave - keeping isOnLeave=true (no punches)`
              );
            }
          }

          // Save the record (absent or on leave)
          const savedRecord = await attendanceRecord.save();

          // Add to results
          results.push({
            empNo: employee.attendanceId,
            employeeName: attendanceRecord.name,
            date: requestedDate,
            checkIn: attendanceRecord.checkIn,
            checkOut: attendanceRecord.checkOut,
            status: attendanceRecord.status, // Use actual saved status (could be absent, onLeave, or halfDay)
            recordType: attendanceRecord.isNew !== false ? "NEW" : "UPDATE",
            punchCount: 0,
          });

          syncResults.processedDays++;

          // Track created vs updated
          if (attendanceRecord.isNew === false) {
            syncResults.updated++;
          } else {
            syncResults.created++;
          }
        } catch (error) {
          console.error(
            `❌ Error processing missing employee ${employee.attendanceId}:`,
            error
          );
          syncResults.errors++;
          syncResults.errorDetails.push({
            empNo: employee.attendanceId,
            date: requestedDate,
            error: error.message,
          });
        }
      }
    }

    return {
      success: true,
      message: `Sync completed - ${results.length} records processed`,
      stats: syncResults,
      result: results, // Return array of all saved records
      summary: {
        totalRecords: results.length,
        newRecords: results.filter((r) => r.recordType === "NEW").length,
        updatedRecords: results.filter((r) => r.recordType === "UPDATE").length,
        recordsWithCheckOut: results.filter((r) => r.checkOut !== "--").length,
        recordsWithoutCheckOut: results.filter((r) => r.checkOut === "--")
          .length,
        absentRecords: results.filter((r) => r.status === "absent").length,
        presentRecords: results.filter((r) => r.status !== "absent").length,
      },
    };
  } catch (error) {
    console.error("❌ Main sync function failed:", error);
    throw new Error(`Sync failed: ${error.message}`);
  }
}

/**
 * Standalone function to update expired leave status for all employees
 * Can be called independently or as a scheduled job
 */
export async function updateEmployeeLeaveStatus(targetDate = null) {
  try {
    await dbConnect();

    // Use today if no target date provided
    const checkDate = targetDate || moment().format("YYYY-MM-DD");

    const result = await updateExpiredLeaveStatus(checkDate);

    return {
      success: true,
      message: `Leave status update completed for ${checkDate}`,
      ...result,
    };
  } catch (error) {
    console.error("❌ Leave status update failed:", error);
    return {
      success: false,
      message: `Leave status update failed: ${error.message}`,
      error: error.message,
      updatedCount: 0,
    };
  }
}
