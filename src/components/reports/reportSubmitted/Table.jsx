"use client";
import React from "react";
import { Pencil, Eye, FileText, Check } from "lucide-react";
import {
  Skeleton,
  Spinner,
  Tooltip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Button,
  Avatar,
  AvatarGroup,
} from "@heroui/react";
import { format } from "date-fns";
import { useAuth } from "@/lib/useAuth";
import { getColorFromName } from "@/lib/utils";
import AvatarComponent from "../../ui/Avatar";

const ReportSubmitTable = ({
  data,
  onView,
  onEdit,
  loading,
  onDelete,
  onRespond,
  employees = [],
}) => {
  console.log(data, "report submitted data");
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <div className="flex items-center space-x-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40 rounded" />
                <Skeleton className="h-3 w-32 rounded" />
              </div>
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-20 rounded-md" />
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <div className="space-y-1">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-16 rounded-full" />
          </td>
        </tr>
      ))}
    </>
  );
  const { user, permissions } = useAuth();
  const myId = user?._id || user?.id;

  const getCreatedById = (report) => {
    const owner = report?.createdBy;
    if (!owner) return null;
    if (typeof owner === "object") return owner._id || owner.id || null;
    return owner;
  };

  const canEditReport = (report) => {
    const isCreator = Boolean(
      myId &&
        getCreatedById(report) &&
        String(myId) === String(getCreatedById(report))
    );
    const hasUpdatePermission = permissions?.hasPermission?.(
      "report_templates.update"
    );
    return isCreator || hasUpdatePermission;
  };

  return (
    <div className="overflow-x-auto rounded-2xl shadow-lg border border-gray-200 bg-white">
      <table className="min-w-full text-sm text-left table-auto">
        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-10 shadow-sm">
          <tr>
            {[
              "Title",
              "Submitted By",
              "Reporting To",
              "Submitted Date",
              "Status",
              "Actions",
            ].map((head, idx) => (
              <th
                key={idx}
                className={`px-4 py-4 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap bg-[#F5F7F8]
                      ${
                        head === "Actions"
                          ? "text-center sticky right-0 z-20 bg-[#F5F7F8]"
                          : head === "Status"
                          ? "sticky right-12 z-20 bg-[#F5F7F8]"
                          : "text-left"
                      }
                    `}>
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <LoadingSkeleton />
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                    <FileText className="w-8 h-8 text-gray-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">
                      No Report Templates Found
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Create your first report template to get started
                    </p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            data?.map((report, index) => (
              <tr
                key={report._id || index}
                className="even:bg-gray-50/30 transition-all duration-200 hover:shadow-lg hover:bg-blue-50/50 hover:-translate-y-0.5 border-b border-gray-100">
                <td className="px-4 py-4 border-b border-gray-100">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <Tooltip
                        content={report.templateName || "Untitled Report"}
                        placement="top">
                        <p className="text-sm font-semibold text-gray-900 truncate w-40 cursor-pointer">
                          {report.templateName || "Untitled Report"}
                        </p>
                      </Tooltip>
                      <p className="text-xs">{report.company?.companyName}</p>
                      {report.description && (
                        <p className="text-xs text-gray-500 truncate mt-1">
                          {report.description}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 border-b border-gray-100">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                    {report.respondentId?.firstName || "General"}{" "}
                    {report.respondentId?.lastName || "User"}
                  </span>
                </td>
                <td className="px-4 py-4 border-b border-gray-100">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium  text-gray-800 capitalize">
                    {(() => {
                      const list = report.reportingTo ? report.reportingTo : [];
                      console.log(list, "list");
                      if (list.length === 0) {
                        return (
                          <span className="text-gray-400 text-sm">N/A</span>
                        );
                      }

                      return (
                        <div className="flex items-center space-x-0">
                          {list?.map((primary) => {
                            return (
                              <AvatarComponent
                                data={primary.userId || primary}
                                key={primary._id || primary}
                              />
                            );
                          })}
                        </div>
                      );
                    })()}
                  </span>
                </td>
                {/* <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-green-100 text-green-600 rounded-full text-xs font-medium">
                      {report.completionPercentage || 0}%
                    </span>
                  </div>
                </td> */}
                {/* <td className="px-4 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-purple-100 text-purple-600 rounded-full text-xs font-medium">
                      {report.answers?.length || 0}
                    </span>
                    <span className="text-sm text-gray-600">
                      Response
                      {(report.answers?.length || 0) !== 1 ? "s" : ""}
                    </span>
                  </div>
                </td> */}
                {/* <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center  text-xs font-medium">
                      {report.company?.companyName || "N/A"}
                    </span>
                  </div>
                </td> */}

                <td className="px-4 py-4 border-b border-gray-100 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {report.createdAt
                      ? format(new Date(report.createdAt), "MMM dd, yyyy")
                      : "-"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {report.createdAt
                      ? format(new Date(report.createdAt), "hh:mm a")
                      : ""}
                  </div>
                </td>

                <td className="px-4 py-4 border-b border-gray-100 sticky right-12 z-10 bg-white">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                      report.status === "active"
                        ? "bg-green-100 text-green-700 border border-green-200"
                        : report.status === "draft"
                        ? "bg-yellow-100 text-yellow-700 border border-yellow-200"
                        : report.status === "paused"
                        ? "bg-orange-100 text-orange-700 border border-orange-200"
                        : report.status === "archived"
                        ? "bg-gray-100 text-gray-700 border border-gray-200"
                        : report.status === "deleted"
                        ? "bg-red-100 text-red-700 border border-red-200"
                        : "bg-blue-100 text-blue-600 border border-blue-200"
                    }`}>
                    {report.status || "draft"}
                  </span>
                </td>

                <td className="px-4 py-4 border-b border-gray-100 text-center sticky right-0 z-10 bg-white">
                  <div className="flex items-center justify-center space-x-1">
                    <Tooltip content="View Report" placement="top">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="primary"
                        className="hover:bg-blue-100"
                        onPress={() => onView(report)}>
                        <Eye size={16} />
                      </Button>
                    </Tooltip>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ReportSubmitTable;
