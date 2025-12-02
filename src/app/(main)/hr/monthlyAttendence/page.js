"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import moment from "moment";
import axios from "axios";
import MarkAttendance from "@/components/ui/MarkAttendance";
import { ListLayout } from "@/components/layouts";
import { Button, Input, Skeleton, Tooltip, useDisclosure } from "@heroui/react";
import { Loader2, RefreshCcw, Search, X } from "lucide-react";
import { PrimaryButton } from "@/components/ui";
import { MonthlyAttendanceMetaData } from "@/utils/metaData";
import { useSearch } from "@/hooks/useDebounce";
import InputField from "@/components/reports/InputFiled";
import ExportDrawer from "@/components/ui/ExportDrawer";
import { useRouter } from "next/navigation";

export default function MonthlyAttendance() {
  const [attendance, setAttendance] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(moment());
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { searchTerm, debouncedSearchTerm, setSearchTerm } = useSearch("", 300);
  const router = useRouter();

  const daysInMonth = selectedMonth.daysInMonth();
  const monthDays = Array.from({ length: daysInMonth }, (_, i) =>
    moment(selectedMonth).startOf("month").add(i, "days")
  );

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/attendance", {
        params: {
          from: selectedMonth.startOf("month").format("YYYY-MM-DD"),
          to: selectedMonth.endOf("month").format("YYYY-MM-DD"),
          pageSize: 1000,
          search: debouncedSearchTerm || undefined,
        },
      });

      let raw = [];
      if (Array.isArray(res.data?.attendance)) raw = res.data.attendance;
      else if (Array.isArray(res.data?.data?.attendance))
        raw = res.data.data.attendance;
      else if (Array.isArray(res.data?.data)) raw = res.data.data;

      const grouped = {};
      raw.forEach((rec) => {
        const empKey =
          rec.empNo ||
          rec.user?.employeeId ||
          rec.user?._id ||
          rec.employee?.employeeId ||
          rec.employee?._id ||
          rec._id;

        if (!grouped[empKey]) {
          grouped[empKey] = {
            _id: empKey,
            empNo: rec.empNo || "",
            user: rec.user || rec.employee || { firstName: rec.name || "" },
            employee: rec.employee || null,
            attendance: {},
          };
        }

        if (rec.date) {
          const dateKey = moment(rec.date).format("YYYY-MM-DD");
          grouped[empKey].attendance[dateKey] = {
            status: rec.status || null,
            checkIn: rec.checkIn ?? "--",
            checkOut: rec.checkOut ?? "--",
            isManualEditCheckIn: rec.isManualEditCheckIn || false,
            isManualEditCheckOut: rec.isManualEditCheckOut || false,
          };
        }
      });

      setAttendance(Object.values(grouped));
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, debouncedSearchTerm]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchAttendance();
    } finally {
      setIsRefreshing(false);
    }
  };
  const LoadingSkeleton = () => (
    <>
      {[...Array(7)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
              </div>
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-8 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-12 rounded-lg" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-12 rounded-lg" />
          </td>
        </tr>
      ))}
    </>
  );
  const tableContainerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handlePreview = () => {
    if (!document.fullscreenElement) {
      tableContainerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  return (
    <ListLayout
      metaData={MonthlyAttendanceMetaData}
      showBack
      showHome
      handleRefresh={handleRefresh}
      actions={
        <div className="flex items-center gap-2">
          <InputField
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
            inputClass="h-[32px]"
          />
          <input
            type="month"
            value={selectedMonth.format("YYYY-MM")}
            onChange={(e) => setSelectedMonth(moment(e.target.value))}
            className="w-48 pl-3 pr-3 h-[32px] text-sm border border-gray-300 rounded-lg appearance-none
               text-gray-700 focus:outline-none focus:ring-0 focus:ring-blue-500 focus:border-blue-500
               hover:border-blue-400 transition"
          />
          <Button
            onPress={handlePreview}
            size="sm"
            color="primary"
            variant="shadow"
            className="cursor-pointer"
          >
            {isFullscreen ? "Exit Preview" : "Preview"}
          </Button>
          <ExportDrawer
            title="Export Attendence"
            ButtonName="Export"
            route="/api/attendance/export"
            status={[
              "present",
              "absent",
              "late",
              "halfDay",
              "leave",
              "holiday",
              "weekend",
              "onDuty",
              "workFromHome",
              "sick",
            ]}
            fileName="Attendance_Report"
          />

          {/* <PrimaryButton onClick={handleRefresh} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Refresh"}
          </PrimaryButton> */}
        </div>
      }
    >
      {/* Summary Card */}
      {attendance.length > 0 && (
        <div className=" bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-800">
                {attendance.length}
              </div>
              <div className="text-sm text-gray-600">Total Employees</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {(() => {
                  // Calculate actual working days based on attendance records
                  const allStatuses = attendance.flatMap((emp) =>
                    Object.values(emp.attendance || {}).map((entry) =>
                      typeof entry === "string" ? entry : entry?.status
                    )
                  );

                  // Count unique dates that are not weekends/holidays
                  const workingDaysSet = new Set();
                  attendance.forEach((emp) => {
                    Object.entries(emp.attendance || {}).forEach(
                      ([date, entry]) => {
                        const status =
                          typeof entry === "string" ? entry : entry?.status;
                        if (
                          ![
                            "weekend",
                            "weekOff",
                            "publicHoliday",
                            "alternativeWeekOff",
                            "holiday",
                          ].includes(status)
                        ) {
                          workingDaysSet.add(date);
                        }
                      }
                    );
                  });

                  return (
                    workingDaysSet.size ||
                    monthDays.filter(
                      (d) => !["Sat", "Sun"].includes(d.format("ddd"))
                    ).length
                  );
                })()}
              </div>
              <div className="text-sm text-gray-600">Working Days</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {attendance.reduce(
                  (acc, emp) =>
                    acc +
                    Object.values(emp.attendance || {}).filter((entry) => {
                      const s =
                        typeof entry === "string" ? entry : entry?.status;
                      return s === "present" || s === "late";
                    }).length,
                  0
                )}
              </div>
              <div className="text-sm text-gray-600">Total Present</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {selectedMonth.format("MMMM YYYY")}
              </div>
              <div className="text-sm text-gray-600">Selected Month</div>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white px-4 py-4 rounded-xl shadow-lg mt-4 border border-gray-100">
        {/* Fixed height container for true sticky positioning */}

        <div
          ref={tableContainerRef}
          className="relative h-[75vh] overflow-auto  rounded-lg border border-gray-200"
        >
          {isFullscreen && (
            <button
              onClick={() => document.exitFullscreen()}
              className="absolute top-4 right-4 bg-red-600 hover:bg-red-700 text-white rounded-full p-2 shadow-lg z-50"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <table className="min-w-full text-sm relative">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-20">
              <tr>
                {/* Employee Name - sticky left column */}
                <th className="px-3 py-2 border-r border-gray-200 text-xs font-semibold text-gray-700 uppercase text-left sticky left-0 z-30 bg-gradient-to-r from-gray-50 to-gray-100 shadow-sm min-w-[250px]">
                  Employee
                </th>
                {/* Scrollable date columns - reduced padding */}
                {monthDays.map((d) => {
                  const isSunday = d.format("ddd") === "Sun";
                  return (
                    <th
                      key={d.format("YYYY-MM-DD")}
                      className={`px-1 py-2 border-r border-gray-200 text-[10px] font-semibold text-gray-700 text-center min-w-[45px] ${
                        isSunday ? "bg-gray-200" : ""
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-gray-800 text-xs">
                          {d.format("D")}
                        </span>
                        <span
                          className={`text-[9px] ${
                            ["Sat", "Sun"].includes(d.format("ddd"))
                              ? "text-red-500"
                              : "text-gray-500"
                          }`}
                        >
                          {d.format("ddd")}
                        </span>
                      </div>
                    </th>
                  );
                })}

                {/* Sticky right columns with reduced width and shorter names */}
                <th className="px-2 py-1 border-r border-gray-200 text-xs font-semibold text-white uppercase text-center sticky right-[79px]  top-0 z-40 bg-gradient-to-r from-blue-600 to-blue-700 shadow-xl min-w-[80px]">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px]">Work</span>
                    <span className="text-[10px]">Days</span>
                  </div>
                </th>
                <th className="px-2 py-1 text-xs font-semibold text-white uppercase text-center sticky right-0 top-0 z-40 bg-gradient-to-r from-green-600 to-green-700 shadow-xl min-w-[80px]">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px]">Present</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 whitespace-nowrap">
              {loading ? (
                <LoadingSkeleton />
              ) : (
                attendance.map((emp, idx) => {
                  // Calculate working days by excluding weekends, holidays, and alternative week offs
                  const employeeAttendance = emp.attendance || {};
                  const workingDays = Object.values(employeeAttendance).filter(
                    (entry) => {
                      const s =
                        typeof entry === "string" ? entry : entry?.status;
                      // Exclude non-working day statuses
                      return ![
                        "weekend",
                        "weekOff",
                        "publicHoliday",
                        "alternativeWeekOff",
                        "holiday",
                      ].includes(s);
                    }
                  ).length;

                  const presentDays = Object.values(employeeAttendance).filter(
                    (entry) => {
                      const s =
                        typeof entry === "string" ? entry : entry?.status;
                      return s === "present" || s === "late";
                    }
                  ).length;

                  const attendancePercentage =
                    workingDays > 0 ? (presentDays / workingDays) * 100 : 0;
                  console.log(attendance, "attendance data");
                  return (
                    <tr
                      key={emp._id || emp.empNo || idx}
                      className={`hover:bg-blue-50 transition-colors duration-150 ${
                        idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      {/* Employee Name - sticky left column with ID and Department below */}
                      <td className="border border-gray-200 px-3 py-2 font-medium sticky left-0 z-10 bg-inherit min-w-[250px]">
                        <div
                          onClick={() =>
                            router.push(
                              `/hr/employees/employeeDetails/${emp.employee?._id}`
                            )
                          }
                          className="flex items-center gap-2 cursor-pointer "
                        >
                          <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-blue-600">
                              {(
                                emp.user?.firstName ||
                                emp.user?.fullName ||
                                "U"
                              )
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-4">
                              <span className="truncate max-w-[180px] text-sm font-medium text-gray-900">
                                {emp.user?.firstName ||
                                  emp.user?.fullName ||
                                  "-"}
                              </span>
                              <Tooltip
                                content="Attendance ID"
                                className="text-gray-700 text-xs"
                                showArrow={true}
                                closeDelay={100}
                              >
                                <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">
                                  {emp.user.attendanceId || "No ID"}
                                </span>
                              </Tooltip>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Tooltip
                                content="Employee ID"
                                className="text-gray-700 text-xs"
                                showArrow={true}
                                closeDelay={100}
                              >
                                <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">
                                  {emp.empNo || "No ID"}
                                </span>
                              </Tooltip>
                              <span className="text-gray-400">•</span>
                              <span className="truncate max-w-[100px]">
                                {emp.user?.department?.title ||
                                  emp.employee?.department?.title ||
                                  "No Dept"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Date columns */}
                      {monthDays.map((d) => {
                        const dateKey = d.format("YYYY-MM-DD");
                        const dayData = emp.attendance?.[dateKey] ?? null;
                        const status =
                          typeof dayData === "string"
                            ? dayData
                            : dayData?.status ?? null;
                        const isWeekend = ["Sat", "Sun"].includes(
                          d.format("ddd")
                        );
                        const isSunday = d.format("ddd") === "Sun";
                        const isNonWorkingDay = [
                          "weekend",
                          "weekOff",
                          "publicHoliday",
                          "alternativeWeekOff",
                          "holiday",
                        ].includes(status);
                        const isManualCheckIn =
                          dayData?.isManualEditCheckIn === true;
                        const isManualCheckOut =
                          dayData?.isManualEditCheckOut === true;
                        const hasManualEdit =
                          isManualCheckIn || isManualCheckOut;

                        return (
                          <td
                            key={`${emp._id || emp.empNo || idx}-${dateKey}`}
                            className={`border border-gray-200 px-2 py-2 text-center ${
                              isSunday
                                ? "bg-gray-100"
                                : isNonWorkingDay
                                ? "bg-gray-100"
                                : isWeekend
                                ? "bg-gray-50"
                                : ""
                            }`}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <Tooltip
                                content={
                                  <div className="text-xs">
                                    <div className="font-medium mb-1">
                                      {d.format("MMM D, YYYY (ddd)")}
                                    </div>
                                    {status === "absent" ? (
                                      <div>Status: {status}</div>
                                    ) : (
                                      <>
                                        <div>
                                          Check-in: {dayData?.checkIn ?? "--"}
                                          {isManualCheckIn && (
                                            <span className="ml-1 text-orange-400">
                                              ●
                                            </span>
                                          )}
                                        </div>
                                        <div>
                                          Check-out: {dayData?.checkOut ?? "--"}
                                          {isManualCheckOut && (
                                            <span className="ml-1 text-orange-400">
                                              ●
                                            </span>
                                          )}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                }
                                placement="top"
                                showArrow
                              >
                                <span className="inline-block">
                                  <MarkAttendance status={status} />
                                </span>
                              </Tooltip>
                              {hasManualEdit && (
                                <span
                                  className="inline-flex items-center justify-center w-2 h-2 rounded-full bg-orange-500 cursor-help"
                                  title="Manually edited"
                                  placement="top"
                                ></span>
                              )}
                            </div>
                          </td>
                        );
                      })}

                      {/* Sticky right columns with reduced width */}
                      <td className="border border-gray-200 px-2 py-1 text-center sticky right-[80px] z-10 bg-blue-50 font-bold text-blue-800 min-w-[80px]">
                        <div className="flex flex-col items-center">
                          <span className="text-sm">{workingDays}</span>
                          <span className="text-xs text-blue-600">days</span>
                        </div>
                      </td>
                      <td className="border border-gray-200 px-2 py-1 text-center sticky right-0 z-10 bg-green-50 font-bold text-green-800 min-w-[80px]">
                        <div className="flex flex-col items-center">
                          <span className="text-sm">{presentDays}</span>
                          <span className="text-xs text-green-600">
                            {attendancePercentage.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          {/* Empty State */}
          {!loading && attendance.length === 0 && (
            <div className="flex flex-col items-center justify-center h-[400px] w-full">
              <div className="flex flex-col items-center gap-4 p-8">
                <div className="text-4xl mb-2">📋</div>
                <div className="text-center">
                  <span className="text-lg font-medium text-gray-700">
                    No attendance records found
                  </span>
                  <p className="text-sm text-gray-500 mt-1">
                    Try adjusting your search or date range
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ListLayout>
  );
}
