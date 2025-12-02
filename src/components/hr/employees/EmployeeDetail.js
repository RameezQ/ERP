"use client";

import {
  TrendingUp,
  Activity,
  Award,
  AlarmClock,
  BadgeDollarSign,
  CalendarCheck,
  TriangleAlert,
  ChartNoAxesCombined,
  CalendarClock,
  CalendarX,
  UserX,
  ListTodo,
} from "lucide-react";

import { Button, Progress } from "@heroui/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import moment from "moment";
import { ListLayout } from "@/components/layouts";
import { EmployeeDetailMetaData } from "@/utils/metaData";
const getProgressColor = (value) => {
  if (value >= 75) return "primary";
  if (value >= 50) return "success";
  return "danger";
};

export default function EmployeeDetail({ id }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState();
  const employeeId = id;
  useEffect(() => {
    if (employeeId) {
      setLoading(true);
      fetch(`/api/employee/${employeeId}`)
        .then((res) => res.json())
        .then((data) => {
          setEmpData(data);
        })
        .catch((err) => {
          console.error("Failed to fetch employee:", err);
        })
        .finally(() => setLoading(false));
    }
  }, [employeeId]);
  return (
    <ListLayout
      metaData={EmployeeDetailMetaData}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={<div className="flex gap-2 items-center"></div>}>
      <div className="ml-20 mr-20 mx-auto px-10 space-y-6 bg-gray-50  ">
        <div className="">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 p-4 bg-white rounded-2xl border border-gray-200 shadow-sm">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {empData?.avatar?.url ? (
                <div className="w-[140px] h-[190px] rounded-2xl overflow-hidden border-2 border-gray-200 shadow-md">
                  <Image
                    src={empData.avatar.url}
                    alt={`${empData.firstName} avatar`}
                    width={140}
                    height={140}
                    className="object-cover w-full h-full"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center w-[140px] h-[190px] rounded-2xl bg-gray-100 text-gray-700 font-bold text-2xl border-2 border-gray-200">
                  {empData?.firstName?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
            </div>

            {/* Employee Info */}
            <div className="flex-1 w-full">
              {/* Name & Company */}
              <div className="mb-4">
                <h1 className="text-2xl font-bold text-gray-900">
                  {empData?.firstName} {empData?.lastName}
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Employee of{" "}
                  <span className="font-medium text-gray-800">
                    {empData?.company?.companyName || "—"}
                  </span>
                </p>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <InfoRow
                  label="Designation"
                  value={empData?.designation?.title}
                />
                <InfoRow
                  label="Gross Salary"
                  value={
                    empData?.grossSalary ? `PKR ${empData.grossSalary}` : "—"
                  }
                />
                <InfoRow
                  label="Joining Date"
                  value={
                    empData?.joiningDate
                      ? moment(empData.joiningDate).format("DD MMM YYYY")
                      : "—"
                  }
                />
                <InfoRow
                  label="Employee ID"
                  value={empData?.employeeId || "—"}
                />
                <InfoRow
                  label="Department"
                  value={empData?.department?.title || "—"}
                />
                <InfoRow
                  label="Reporting To"
                  value={
                    empData?.reportingTo?.name || empData?.company?.title || "—"
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Performance Graph Placeholder */}
        <div className="shadow-xl p-5">
          <div className="flex justify-between">
            <div className="flex items-center gap-2">
              <p className="flex text-xl font-bold text-gray-600">
                <Activity className="w-5 h-5" /> Performance Health
              </p>
            </div>
            <div>
              <select className="text-sm border rounded px-2 py-1">
                <option>May</option>
                <option>June</option>
                <option>July</option>
              </select>
            </div>
          </div>
          <div className="flex-1 h-px bg-[#dedfdf] mx-2 my-4 self-center" />

          <div>
            <Image
              src="/graph.png"
              alt="chart"
              width={500}
              height={250}
              className=" m-2 rounded-lg object-cover mx-auto"
            />
          </div>
        </div>

        {/* Skills Section */}
        <div className="mt-10">
          <div>
            <div className="text-2xl text-gray-600 font-bold">
              <TrendingUp className="w-7 h-7 inline mr-2" />
              Skill Set
            </div>
          </div>
          <div className="flex-1 h-px bg-[#dedfdf] mx-2 my-4 self-center" />

          {/* <div className="space-y-4">
          {Object.entries(empData?.skills).map(([skillName, value]) => (
            <div key={skillName} className="mt-4">
              <div className="flex justify-between mb-2 mt-2">
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  {skillName
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (s) => s.toUpperCase())}
                </p>
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  {value}%
                </p>
              </div>
              <Progress
                isStriped
                aria-label={`Loading ${skillName}`}
                className="max-w-full"
                color={getProgressColor(value)}
                value={value}
              />
            </div>
          ))}
        </div> */}
        </div>

        {/* Task Progress */}
        <div className="mt-10">
          <div>
            <div className="text-2xl font-bold text-gray-600">
              <ListTodo className="w-7 h-7 inline mr-2" /> Tasks Progress
            </div>
          </div>
          <div className="flex-1 h-px bg-[#dedfdf] mx-2 my-4 self-center" />

          <div className="space-y-4">
            <div className="mt-4">
              <div className="flex justify-between mb-2 mt-2">
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  Performance
                </p>
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  {empData?.performance}%
                </p>
              </div>
              <Progress
                isStriped
                aria-label="Loading..."
                className="max-w-full"
                color={getProgressColor(empData?.performance)}
                value={empData?.performance}
              />
            </div>

            <div className="mt-4">
              <div className="flex justify-between mb-2 mt-2">
                <p className="text-medium font-bold  text-[#7D7D7D]">Task</p>
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  {empData?.tasksCompleted} / {empData?.tasksAssign}
                </p>
              </div>
              <Progress
                isStriped
                aria-label="Loading..."
                className="max-w-full"
                color={getProgressColor(
                  (empData?.tasksCompleted / empData?.tasksAssign) * 100
                )}
                value={(empData?.tasksCompleted / empData?.tasksAssign) * 100}
              />
            </div>

            <div className="mt-4">
              <div className="flex justify-between mb-2 mt-2">
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  Per Day Task Completion
                </p>
                <p className="text-medium font-bold  text-[#7D7D7D]">
                  {empData?.perDayTasks}%
                </p>
              </div>
              <Progress
                isStriped
                aria-label="Loading..."
                className="max-w-full"
                color={getProgressColor(
                  (empData?.tasksCompleted / empData?.tasksAssign) * 100
                )}
                value={(empData?.tasksCompleted / empData?.tasksAssign) * 100}
              />
            </div>

            <div className="flex mt-7 text-sm text-gray-700 justify-between">
              <div>
                <p className="font-medium flex items-center gap-1">
                  <Award size={16} /> Achievements
                </p>
                <p className="text-xl font-bold ">{empData?.achievements}</p>
              </div>
              <div>
                <p className="font-medium flex items-center gap-1">
                  <CalendarCheck size={16} /> Tenure
                </p>
                <p className="text-xl font-bold">{empData?.duration} Years</p>
              </div>
              <div>
                <p className="font-medium flex items-center gap-1">
                  <TriangleAlert size={16} /> Warnings
                </p>
                <p className="text-xl font-bold">{empData?.warnings}</p>
              </div>
              <div>
                <p className="font-medium flex items-center gap-1">
                  <ChartNoAxesCombined size={16} /> Salary Hike
                </p>
                <p className="text-xl font-bold">{empData?.salaryHike}</p>
              </div>
              <div>
                <p className="font-medium flex items-center gap-1">
                  <BadgeDollarSign size={16} /> Dues
                </p>
                <p className="text-xl font-bold">{empData?.dues}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance */}
        <div className="mt-10">
          <div>
            <div className="text-2xl font-bold  flex items-center text-gray-600">
              <AlarmClock className="w-7 h-7 inline mr-2" />
              Attendance Progress
            </div>
          </div>
          <div className="flex-1 h-px bg-[#dedfdf] mx-2 my-4 self-center" />

          <div className="mt-4">
            <div className="flex justify-between mb-2 mt-2">
              <p className="text-medium font-bold  text-[#7D7D7D]">Overall</p>
              <p className="ttext-medium font-bold  text-[#7D7D7D]">
                {empData?.attendance?.overall}%
              </p>
            </div>
            <Progress
              isStriped
              aria-label="Loading..."
              className="max-w-full"
              color={getProgressColor(empData?.attendance?.overall)}
              value={empData?.attendance?.overall}
            />
          </div>

          <div className="flex mt-7 text-sm text-gray-700 justify-between">
            <div>
              <p className="font-medium flex items-center gap-1">
                <CalendarClock size={16} /> Avg. Working Hours
              </p>
              <p className="text-xl font-bold">
                {empData?.attendance?.workingHours}
              </p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <AlarmClock size={16} /> Avg. OverTime
              </p>
              <p className="text-xl font-bold">
                {empData?.attendance?.overTime}
              </p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <CalendarX size={16} /> Avg. Leaves
              </p>
              <p className="text-xl font-bold">{empData?.attendance?.leaves}</p>
            </div>
            <div>
              <p className="font-medium flex items-center gap-1">
                <UserX size={16} /> Avg. Absents
              </p>
              <p className="text-xl font-bold">
                {empData?.attendance?.absents}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ListLayout>
  );
}
const InfoRow = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {label}
    </span>
    <span className="text-sm font-medium text-gray-900 mt-1">
      {value ?? "—"}
    </span>
  </div>
);