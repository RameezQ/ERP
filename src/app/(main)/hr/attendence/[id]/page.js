// app/hr/attendence/[id]/page.js
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  Calendar,
  User,
  Building,
  MapPin,
  Phone,
  Mail,
  ArrowLeft,
  Copy,
  Clock,
  LogIn,
  LogOut,
  Timer,
  Briefcase,
  Hash,
  CheckCircle2,
  AlertCircle,
  Home,
  Zap,
  AlertTriangle,
  TrendingUp,
  Coffee,
  CalendarClock,
} from "lucide-react";
import { Button } from "@heroui/react";
import { toast } from "sonner";
import moment from "moment";
import Image from "next/image";
import { attendanceStatus } from "@/utils/Enums";
import StatusBadge from "@/components/ui/Status";
import { ListLayout } from "@/components/layouts";
import { AttendanceMetaData } from "@/utils/metaData";

export default function AttendanceDetail({ params }) {
  const router = useRouter();
  // Unwrap params using React.use() for Next.js compatibility
  const { id } = React.use(params);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const res = await fetch(`/api/attendance/${id}`);

        if (!res.ok) throw new Error("Failed to load attendance record");
        const data = await res.json();
        console.log("Fetched attendance data:", data);
        setAttendance(data.attendance);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(err.message);
        toast.error("Failed to load attendance details");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchAttendance();
  }, [id]);

  if (loading) {
    return (
      <ListLayout
        metaData={AttendanceMetaData}
        showBack={true}
        showHome={true}
        isRefresh={false}
      >
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-blue-100"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 border-r-blue-600 animate-spin"></div>
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold text-gray-900">
                Loading Attendance Details
              </p>
              <p className="text-sm text-gray-500">
                Please wait while we fetch the record...
              </p>
            </div>
          </div>
        </div>
      </ListLayout>
    );
  }

  if (error || !attendance) {
    return (
      <ListLayout
        metaData={AttendanceMetaData}
        showBack={true}
        showHome={true}
        isRefresh={false}
      >
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="absolute inset-0 bg-gradient-to-br from-red-100 to-orange-100 rounded-full"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <AlertCircle className="w-12 h-12 text-red-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Record Not Found
            </h2>
            <p className="text-gray-600 mb-8 leading-relaxed">
              {error ||
                "The attendance record you're looking for doesn't exist or may have been removed."}
            </p>
            <Button
              color="primary"
              size="lg"
              className="font-semibold shadow-lg"
              onPress={() => router.push("/hr/attendence")}
              startContent={<ArrowLeft className="w-5 h-5" />}
            >
              Back to Attendance List
            </Button>
          </div>
        </div>
      </ListLayout>
    );
  }

  const emp = attendance.employee || {};
  const statusInfo = attendanceStatus.find(
    (s) => s.value === attendance.status
  );

  // Get department and designation titles
  const departmentTitle =
    attendance.department?.title || emp.department?.title || "N/A";
  const designationTitle =
    typeof emp.designation === "object" ? emp.designation?.title : "N/A";

  return (
    <ListLayout
      metaData={AttendanceMetaData}
      showBack={true}
      showHome={true}
      isRefresh={false}
    >
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Header Card with Employee Info */}
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden mb-6 border border-gray-100 hover:shadow-2xl transition-shadow duration-300">
            {/* Hero Section */}
            <div className="relative bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 p-8">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIG9wYWNpdHk9Ii4xIi8+PC9nPjwvc3ZnPg==')] opacity-20"></div>

              <div className="relative flex flex-col md:flex-row gap-6 items-start">
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 rounded-full blur opacity-75 group-hover:opacity-100 transition duration-300"></div>
                  <div className="relative">
                    <Image
                      src={emp.avatar?.url || "/default-avatar.png"}
                      alt={"o" || "Employee"}
                      width={120}
                      height={120}
                      className="rounded-full border-4 border-white shadow-2xl object-cover"
                    />
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full border-4 border-white flex items-center justify-center shadow-lg">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>

                <div className="flex-1 text-white">
                  <h1 className="text-3xl md:text-4xl font-bold mb-2 drop-shadow-lg">
                    {attendance.name ||
                      `${emp.firstName || ""} ${emp.lastName || ""}`.trim() ||
                      "N/A"}
                  </h1>
                  <p className="text-xl text-blue-100 mb-4 font-medium">
                    {designationTitle}
                  </p>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <span className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                      <Building className="w-4 h-4" />
                      {departmentTitle}
                    </span>
                    {attendance.location?.workFromHome && (
                      <span className="flex items-center gap-2 bg-emerald-500/30 backdrop-blur-sm px-3 py-1.5 rounded-full border border-emerald-300">
                        <Home className="w-4 h-4" />
                        Work From Home
                      </span>
                    )}
                    {attendance.shift?.shiftName && (
                      <span className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                        <CalendarClock className="w-4 h-4" />
                        {attendance.shift.shiftName.charAt(0).toUpperCase() +
                          attendance.shift.shiftName.slice(1)}{" "}
                        Shift
                      </span>
                    )}
                    <span className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                      <Hash className="w-4 h-4" />
                      {attendance.empNo}
                    </span>
                  </div>
                </div>

                <div className="flex items-start">
                  {statusInfo && (
                    <div className="bg-white rounded-xl px-4 py-2 shadow-lg">
                      <StatusBadge
                        label={statusInfo.name}
                        Icon={statusInfo.icon}
                        bgColor={statusInfo.bgColor}
                        textColor={statusInfo.textColor}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-6 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100">
              <StatCard
                icon={<Calendar className="w-6 h-6" />}
                label="Date"
                value={moment(attendance.date).format("MMM D, YYYY")}
                subValue={attendance.dayOfWeek}
                color="blue"
              />
              <StatCard
                icon={<LogIn className="w-6 h-6" />}
                label="Check-In"
                value={attendance.checkIn || "—"}
                subValue={
                  attendance.scheduledIn
                    ? `Scheduled: ${attendance.scheduledIn}`
                    : null
                }
                color="green"
              />
              <StatCard
                icon={<LogOut className="w-6 h-6" />}
                label="Check-Out"
                value={attendance.checkOut || "—"}
                subValue={
                  attendance.scheduledOut
                    ? `Scheduled: ${attendance.scheduledOut}`
                    : null
                }
                color="orange"
              />
              <StatCard
                icon={<Clock className="w-6 h-6" />}
                label="Total Hours"
                value={
                  attendance.totalHours > 0 ? `${attendance.totalHours}h` : "—"
                }
                subValue={
                  attendance.regularHours > 0
                    ? `Regular: ${attendance.regularHours}h`
                    : null
                }
                color="purple"
              />
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Attendance Details Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Attendance Details
                </h3>
              </div>
              <div className="space-y-4">
                <DetailRow
                  icon={<Calendar className="w-5 h-5 text-blue-600" />}
                  label="Date"
                  value={moment(attendance.date).format("dddd, MMMM D, YYYY")}
                />
                <DetailRow
                  icon={<Timer className="w-5 h-5 text-green-600" />}
                  label="Day of Week"
                  value={attendance.dayOfWeek}
                />
                <DetailRow
                  icon={<LogIn className="w-5 h-5 text-emerald-600" />}
                  label="Check-In Time"
                  value={attendance.checkIn || "Not Recorded"}
                  subValue={
                    attendance.scheduledIn
                      ? `Scheduled: ${attendance.scheduledIn}`
                      : null
                  }
                />
                <DetailRow
                  icon={<LogOut className="w-5 h-5 text-orange-600" />}
                  label="Check-Out Time"
                  value={attendance.checkOut || "Not Recorded"}
                  subValue={
                    attendance.scheduledOut
                      ? `Scheduled: ${attendance.scheduledOut}`
                      : null
                  }
                />
                <DetailRow
                  icon={<Clock className="w-5 h-5 text-purple-600" />}
                  label="Total Hours"
                  value={
                    attendance.totalHours > 0
                      ? `${attendance.totalHours} hours`
                      : "—"
                  }
                  highlight
                />
                <DetailRow
                  icon={<Clock className="w-5 h-5 text-indigo-600" />}
                  label="Regular Hours"
                  value={
                    attendance.regularHours > 0
                      ? `${attendance.regularHours} hours`
                      : "—"
                  }
                />
                {attendance.overtimeHours > 0 && (
                  <DetailRow
                    icon={<TrendingUp className="w-5 h-5 text-green-600" />}
                    label="Overtime Hours"
                    value={`${attendance.overtimeHours} hours`}
                    highlight
                  />
                )}
                {attendance.lateMinutes > 0 && (
                  <DetailRow
                    icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
                    label="Late Minutes"
                    value={`${attendance.lateMinutes} minutes`}
                  />
                )}
                {attendance.earlyLeaveMinutes > 0 && (
                  <DetailRow
                    icon={<AlertTriangle className="w-5 h-5 text-orange-600" />}
                    label="Early Leave"
                    value={`${attendance.earlyLeaveMinutes} minutes`}
                  />
                )}
              </div>
            </div>

            {/* Shift & Work Details Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
                <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-lg">
                  <CalendarClock className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Shift Information
                </h3>
              </div>
              <div className="space-y-4">
                {attendance.shift && (
                  <>
                    <DetailRow
                      icon={<Zap className="w-5 h-5 text-amber-600" />}
                      label="Shift Name"
                      value={
                        attendance.shift.shiftName
                          ? attendance.shift.shiftName.charAt(0).toUpperCase() +
                            attendance.shift.shiftName.slice(1)
                          : "N/A"
                      }
                    />
                    <DetailRow
                      icon={<LogIn className="w-5 h-5 text-green-600" />}
                      label="Shift Start"
                      value={attendance.shift.shiftStartTime || "N/A"}
                    />
                    <DetailRow
                      icon={<LogOut className="w-5 h-5 text-orange-600" />}
                      label="Shift End"
                      value={attendance.shift.shiftEndTime || "N/A"}
                    />
                    <DetailRow
                      icon={<Zap className="w-5 h-5 text-blue-600" />}
                      label="Flexible Shift"
                      value={attendance.shift.isFlexible ? "Yes" : "No"}
                    />
                  </>
                )}
                <DetailRow
                  icon={<Home className="w-5 h-5 text-purple-600" />}
                  label="Work Location"
                  value={
                    attendance.location?.workFromHome
                      ? "Work From Home"
                      : "Office"
                  }
                  highlight={attendance.location?.workFromHome}
                />
                {attendance.breakTimes && attendance.breakTimes.length > 0 && (
                  <DetailRow
                    icon={<Coffee className="w-5 h-5 text-brown-600" />}
                    label="Break Times"
                    value={`${attendance.breakTimes.length} break(s) taken`}
                  />
                )}
              </div>
            </div>

            {/* Employee Info Card */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg">
                  <User className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">
                  Employee Information
                </h3>
              </div>
              <div className="space-y-4">
                <DetailRow
                  icon={<Hash className="w-5 h-5 text-gray-600" />}
                  label="Employee ID"
                  value={`#${attendance.empNo}`}
                />
                <DetailRow
                  icon={<Mail className="w-5 h-5 text-red-600" />}
                  label="Email"
                  value={emp.email || "N/A"}
                  copyable
                />
                <DetailRow
                  icon={<Phone className="w-5 h-5 text-green-600" />}
                  label="Phone"
                  value={emp.phone || "N/A"}
                  copyable
                />
                <DetailRow
                  icon={<Building className="w-5 h-5 text-indigo-600" />}
                  label="Department"
                  value={departmentTitle}
                />
                <DetailRow
                  icon={<Briefcase className="w-5 h-5 text-blue-600" />}
                  label="Designation"
                  value={designationTitle}
                />
                <DetailRow
                  icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  label="Employment Status"
                  value={
                    emp.status === "Active" || emp.status === "active"
                      ? "Active"
                      : "Inactive"
                  }
                  highlight={emp.status === "Active" || emp.status === "active"}
                />
              </div>
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-6 bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4" />
                <span className="font-medium">Created:</span>
                <span className="text-gray-900">
                  {moment(attendance.createdAt).format("MMM D, YYYY • h:mm A")}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4" />
                <span className="font-medium">Last Updated:</span>
                <span className="text-gray-900">
                  {moment(attendance.updatedAt).format("MMM D, YYYY • h:mm A")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ListLayout>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, subValue, color = "blue" }) {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    orange: "from-orange-500 to-orange-600",
    purple: "from-purple-500 to-purple-600",
  };

  return (
    <div className="relative overflow-hidden rounded-xl bg-white p-4 shadow-md hover:shadow-lg transition-all duration-300 group border border-gray-100">
      <div className="flex items-center gap-4">
        <div
          className={`p-3 rounded-lg bg-gradient-to-br ${colorClasses[color]} shadow-lg group-hover:scale-110 transition-transform duration-300`}
        >
          {React.cloneElement(icon, { className: "w-6 h-6 text-white" })}
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {label}
          </p>
          <p className="text-lg font-bold text-gray-900 mt-1">{value}</p>
          {subValue && (
            <p className="text-xs text-gray-600 mt-0.5">{subValue}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Detail Row Component
function DetailRow({
  icon,
  label,
  value,
  subValue,
  copyable = false,
  highlight = false,
}) {
  const handleCopy = async () => {
    if (!value || value === "N/A" || value === "Not Recorded") return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied!`);
    } catch (err) {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="flex items-start gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors duration-200 group">
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-600 mb-1">{label}</p>
        <p
          className={`text-base font-medium break-words ${
            highlight ? "text-blue-600 font-semibold" : "text-gray-900"
          }`}
        >
          {value}
        </p>
        {subValue && <p className="text-xs text-gray-500 mt-1">{subValue}</p>}
      </div>
      {copyable && value !== "N/A" && value !== "Not Recorded" && (
        <button
          onClick={handleCopy}
          className="mt-1 p-2 rounded-lg hover:bg-gray-200 transition-colors duration-200 opacity-0 group-hover:opacity-100"
          title="Copy to clipboard"
        >
          <Copy className="w-4 h-4 text-gray-600" />
        </button>
      )}
    </div>
  );
}
