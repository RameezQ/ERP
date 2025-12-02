"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Clock, User, LogOut, Play, Pencil, X } from "lucide-react";
import { PrimaryButton } from "../ui";
import StatusBadge from "../ui/Status";
import { attendanceStatus } from "@/utils/Enums";

export default function AttendanceCard() {
  const [status, setStatus] = useState("checked-out");
  const [checkInTime, setCheckInTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");
  const [activityLog, setActivityLog] = useState([]);
  const [sessionSummary, setSessionSummary] = useState(null);
  const [adminEditTime, setAdminEditTime] = useState("");
  const [wasCheckedIn, setWasCheckedIn] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [atdstatus, setAtdStatus] = useState("late");

  const isAdmin = true;
  const intervalRef = useRef(null);

  const statusInfo = useMemo(() => {
    return attendanceStatus.find((s) => s.value === atdstatus);
  }, [atdstatus]);

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return [hrs, mins, secs].map((v) => (v < 10 ? "0" + v : v)).join(":");
  };

  const formatDisplayTime = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  useEffect(() => {
    if (status === "checked-in" && checkInTime) {
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        setElapsedTime(formatTime(Math.floor((now - checkInTime) / 1000)));
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [status, checkInTime]);

  const handleCheckIn = () => {
    const now = Date.now();
    setCheckInTime(now);
    setStatus("checked-in");
    setSessionSummary(null);
    setWasCheckedIn(true);
    setActivityLog((prev) => [...prev, { type: "Check In", time: now }]);
  };

  const handleCheckOut = () => {
    const now = Date.now();
    const durationSeconds = Math.floor((now - checkInTime) / 1000);
    const summary = {
      checkIn: formatDisplayTime(checkInTime),
      checkOut: formatDisplayTime(now),
      duration: formatTime(durationSeconds),
    };

    setStatus("checked-out");
    setElapsedTime("00:00:00");
    setCheckInTime(null);
    setSessionSummary(summary);
    setActivityLog((prev) => [...prev, { type: "Check Out", time: now }]);
    setAdminEditTime("");
  };

  const handleEditCheckInTime = () => {
    if (!adminEditTime) return;

    const timeRegex = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
    if (!timeRegex.test(adminEditTime)) {
      alert("Invalid time format. Please use hh:mm AM/PM format.");
      return;
    }

    try {
      const editedTime = new Date(
        `${new Date().toDateString()} ${adminEditTime}`
      ).getTime();
      if (!isNaN(editedTime)) {
        setCheckInTime(editedTime);
        setIsEditModalOpen(false);
      }
    } catch (e) {
      console.error("Failed to parse time:", e);
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm p-4 w-full max-w-xs space-y-4 text-sm">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-6 h-6 p-1 bg-blue-500 text-white rounded-full" />
            <div>
              <p className="font-semibold text-gray-800 text-sm">John Doe</p>
              <p className="text-xs text-gray-500">UX Designer</p>
            </div>
          </div>
          {statusInfo && (
            <StatusBadge
              label={statusInfo.name}
              bgColor={statusInfo.bgColor}
              textColor={statusInfo.textColor}
              Icon={statusInfo.icon}
            />
          )}
        </div>

        {/* Status Box */}
        <div
          className={`rounded-lg p-3 text-center ${
            status === "checked-in"
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          <div className="flex justify-center items-center gap-1">
            <Clock className="w-4 h-4" />
            <span className="font-semibold">
              {status === "checked-in"
                ? "Checked In"
                : wasCheckedIn
                ? "Checked Out"
                : "Absent"}
            </span>
            {status === "checked-in" && isAdmin && (
              <Pencil
                className="w-4 h-4 ml-2 cursor-pointer hover:opacity-80"
                onClick={() => setIsEditModalOpen(true)}
              />
            )}
          </div>
          {status === "checked-in" && (
            <>
              <p className="text-xs mt-1">
                Since {formatDisplayTime(checkInTime)}
              </p>
              <div className="text-2xl font-mono font-bold mt-1">
                {elapsedTime}
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          {status === "checked-out" && (
            <PrimaryButton
              onClick={handleCheckIn}
              className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg shadow flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              <span>Check In</span>
            </PrimaryButton>
          )}
          {status === "checked-in" && (
            <PrimaryButton
              onClick={handleCheckOut}
              className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg shadow flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Check Out</span>
            </PrimaryButton>
          )}
        </div>

        {/* Session Summary - Show ONLY when checked-out */}
        {status === "checked-out" && sessionSummary && (
          <div className="mt-2 p-4 rounded-xl bg-gray-50 border border-gray-200 shadow-sm text-sm space-y-3">
            <div className="flex items-center gap-2 text-gray-600 font-semibold mb-1">
              <Clock className="w-4 h-4" />
              <span>Today Summary</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span className="font-medium">Check In:</span>
              <span>{sessionSummary.checkIn}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span className="font-medium">Check Out:</span>
              <span>{sessionSummary.checkOut}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span className="font-medium">Total Duration:</span>
              <span className="font-mono font-semibold">
                {sessionSummary.duration}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Admin Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <Pencil className="w-5 h-5" />
              <h2 className="text-sm font-semibold">Edit Check-In Time</h2>
            </div>

            <input
              type="text"
              value={adminEditTime}
              onChange={(e) => setAdminEditTime(e.target.value)}
              placeholder="09:30 AM"
              className="w-full border px-3 py-2 rounded text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleEditCheckInTime}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
