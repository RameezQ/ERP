// components/AttendanceTable.jsx
"use client";

import { useState } from "react";
import moment from "moment";

export default function AttendanceTable({ data }) {
  // Extract last 7 days dynamically
  const days = Array.from({ length: 7 }, (_, i) =>
    moment().subtract(i, "days").format("YYYY-MM-DD")
  ).reverse();

  // State for attendance changes
  const [attendance, setAttendance] = useState(() => {
    const initial = {};
    data.forEach((emp) => {
      initial[emp.empNo] = {};
      days.forEach((day) => {
        // Default status based on checkTime if available
        const record = emp.attendance?.find(
          (a) => moment(a.date).format("YYYY-MM-DD") === day
        );
        initial[emp.empNo][day] = record?.status || null;
      });
    });
    return initial;
  });

  const handleStatusChange = (empNo, day) => {
    const current = attendance[empNo][day];
    const statuses = ["present", "absent", "late", null];
    const nextStatus =
      statuses[(statuses.indexOf(current) + 1) % statuses.length];

    setAttendance((prev) => ({
      ...prev,
      [empNo]: {
        ...prev[empNo],
        [day]: nextStatus,
      },
    }));
  };

  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="min-w-full text-sm text-left border-collapse">
        <thead className="bg-gray-50">
          <tr>
            <th className="p-3 border-b font-semibold">Name</th>
            {days.map((day) => (
              <th key={day} className="p-3 border-b text-center font-semibold">
                {moment(day).format("DD")}
                <div className="text-xs text-gray-500">
                  {moment(day).format("ddd")}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((emp) => (
            <tr key={emp.empNo} className="hover:bg-gray-50">
              <td className="p-3 border-b whitespace-nowrap">{emp.empName}</td>
              {days.map((day) => (
                <td key={day} className="p-2 border-b text-center">
                  {/* <AttendanceMarker
                    status={attendance[emp.empNo][day]}
                    onChange={() => handleStatusChange(emp.empNo, day)}
                  /> */}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
