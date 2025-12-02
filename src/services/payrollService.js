import mongoose from "mongoose";
import Allowance from "@/models/Allowance";
import Deduction from "@/models/Deduction";
import Employee from "@/models/User";
import HrSetting from "@/models/hrSetting";
import Attendance from "@/models/Attendance";
import GeneralSetting from "@/models/GeneralSetting";
import Fine from "@/models/Fine";

const toObjectId = (id) => {
  try {
    return new mongoose.Types.ObjectId(String(id));
  } catch {
    return null;
  }
};

const round2 = (n) => {
  const num = Number(n || 0);
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export async function getMonthPeriod(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    throw new Error("Invalid year or month");
  }

  // Fetch general settings for payroll period dates
  const generalSetting = await GeneralSetting.findOne().lean();
  const startDay = generalSetting?.payrollMonthStart || 1;
  const endDay = generalSetting?.payrollMonthEnd || 31;

  // Calculate period start and end based on settings
  let periodStart, periodEnd;

  if (startDay === 1 && endDay === 31) {
    // Standard month start to end
    periodStart = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
    periodEnd = new Date(Date.UTC(y, m, 0, 23, 59, 59));
  } else {
    // Custom payroll period (e.g., 26th to 25th)
    periodStart = new Date(Date.UTC(y, m - 1, startDay, 0, 0, 0));

    // If end day is less than start day, it means period spans to next month
    if (endDay < startDay) {
      periodEnd = new Date(Date.UTC(y, m, endDay, 23, 59, 59));
    } else {
      periodEnd = new Date(Date.UTC(y, m - 1, endDay, 23, 59, 59));
    }
  }

  return { periodStart, periodEnd };
}
function splitAllowances(grossSalary, allowanceDefs) {
  const allowanceList = [];
  let baseSalary = 0;

  const gross = Number(grossSalary || 0);
  if (!gross || gross <= 0) {
    return { baseSalary: 0, allowances: [] };
  }

  // Deduplicate allowance definitions by name and value to prevent duplicates
  const uniqueAllowances = [];
  const seen = new Set();

  for (const a of allowanceDefs || []) {
    if (!a?.active || a?.removed) continue;

    const key = `${a.name || ""}-${a.type || "Fixed"}-${a.value || 0}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueAllowances.push(a);
    }
  }

  for (const a of uniqueAllowances) {
    const type = a?.type || "Fixed";
    const val = Number(a?.value || 0);
    let amount = 0;
    if (type === "Percentage") amount = (gross * val) / 100;
    else amount = val;

    amount = round2(amount);

    // Identify base/basic component by name containing "basic"
    if (typeof a?.name === "string" && /\bbasic\b/i.test(a.name)) {
      baseSalary += amount;
    } else {
      allowanceList.push({ name: a?.name || "Allowance", amount });
    }
  }

  return { baseSalary: round2(baseSalary), allowances: allowanceList };
}

function computeDeductions(
  baseAmount,
  deductions,
  attendanceData = null,
  periodStart = null,
  periodEnd = null,
  payrollMonth = null,
  payrollYear = null
) {
  const base = Number(baseAmount || 0);
  const list = [];

  // Deduplicate deduction definitions by name and value to prevent duplicates
  const uniqueDeductions = [];
  const seen = new Set();

  for (const d of deductions || []) {
    if (!d?.active || d?.removed) continue;

    const key = `${d.name || ""}-${d.type || "Fixed"}-${d.value || 0}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDeductions.push(d);
    }
  }

  for (const d of uniqueDeductions) {
    // Skip if addInSalary is false (means it's a deduction, not addition)
    if (d.addInSalary === false) continue;

    const type = d?.type || "Fixed";
    const val = Number(d?.value || 0);
    let amount = 0;

    // Check if it's a day-based deduction
    if (d.daysBased && d.workingDays && d.workingDays.length > 0) {
      // Calculate deduction based on working days
      const ratePerDay = Number(d.ratePerDay || 0);

      // Count how many days in the calendar month match the working days
      let matchingDaysCount = 0;

      // Use payroll month and year instead of current date
      const year = payrollYear || new Date().getUTCFullYear();
      const month = payrollMonth ? payrollMonth - 1 : new Date().getUTCMonth(); // Convert to 0-based month

      // Get days in the calendar month
      const daysInCalendarMonth = new Date(
        Date.UTC(year, month + 1, 0)
      ).getUTCDate();

      const workingDaysSet = new Set(
        d.workingDays.map((day) => day.toLowerCase())
      );

      // Count working days in the entire calendar month
      for (let day = 1; day <= daysInCalendarMonth; day++) {
        const date = new Date(Date.UTC(year, month, day));
        const dayOfWeek = date
          .toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })
          .toLowerCase();
        if (workingDaysSet.has(dayOfWeek)) {
          matchingDaysCount++;
        }
      }

      amount = matchingDaysCount * ratePerDay;

      list.push({
        name: d?.name || "Deduction",
        amount: round2(amount),
        daysBased: d.daysBased || false,
        workingDays: d.workingDays || [],
        ratePerDay: round2(ratePerDay),
        days: matchingDaysCount,
        rate: round2(ratePerDay),
        type: "day-based",
      });
    } else {
      // Standard fixed or percentage deduction
      if (type === "Percentage") amount = (base * val) / 100;
      else amount = val;

      list.push({
        name: d?.name || "Deduction",
        amount: round2(amount),
        daysBased: d.daysBased || false,
        workingDays: d.workingDays || [],
        ratePerDay: d.ratePerDay || 0,
        days: 1, // Default to 1 for non-day-based deductions
        rate: round2(amount), // Rate equals amount for fixed/percentage
        type: type === "Percentage" ? "percentage" : "fixed",
      });
    }
  }
  return list;
}

function summarizeRun(slips) {
  const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const sumEarn = (s) =>
    (s.allowances || []).reduce((a, e) => a + toNum(e.amount), 0);
  const sumDed = (s) =>
    (s.deductions || []).reduce((a, d) => a + toNum(d.amount), 0);

  const totals = (slips || []).reduce(
    (acc, s) => {
      const gross = toNum(s.baseSalary) + sumEarn(s);
      const deds = sumDed(s);
      acc.gross += gross;
      acc.deductions += deds;
      acc.net += gross - deds;
      return acc;
    },
    { employees: slips?.length || 0, gross: 0, deductions: 0, net: 0 }
  );

  // Round to 2 decimals for consistency
  totals.gross = round2(totals.gross);
  totals.deductions = round2(totals.deductions);
  totals.net = round2(totals.net);

  return totals;
}

export async function calculatePayroll({
  // companyId,
  month,
  year,
  employeeIds = null,
}) {
  // const companyObjectId = toObjectId(companyId);
  // if (!companyObjectId) throw new Error("Invalid companyId");
  const { periodStart, periodEnd } = await getMonthPeriod(year, month);

  // Load all company-level allowance/deduction definitions once
  const [allAllowances, allDeductions, generalSetting] = await Promise.all([
    Allowance.find({
      // companyId: companyObjectId,
      active: true,
      removed: false,
    }).lean(),
    Deduction.find({
      // companyId: companyObjectId,
      active: true,
      removed: false,
    }).lean(),
    GeneralSetting.findOne().lean(),
  ]);
  const allowanceMap = new Map(
    (allAllowances || []).map((a) => [String(a._id), a])
  );
  const deductionMap = new Map(
    (allDeductions || []).map((d) => [String(d._id), d])
  );

  // Get PF percentage from general settings - applies to all employees
  const pfPercentage = Number(generalSetting?.providentFundPercentage || 0);

  // Build employee query
  const query = {
    // company: companyObjectId,
    status: { $in: ["Active", "Probation"] },
    $or: [{ removed: false }, { removed: { $exists: false } }],
  };
  if (Array.isArray(employeeIds) && employeeIds.length > 0) {
    const ids = employeeIds.map((id) => toObjectId(id)).filter(Boolean);
    if (ids.length) query._id = { $in: ids };
  }
  // Only employees with a defined grossSalary
  query.grossSalary = { $gt: 0 };

  const employees = await Employee.find(query)
    .populate("company", "companyName")
    .populate("department", "title")
    .populate("designation", "title")
    .lean();

  // Preload attendance for the month for all employees to compute absences/lates
  const empIds = employees.map((e) => e._id).filter(Boolean);
  const monthNum = Number(month);
  const yearNum = Number(year);
  const attendanceByEmp = new Map();
  if (empIds.length) {
    const attendance = await Attendance.find({
      employee: { $in: empIds },
      month: monthNum,
      year: yearNum,
      removed: { $ne: true },
    })
      .select("employee status lateMinutes")
      .lean();

    for (const rec of attendance) {
      const key = String(rec.employee);
      const cur = attendanceByEmp.get(key) || { absent: 0, late: 0 };
      if (rec.status === "absent") cur.absent += 1;
      if (rec.status === "late") cur.late += 1;
      attendanceByEmp.set(key, cur);
    }
  }

  // Preload fines for the month for all employees
  // Use calendar month (not custom payroll period) for fine matching
  const finesByEmp = new Map();
  if (empIds.length) {
    const monthStart = new Date(Date.UTC(yearNum, monthNum - 1, 1, 0, 0, 0));
    const monthEnd = new Date(Date.UTC(yearNum, monthNum, 0, 23, 59, 59));

    const fines = await Fine.find({
      employeeId: { $in: empIds },
      status: "Approved",
      fineDate: {
        $gte: monthStart,
        $lte: monthEnd,
      },
      removed: { $ne: true },
    })
      .select("employeeId amount currency fineCategory description fineDate")
      .lean();

    console.log(
      `[Payroll] Found ${fines.length} approved fines for month ${yearNum}-${monthNum} (${monthStart} to ${monthEnd})`
    );
    if (fines.length > 0) {
      console.log("[Payroll] Sample fine:", JSON.stringify(fines[0], null, 2));
    }

    for (const fine of fines) {
      const key = String(fine.employeeId);
      const empFines = finesByEmp.get(key) || [];
      empFines.push(fine);
      finesByEmp.set(key, empFines);
    }
  }

  // Log a header for attendance summary
  try {
    console.log(
      `Payroll attendance summary for ${yearNum}-${String(monthNum).padStart(
        2,
        "0"
      )}`
    );
  } catch {}

  // Days in month for per-day wage calculation
  const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();

  // Cache hrSettings by companyId for efficiency
  const hrSettingCache = new Map();

  const slips = await Promise.all(
    employees.map(async (emp) => {
      // Fetch hrSetting for this employee's company (cache for reuse)
      const companyId = emp.company?._id || emp.company;
      let hrSetting = hrSettingCache.get(String(companyId));
      if (!hrSetting && companyId) {
        hrSetting = await HrSetting.findOne({ company: companyId }).lean();
        if (hrSetting) hrSettingCache.set(String(companyId), hrSetting);
      }
      const attendancePolicy = hrSetting?.attendancePolicy || {};
      const lateArrivalPolicy = attendancePolicy.lateArrival || {};

      // Use only definitions assigned to this employee (deduplicated)
      const assignedAllowanceIds = [
        ...new Set((emp.assignedAllowances || []).map((id) => String(id))),
      ];
      const assignedAllowanceDefs = assignedAllowanceIds
        .map((id) => allowanceMap.get(id))
        .filter(Boolean);

      const assignedDeductionIds = [
        ...new Set((emp.assignedDeductions || []).map((id) => String(id))),
      ];
      const assignedDeductionDefs = assignedDeductionIds
        .map((id) => deductionMap.get(id))
        .filter(Boolean);
      const { baseSalary, allowances } = splitAllowances(
        emp.grossSalary,
        assignedAllowanceDefs
      );

      // If no explicit basic allowance found, default basic = 60% of gross (fallback)
      const effectiveBase =
        baseSalary > 0
          ? baseSalary
          : round2(Number(emp.grossSalary || 0) * 0.6);

      // Fetch attendance records for this employee for day-based deductions
      const empAttendance = await Attendance.find({
        employee: emp._id,
        month: monthNum,
        year: yearNum,
        removed: { $ne: true },
      })
        .select("date status")
        .lean();

      const dedList = computeDeductions(
        effectiveBase,
        assignedDeductionDefs,
        empAttendance,
        periodStart,
        periodEnd,
        monthNum,
        yearNum
      );

      const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
      const allowancesTotal = round2(
        (allowances || []).reduce((a, e) => a + toNum(e.amount), 0)
      );
      const gross = round2(effectiveBase + allowancesTotal);

      // Attendance-based deductions
      const counts = attendanceByEmp.get(String(emp._id)) || {
        absent: 0,
        late: 0,
      };

      // Console the lates and absents for this employee
      try {
        const fullName = `${emp.firstName || emp.name || ""} ${
          emp.lastName || ""
        }`.trim();
        console.log(
          `[Payroll] ${fullName} (${emp.employeeId || emp._id}): absents=${
            counts.absent || 0
          }, lates=${counts.late || 0}`
        );
      } catch {}

      // Per-day wage for late deduction: use grossSalary/30 as per requirements
      const perDayForLate = Number(emp.grossSalary || 0) / 30;
      // Per-day wage for absents: keep using gross/daysInMonth for now
      const perDay = daysInMonth > 0 ? gross / daysInMonth : 0;

      // Absent deduction: all absents are deducted (leave status means paid leave, absent status means unpaid)
      const absentDays = Number(counts.absent || 0);
      // Always add absent deduction (even if 0) so it's available for editing
      dedList.push({
        name: `Absent Deduction (${absentDays} day${
          absentDays > 1 ? "s" : ""
        })`,
        amount: round2(absentDays * perDay),
        type: "attendance",
        days: absentDays,
        rate: round2(perDay),
      });

      // Late deduction logic using hrSetting
      const lateCount = Number(counts.late || 0);
      const daysLateForDeduction = Number(
        lateArrivalPolicy.daysLateForDeduction || 0
      );
      const deductionType = lateArrivalPolicy.deductionType || "perMinute";
      const deductionPerMinute = Number(
        lateArrivalPolicy.deductionPerMinute || 0
      );

      if (
        lateArrivalPolicy.afterGracePeriod === "deduction" &&
        lateCount > daysLateForDeduction
      ) {
        const extraLates = lateCount - daysLateForDeduction;
        console.log("extraLates", extraLates);
        if (deductionType === "perMinute" && deductionPerMinute > 0) {
          // Assume each late is 1 minute for simplicity, or you can sum actual late minutes if available
          let totalLateMinutes = 0;
          totalLateMinutes = extraLates; // fallback: 1 minute per late
          dedList.push({
            name: `Late Deduction (${extraLates} late, per minute)`,
            amount: round2(totalLateMinutes * deductionPerMinute),
            type: "attendance",
            days: extraLates,
            rate: round2(deductionPerMinute),
          });
        } else if (deductionType === "halfDay") {
          dedList.push({
            name: `Late Deduction (${extraLates} late, half day each)`,
            amount: round2(extraLates * perDayForLate * 0.5),
            type: "attendance",
            days: extraLates,
            rate: round2(perDayForLate * 0.5),
          });
        } else if (deductionType === "fullDay") {
          dedList.push({
            name: `Late Deduction (${extraLates} late, full day each)`,
            amount: round2(extraLates * perDayForLate),
            type: "attendance",
            days: extraLates,
            rate: round2(perDayForLate),
          });
        }
      }

      // Add fine deductions for this employee
      const empFines = finesByEmp.get(String(emp._id)) || [];
      console.log(
        `[Payroll] Employee ${emp.firstName} ${emp.lastName} (${emp._id}): ${empFines.length} fines`
      );
      if (empFines.length > 0) {
        console.log(
          `[Payroll] Fines for ${emp.firstName}:`,
          empFines.map((f) => ({
            category: f.fineCategory,
            amount: f.amount,
            date: f.fineDate,
          }))
        );
      }
      for (const fine of empFines) {
        dedList.push({
          name: `Fine - ${fine.fineCategory}: ${fine.description}`,
          amount: round2(Number(fine.amount || 0)),
          type: "fine",
        });
      }

      // Add Provident Fund (PF) deduction if percentage is set - calculated on base salary only
      if (pfPercentage > 0) {
        const pfAmount = round2((effectiveBase * pfPercentage) / 100);
        dedList.push({
          name: `Provident Fund (${pfPercentage}%)`,
          amount: pfAmount,
          type: "provident-fund",
        });
      }

      const totalDeductions = round2(
        (dedList || []).reduce((a, d) => a + toNum(d.amount), 0)
      );
      const net = round2(gross - totalDeductions);

      return {
        _id: String(emp._id),
        employee: {
          firstName: emp.firstName || emp.name || "",
          lastName: emp.lastName || "",
          employeeId: emp.employeeId || "",
        },
        baseSalary: effectiveBase,
        allowances,
        deductions: dedList,
        net,
        workingDays: daysInMonth,
        status: "DRAFT",
        details: {
          department: emp?.department?.title || "",
          designation: emp?.designation?.title || "",
          joiningDate: emp?.joiningDate || null,
          currency: emp?.currency || "PKR",
          workLocation: emp?.workLocation || "",
          employeeType: emp?.employmentType || "",
          gender: emp?.gender || "",
        },
      };
    })
  );

  const totals = summarizeRun(slips);

  return {
    _id: `pr_${year}_${month}`,
    year: Number(year),
    month: Number(month),
    periodStart,
    periodEnd,
    status: "DRAFT",
    totals,
    payslips: slips,
    note: "Auto-calculated from allowances and deductions",
    createdAt: new Date(),
  };
}
