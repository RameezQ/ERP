"use client";
import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/useAuth";
import moment from "moment-timezone";
import { AlertCircle, Award, Calendar, CheckCircle, Clock } from "lucide-react";

const Employee_Attendace = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(
    moment().format("YYYY-MM")
  );

  const fetchDashboardData = async () => {
    if (!user?.id) return;

    try {
      setError(null);

      const url = `/api/employee-dashboard?employeeId=${user.id}&month=${selectedMonth}&timezone=UTC`;
      const response = await fetch(url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `HTTP ${response.status}`);
      }

      if (result.success) {
        setDashboardData(result.data);
      } else {
        throw new Error(result.error || "Unknown API error");
      }
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      setError(err.message);
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedMonth, user]);

  const handleMonthChange = (e) => {
    setSelectedMonth(e.target.value);
  };

  const attendance = dashboardData?.attendance || [];
  const stats = dashboardData?.stats || [];
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <XCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }
  const getStatusColor = (status) => {
    switch (status) {
      case "present":
        return "bg-green-100 text-green-800";
      case "late":
        return "bg-yellow-100 text-yellow-800";
      case "absent":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "present":
        return <CheckCircle className="w-4 h-4" />;
      case "late":
      case "absent":
        return <AlertCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">
            Attendance History
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">
            Select Month:
          </label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-md border border-gray-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
      </div>
      {/* Monthly Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white cursor-pointer rounded-xl shadow-lg border border-gray-200 p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {stats.presentDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Present Days</p>
          <p className="text-xs text-green-600 font-medium">
            Great attendance!
          </p>
        </div>

        <div className="bg-white rounded-xl cursor-pointer shadow-lg border border-gray-200 p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {stats.lateDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Late Days</p>
          <p className="text-xs text-yellow-600 font-medium">Keep improving</p>
        </div>

        <div className="bg-white rounded-xl cursor-pointer shadow-lg border border-gray-200 p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {stats.absentDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Absent Days</p>
          <p className="text-xs text-red-600 font-medium">Stay healthy</p>
        </div>

        <div className="bg-white rounded-xl cursor-pointer shadow-lg border border-gray-200 p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Award className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {stats.attendanceRate}%
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Attendance Rate</p>
          <p className="text-xs text-indigo-600 font-medium">
            {stats.attendanceRate >= 95
              ? "Excellent!"
              : stats.attendanceRate >= 80
              ? "Good job!"
              : "Needs improvement"}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-100">
        <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-[700px] overflow-y-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Day
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Check In
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Check Out
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Hours
                </th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-700">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="">
              {attendance.length > 0 ? (
                attendance.map((record, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-gray-100 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200">
                    <td className="px-4 py-3 text-xs text-gray-900 font-semibold whitespace-nowrap">
                      {moment(record.date).format("MMM DD, YYYY")}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 font-medium capitalize">
                      {moment(record.date).format("dddd")}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-900 font-mono">
                      {record.checkIn === "-" ? (
                        <span className="text-gray-400 italic">--:--</span>
                      ) : (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                          {record.checkIn}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-900 font-mono">
                      {record.checkOut === "-" ? (
                        <span className="text-gray-400 italic">--:--</span>
                      ) : (
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                          {record.checkOut}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-900 font-bold">
                      {record.hours}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(
                          record.status
                        )}`}>
                        {getStatusIcon(record.status)}
                        <span>{record.status}</span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center">
                    <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-base font-medium">
                      No attendance records found
                    </p>
                    <p className="text-gray-400 text-sm">for this month</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Employee_Attendace;
