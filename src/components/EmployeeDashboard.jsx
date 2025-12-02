"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  User,
  Loader,
  Calendar,
  Award,
  Briefcase,
  Mail,
  ListTodo,
  AlertTriangle,
  Tag,
  CalendarDays,
  Plus,
} from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/lib/useAuth";
import moment from "moment-timezone";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { currentCompany } = useCompanyContext();
  const [selectedMonth, setSelectedMonth] = useState(
    moment().format("YYYY-MM")
  );
  const router = useRouter();
  // Get today's attendance status
  const todayStatus = useMemo(() => {
    if (!dashboardData?.allAttendance) {
      return {
        status: "Not checked in",
        checkIn: null,
        checkOut: null,
        hours: "0:00:00",
        statusColor: "gray",
      };
    }
    const todayStr = moment().format("YYYY-MM-DD");
    const todayRecord = dashboardData.allAttendance.find(
      (record) => record.date === todayStr
    );

    if (!todayRecord) {
      return {
        status: "Not checked in",
        checkIn: null,
        checkOut: null,
        hours: "0:00:00",
        statusColor: "gray",
      };
    }

    let statusColor = "gray";
    if (todayRecord.status === "present") statusColor = "green";
    else if (todayRecord.status === "late") statusColor = "yellow";
    else if (todayRecord.status === "absent") statusColor = "red";

    return {
      status: todayRecord.status || "unknown",
      checkIn: todayRecord.checkIn !== "-" ? todayRecord.checkIn : null,
      checkOut: todayRecord.checkOut !== "-" ? todayRecord.checkOut : null,
      hours: todayRecord.hours || "0:00:00",
      statusColor,
    };
  }, [dashboardData?.allAttendance]);

  // Fetch main dashboard data
  useEffect(() => {
    if (!user?.id) {
      setError("User not authenticated");
      setLoading(false);
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const url = `/api/employee-dashboard?employeeId=${user.id}&month=${selectedMonth}&timezone=UTC`;
        const response = await fetch(url, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        const result = await response.json();
        console.log(result, "Employee dashboard result");

        if (!response.ok) {
          throw new Error(result.error || `HTTP ${response.status}`);
        }

        if (result.success) {
          setDashboardData(result.data);
        } else {
          throw new Error(result.error || "Unknown API error");
        }
      } catch (err) {
        console.error("Error fetching dashboard:", err);
        setError(err.message);
        setDashboardData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.id, selectedMonth]);

  // Early returns
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-indigo-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 max-w-md shadow-lg">
          <AlertCircle className="w-8 h-8 text-red-600 mb-3" />
          <p className="text-red-800 font-semibold mb-2">
            Error Loading Dashboard
          </p>
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  const { employee, totalHours, attendance, stats, pendingTasks } =
    dashboardData;

  const getStatusBadge = (status, colorScheme) => {
    const colors = {
      green: "bg-green-100 text-green-700 border-green-200",
      yellow: "bg-yellow-100 text-yellow-700 border-yellow-200",
      red: "bg-red-100 text-red-700 border-red-200",
      gray: "bg-gray-100 text-gray-600 border-gray-200",
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${colors[colorScheme]}`}>
        {colorScheme === "green" && <CheckCircle className="w-3.5 h-3.5" />}
        {colorScheme === "yellow" && <Clock className="w-3.5 h-3.5" />}
        {colorScheme === "red" && <XCircle className="w-3.5 h-3.5" />}
        {colorScheme === "gray" && <AlertCircle className="w-3.5 h-3.5" />}
        {status}
      </span>
    );
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      urgent: "bg-red-100 text-red-700 border-red-300",
      high: "bg-orange-100 text-orange-700 border-orange-300",
      medium: "bg-yellow-100 text-yellow-700 border-yellow-300",
      low: "bg-green-100 text-green-700 border-green-300",
    };

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
          colors[priority] || colors.medium
        }`}>
        {priority === "urgent" && <AlertTriangle className="w-3 h-3" />}
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </span>
    );
  };

  const getStatusBadgeForTask = (statusLabel) => {
    const colors = {
      "Not Started": "bg-gray-100 text-gray-700 border-gray-300",
      "In Progress": "bg-blue-100 text-blue-700 border-blue-300",
      Blocked: "bg-red-100 text-red-700 border-red-300",
      "On Hold": "bg-yellow-100 text-yellow-700 border-yellow-300",
      Completed: "bg-green-100 text-green-700 border-green-300",
    };

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${
          colors[statusLabel] || colors["Not Started"]
        }`}>
        {statusLabel}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      {/* <div className="relative mb-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 rounded-xl p-4 text-white shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -translate-y-32 translate-x-32"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white opacity-5 rounded-full translate-y-16 -translate-x-16"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-1 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                Welcome back, {user?.name}!
              </h1>
              <p className="text-blue-100 text-sm">
                Here's your attendance and task summary for today
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <User className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-blue-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span className="text-sm">
                {moment().format("dddd, MMMM Do, YYYY")}
              </span>
            </div>
          </div>
        </div>
      </div> */}
      {/* Monthly Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {stats.presentDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Present Days</p>
          <p className="text-xs text-green-600 font-medium">
            Great attendance!
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {stats.lateDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Late Days</p>
          <p className="text-xs text-yellow-600 font-medium">Keep improving</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {stats.absentDays}
            </div>
          </div>
          <p className="text-gray-600 font-medium mb-1">Absent Days</p>
          <p className="text-xs text-red-600 font-medium">Stay healthy</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Award className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">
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
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 my-6">
        {/* Employee Information Card with Today's Status */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-start gap-4 mb-6 pb-6 border-b border-gray-100">
            {employee?.avatar?.url ? (
              <div className="w-20 h-20 rounded-xl overflow-hidden shadow-md border-2 border-gray-100">
                <Image
                  src={employee.avatar.url}
                  alt={user?.name || "Employee"}
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                <User className="w-10 h-10 text-white" />
              </div>
            )}

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900 mb-1">
                  {user?.name}
                </h3>
              </div>
              <p className="text-indigo-600 font-medium text-sm mb-2">
                {employee?.designation}
              </p>
              <div className="flex items-center justify-between">
                {getStatusBadge(
                  todayStatus.status.charAt(0).toUpperCase() +
                    todayStatus.status.slice(1),
                  todayStatus.statusColor
                )}
                <Button
                  onPress={() => router.push("/profile")}
                  size="sm"
                  className="text-white"
                  color="success">
                  My Profile
                </Button>
              </div>
            </div>
          </div>

          {/* Today's Attendance Details */}
          <div className="space-y-4 mb-6 pb-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Today's Attendance
              </h4>
              <Button
                onPress={() => router.push("/attendance-history")}
                size="sm"
                color="primary">
                View Attendance
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3 shadow-sm">
                <p className="text-xs text-gray-600 mb-1">Check In</p>
                <p className="text-sm font-bold text-gray-900">
                  {todayStatus.checkIn || "--:--"}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 shadow-sm">
                <p className="text-xs text-gray-600 mb-1">Check Out</p>
                <p className="text-sm font-bold text-gray-900">
                  {todayStatus.checkOut || "--:--"}
                </p>
              </div>
            </div>
            <div className="bg-indigo-50 rounded-lg p-3 shadow-sm">
              <p className="text-xs text-indigo-700 mb-1">Hours Worked</p>
              <p className="text-lg font-bold text-indigo-900">
                {todayStatus.hours}
              </p>
            </div>
          </div>

          {/* Employee Details */}
          <div className="space-y-3 border rounded-lg p-4 border-gray-200 shadow-sm">
            <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Employee Information
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <Briefcase className="w-4 h-4 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Department</p>
                  <p className="text-sm font-medium text-gray-900">
                    {employee?.department}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {employee?.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
              <ListTodo className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                My Pending Tasks
              </h2>
              <p className="text-sm text-gray-500">
                {pendingTasks?.length || 0} task
                {(pendingTasks?.length || 0) !== 1 ? "s" : ""} assigned to you
              </p>
            </div>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto cursor-pointer">
            {pendingTasks && pendingTasks.length > 0 ? (
              pendingTasks.map((task, idx) => (
                <div
                  key={idx}
                  onClick={() => router.push(`/task?id=${task.id}`)}
                  className={`border rounded-lg p-4 hover:shadow-md transition-all cursor-pointer ${
                    task.isOverdue
                      ? "bg-red-50 border-red-200 hover:bg-red-100"
                      : task.isDueSoon
                      ? "bg-yellow-50 border-yellow-200 hover:bg-yellow-100"
                      : "bg-white border-gray-200 hover:bg-gray-50"
                  }`}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-gray-900">
                            #{task.taskId} - {task.taskName}
                            {console.log(task, "all task data")}
                          </h3>
                          {task.isOverdue && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-300">
                              <AlertTriangle className="w-3 h-3" />
                              Overdue
                            </span>
                          )}
                          {task.isDueSoon && !task.isOverdue && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700 border border-yellow-300">
                              <Clock className="w-3 h-3" />
                              Due Soon
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-gray-600">
                          <div className="flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span
                              className={
                                task.isOverdue
                                  ? "text-red-600 font-semibold"
                                  : ""
                              }>
                              {task.dueDate}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            <span>Assigned by: {task.assignedBy}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {getPriorityBadge(task.priority)}
                        {getStatusBadgeForTask(task.statusLabel)}
                      </div>
                      {task.tags && task.tags.length > 0 && (
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          <Tag className="w-3.5 h-3.5 text-gray-400" />
                          {task.tags.map((tag, tagIdx) => (
                            <span
                              key={tagIdx}
                              className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                <p className="text-gray-900 font-semibold text-lg mb-1">
                  All caught up!
                </p>
                <p className="text-gray-500 text-sm">
                  You have no pending tasks at the moment
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
