"use client";

import React, { useEffect, useState } from "react";
import moment from "moment";
import { Pencil, Trash2, Eye, MoreHorizontal } from "lucide-react";
import StatusBadge from "../../ui/Status";
import { employeeStatus } from "@/utils/Enums";
import Image from "next/image";
import { useAuth } from "@/lib/useAuth";
import { Skeleton } from "@heroui/react";
import Sorting from "@/components/ui/Sorting";

const EmployeeTable = ({ data, onView, onEdit }) => {
  const { permissions } = useAuth();
  const canEditEmployee = permissions?.hasPermission("employee.edit");
  const canViewEmployee = permissions?.hasPermission("employee.view");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };
  useEffect(() => {
    console.log("📌 EmployeeTable data:", data);
  }, [data]);
const sortedData = [...(data || [])].sort((a, b) => {
  const valA = a.employeeId || "";
  const valB = b.employeeId || "";

  if (sortOrder === "asc") return valA.localeCompare(valB);
  return valB.localeCompare(valA);
});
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

  return (
    <div className="overflow-x-auto rounded-2xl shadow border border-gray-200 w-full">
      <table className="w-full text-sm text-left table-auto">
        {/* added table-auto */}
        <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
          <tr>
            <th className="p-3 border-b  border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              <Sorting
                label="Emp No"
                columnKey="employeeId"
                sortBy={sortBy}
                sortOrder={sortOrder}
                handleSort={handleSort}
              />
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Employee
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Designation
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Joining Date
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Nationality
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Status
            </th>

            <th className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap">
              Actions
            </th>
          </tr>
        </thead>

        <tbody>
          {sortedData.map((emp, index) => {
            const totalLeaves = Object.values(emp.leaveBalance || {}).reduce(
              (sum, val) => sum + (val || 0),
              0
            );

            return (
              <tr
                key={emp._id || index}
                className="hover:bg-gray-100 hover:shadow-lg even:bg-gray-50/50 transition-colors">
                {/* Emp No */}
                <td className="p-3 border-b border-gray-100 font-medium text-gray-800 whitespace-nowrap">
                  {emp.employeeId}
                </td>
                {/* Profile Pic */}
                <td className="p-3 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    {/* Avatar or Initials */}
                    {emp.avatar?.url ? (
                      <Image
                        width={36}
                        height={36}
                        src={emp.avatar.url}
                        alt={
                          `${emp.firstName || ""} ${
                            emp.lastName || ""
                          }`.trim() || "Employee"
                        }
                        className="w-9 h-9 rounded-full border border-gray-200 shadow-sm object-cover"
                      />
                    ) : (
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-gray-200 text-gray-600 text-sm font-medium">
                        {emp.firstName?.charAt(0)?.toUpperCase() || "?"}
                      </span>
                    )}
                    <div className="flex flex-col">
                      <div>
                        <span className="text-sm font-medium text-gray-800 whitespace-nowrap">
                          {emp.firstName || emp.lastName}{" "}
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            {emp.department?.title || "N/A"}
                          </span>
                        </span>
                      </div>
                      <span className="text-xs">
                        {emp.company?.companyName || "N/A"}
                      </span>
                    </div>
                  </div>
                </td>
                {/* Department */}

                {/* Designation */}
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {emp.designation?.title || "N/A"}
                </td>
                {/* Joining Date */}
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {emp.joiningDate
                    ? moment(emp.joiningDate).format("DD MMM YYYY")
                    : "N/A"}
                </td>
                {/* Nationality */}
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {emp.nationality || "N/A"}
                </td>

                {/* Status */}
                <td className="p-3 border-b border-gray-100 text-center">
                  {(() => {
                    const empStatus = employeeStatus.find(
                      (s) => s.value === emp.status
                    );
                    return (
                      empStatus && (
                        <StatusBadge
                          label={empStatus.name}
                          Icon={empStatus.icon}
                          bgColor={empStatus.bgColor}
                          textColor={empStatus.textColor}
                        />
                      )
                    );
                  })()}
                </td>
                {/* Actions */}
                <td className="p-3 border-b border-gray-100 ">
                  <div className="text-center space-x-2 flex ">
                    {canViewEmployee && (
                      <button
                        className="p-1.5 rounded-lg hover:bg-blue-100 text-blue-600 transition cursor-pointer"
                        onClick={() => onView(emp)}>
                        <Eye size={16} />
                      </button>
                    )}
                    {canEditEmployee && (
                      <button
                        className="p-1.5 rounded-lg hover:bg-yellow-100 text-yellow-600 transition cursor-pointer"
                        onClick={() => onEdit(emp)}>
                        <Pencil size={16} />
                      </button>
                    )}
                  </div>
                  {/* <button
                    className="p-1.5 rounded-lg hover:bg-red-100 text-red-600 transition cursor-pointer"
                    onClick={() => onAction(emp)}
                  >
                    <MoreHorizontal size={16} />
                  </button> */}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default EmployeeTable;
