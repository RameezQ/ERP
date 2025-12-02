"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Eye,
  Filter,
  Download,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  XCircle,
  Clock,
  CheckCircle,
  Trash2,
} from "lucide-react";
import moment from "moment";
import {
  Button,
  Tooltip,
  Input,
  Card,
  CardBody,
  Skeleton,
  Badge,
  Chip,
  Avatar,
  Pagination,
  Select,
  SelectItem,
} from "@heroui/react";
import RequestAction from "@/components/hr/request/RequestAction";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/lib/useAuth";
import { toast } from "sonner";
import dayjs from "dayjs";

export default function RequestTable({ querry, id, category }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const { permissions } = useAuth();
  const canViewRequest = permissions?.hasPermission?.("request.view");
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  // Drawer state
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Debounce search term to avoid too many API calls
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  // Fetch requests with server-side filtering, searching, and pagination
  const fetchRequests = useCallback(
    async (
      page = currentPage,
      search = debouncedSearchTerm,
      status = filterStatus,
      limit = pageSize
    ) => {
      try {
        setLoading(true);

        // Build query parameters
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
        });

        if (search && search.trim()) {
          params.append("search", search.trim());
        }

        if (status !== "ALL") {
          params.append("status", status);
        }

        if (category) {
          params.append("category", category);
        }

        const res = await fetch(`/api/request?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to fetch requests");
        console.log("Api responsie", requests);
        const json = await res.json();

        setRequests(Array.isArray(json.result) ? json.result : []);
        setTotalPages(json.totalPages || 0);
        setTotalRecords(json.totalRecords || 0);
        setCurrentPage(json.currentPage || 1);
      } catch (err) {
        console.error(err);
        setRequests([]);
        setTotalPages(0);
        setTotalRecords(0);
      } finally {
        setLoading(false);
      }
    },
    [currentPage, debouncedSearchTerm, filterStatus, pageSize]
  );

  // Fetch when search, filter, or page size changes → reset to page 1
  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filters change
  }, [debouncedSearchTerm, filterStatus, pageSize]);
  // Fetch when currentPage changes (including reset to 1)
  useEffect(() => {
    fetchRequests(currentPage, debouncedSearchTerm, filterStatus, pageSize);
  }, [currentPage, debouncedSearchTerm, filterStatus, pageSize, fetchRequests]);
  useEffect(() => {
    if (querry > 0) {
      fetchRequests(currentPage);
    }
  }, [querry, fetchRequests, currentPage]);
  // Handle page size change
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(parseInt(newPageSize));
    setCurrentPage(1);
  };
  // Handle status filter change
  const handleStatusChange = (status) => {
    setFilterStatus(status);
    setCurrentPage(1);
  };

  // Handle search change
  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "PENDING":
        return "warning";
      case "APPROVED":
        return "success";
      case "REJECTED":
        return "danger";
      default:
        return "default";
    }
  };

  const renderApprovalHierarchy = (row) => {
    const approvals = Array.isArray(row?.approvals) ? row.approvals : [];
    if (approvals.length === 0)
      return <span className="text-xs text-gray-500">No approvers</span>;

    return (
      <div className="flex items-center gap-1 overflow-x-auto max-w-xs p-1">
        {approvals.map((approval, idx) => {
          const fullName = approval?.userDetails
            ? `${approval.userDetails.firstName} ${
                approval.userDetails.lastName || ""
              }`.trim()
            : "Unknown";
          const initials = fullName
            .split(" ")
            .map((name) => name.charAt(0).toUpperCase())
            .join("");

          // Get approval status for coloring
          const status = approval.status || "PENDING";
          const bgColor =
            status === "APPROVED"
              ? "bg-green-100 text-green-800 border-green-200"
              : status === "REJECTED"
              ? "bg-red-100 text-red-800 border-red-200"
              : "bg-yellow-100 text-yellow-800 border-yellow-200";

          const statusIcon =
            status === "APPROVED" ? (
              <CheckCircle className="w-2 h-2" />
            ) : status === "REJECTED" ? (
              <XCircle className="w-2 h-2" />
            ) : (
              <Clock className="w-2 h-2" />
            );

          // Get first letter of first name for avatar fallback
          const avatarLetter =
            approval?.userDetails?.firstName?.[0]?.toUpperCase() || "A";

          return (
            <div key={approval.userId || idx} className="flex items-center">
              <Tooltip
                content={`${fullName} - ${status}`}
                placement="top"
                showArrow
                closeDelay={100}
              >
                <div
                  className={`relative border-2 rounded-full transition-all duration-200 ${bgColor}`}
                >
                  {approval?.userDetails?.avatar?.url ? (
                    <img
                      src={approval.userDetails.avatar.url}
                      alt={fullName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-xs font-semibold text-gray-700">
                      {avatarLetter}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                    {statusIcon}
                  </div>
                </div>
              </Tooltip>

              {idx < approvals.length - 1 && (
                <div className="w-3 h-0.5 bg-gray-300 mx-1"></div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const isTodayWithinLeave = (row) => {
    try {
      if (row?.category !== "leave") return false;
      const start = row?.details?.startDate
        ? new Date(row.details.startDate)
        : null;
      const end = row?.details?.endDate ? new Date(row.details.endDate) : null;
      if (!start || !end || isNaN(start) || isNaN(end)) return false;
      const today = new Date();
      // Normalize to ignore time
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      today.setHours(12, 0, 0, 0);
      return today >= start && today <= end;
    } catch (_) {
      return false;
    }
  };

  const handleCancelLeave = async (row) => {
    try {
      const res = await fetch(`/api/request/${row._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancelLeave" }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success)
        throw new Error(data?.message || "Failed to cancel leave");
      toast.success("Leave cancelled successfully");
      await fetchRequests(
        currentPage,
        debouncedSearchTerm,
        filterStatus,
        pageSize
      );
    } catch (e) {
      console.error(e);
    }
  };
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-8 rounded" />
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center space-x-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
              </div>
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-32 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-16 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-20 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-20 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-8 w-8 rounded-lg" />
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <>
      <Card className="w-full shadow-lg border-0">
        <CardBody className="p-0">
          {/* Filters Section */}
          <div className="px-6 py-4 bg-white border-b border-gray-100">
            <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-1">
                <div className="flex-1 max-w-md">
                  <Input
                    placeholder="Search by staff name, reason, or category..."
                    startContent={<Search className="w-4 h-4 text-gray-400" />}
                    variant="bordered"
                    size="sm"
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="w-full "
                    isClearable
                    onClear={() => handleSearchChange("")}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 whitespace-nowrap">
                    Filter by:
                  </span>
                  {["ALL", "PENDING", "APPROVED", "REJECTED"].map((status) => (
                    <Tooltip
                      key={status}
                      content={`Show ${status.toLowerCase()} requests`}
                      placement="top"
                    >
                      <Chip
                        size="sm"
                        variant={filterStatus === status ? "solid" : "bordered"}
                        color={filterStatus === status ? "primary" : "default"}
                        className="cursor-pointer transition-all hover:scale-105"
                        onClick={() => handleStatusChange(status)}
                      >
                        {status}
                      </Chip>
                    </Tooltip>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 whitespace-nowrap">
                    Show:
                  </span>
                  <Select
                    size="sm"
                    variant="bordered"
                    selectedKeys={[pageSize.toString()]}
                    onSelectionChange={(keys) =>
                      handlePageSizeChange(Array.from(keys)[0])
                    }
                    className="w-20"
                  >
                    <SelectItem key="5" value="5">
                      5
                    </SelectItem>
                    <SelectItem key="10" value="10">
                      10
                    </SelectItem>
                    <SelectItem key="25" value="25">
                      25
                    </SelectItem>
                    <SelectItem key="50" value="50">
                      50
                    </SelectItem>
                    <SelectItem key="100" value="100">
                      100
                    </SelectItem>
                  </Select>
                </div>
              </div>
            </div>
          </div>
          {/* Table Section */}
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-slate-50">
                <tr>
                  {[
                    "Sr.",
                    "Staff",
                    "Request date",
                    "Category",
                    "created at",
                    "Status",
                    "Actions",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {loading ? (
                  <LoadingSkeleton />
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                          <Filter className="w-8 h-8 text-gray-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">
                            No requests found
                          </h3>
                          <p className="text-sm text-gray-500 mt-1">
                            {searchTerm || filterStatus !== "ALL"
                              ? "Try adjusting your search or filter criteria"
                              : "No HR requests have been submitted yet"}
                          </p>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  requests.map((row, index) => (
                    <tr
                      key={row._id || index}
                      className="hover:bg-gray-50 transition-all duration-200 group"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          {row.employee?.avatar?.url ? (
                            <Avatar
                              size="sm"
                              src={row.employee.avatar.url}
                              name={row.employee?.firstName || "N/A"}
                              className="bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-medium">
                              {row.employee?.firstName
                                ? row.employee.firstName.charAt(0).toUpperCase()
                                : "N"}
                              {row.employee?.lastName
                                ? row.employee.lastName.charAt(0).toUpperCase()
                                : "A"}
                            </div>
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {row.employee
                                ? `${row.employee.firstName} ${
                                    row.employee.lastName || ""
                                  }`.trim()
                                : "N/A"}
                            </div>
                            <div className="text-xs text-gray-500">
                              ID: {row.employee?.employeeId || "N/A"}
                              {console.log(row, "all data")}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <div
                            className="text-sm text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors"
                            // title={row.details?.reason || "N/A"}
                          >
                            {row.details?.startDate && row.details?.endDate ? (
                              <>
                                {new Date(
                                  row.details.startDate
                                ).toLocaleDateString("en-US", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}{" "}
                                <span className="text-blue-500">to</span>{" "}
                                {new Date(
                                  row.details.endDate
                                ).toLocaleDateString("en-US", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </>
                            ) : row.details?.lastDay ? (
                              <>
                                Last Day:{" "}
                                {new Date(
                                  row.details.lastDay
                                ).toLocaleDateString("en-US", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </>
                            ) : (
                              dayjs(row.details.dateOfRequest).format(
                                "MMM DD, YYYY"
                              )
                            )}
                          </div>

                          {row.details?.reason &&
                            row.details.reason.length > 50 && (
                              <div className="text-xs text-gray-500 mt-1">
                                Click to view full reason
                              </div>
                            )}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <Chip
                          size="sm"
                          variant="flat"
                          color="primary"
                          className="font-medium"
                        >
                          {row.category || "N/A"}
                        </Chip>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {row.submittedAt
                          ? moment(row.submittedAt).format("MMM DD, YYYY")
                          : "N/A"}
                      </td>

                      <td className=" whitespace-nowrap">
                        {renderApprovalHierarchy(row)}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {canViewRequest && (
                          <div className="flex items-center gap-2 justify-center">
                            <Tooltip content="Review Request" placement="top">
                              <Button
                                size="sm"
                                variant="flat"
                                isIconOnly
                                className="rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-all duration-200 hover:scale-110"
                                onPress={() => {
                                  setSelectedRequest(row);
                                  setIsOpen(true);
                                }}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Tooltip>
                            {isTodayWithinLeave(row) &&
                              row.employee.isOnLeave === true && (
                                <Tooltip content="Cancel Leave" placement="top">
                                  <Button
                                    size="sm"
                                    variant="flat"
                                    className="rounded-lg bg-red-50 px-3 hover:bg-red-100 text-red-600 transition-all duration-200"
                                    onPress={() => handleCancelLeave(row)}
                                  >
                                    Cancel Leave
                                  </Button>
                                </Tooltip>
                              )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination and Footer Section */}
          {!loading && totalRecords > 0 && (
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Results Info */}
                <div className="text-sm text-gray-600">
                  Showing {(currentPage - 1) * pageSize + 1} to{" "}
                  {Math.min(currentPage * pageSize, totalRecords)} of{" "}
                  {totalRecords} results
                  {searchTerm && (
                    <span className="ml-2 text-blue-600">
                      • Filtered by &ldquo;{searchTerm}&rdquo;
                    </span>
                  )}
                  {filterStatus !== "ALL" && (
                    <span className="ml-2 text-blue-600">
                      • Status: {filterStatus}
                    </span>
                  )}
                </div>

                {/* Pagination */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="flat"
                      isIconOnly
                      onPress={() =>
                        setCurrentPage(Math.max(1, currentPage - 1))
                      }
                      isDisabled={currentPage === 1 || loading}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>

                    <span className="text-sm text-gray-600 px-2">
                      Page {currentPage} of {totalPages}
                    </span>

                    <Button
                      size="sm"
                      variant="flat"
                      isIconOnly
                      onPress={() =>
                        setCurrentPage(Math.min(totalPages, currentPage + 1))
                      }
                      isDisabled={currentPage === totalPages || loading}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  {totalPages > 1 && (
                    <Pagination
                      size="sm"
                      total={totalPages}
                      page={currentPage}
                      onChange={setCurrentPage}
                      showControls={false}
                      className="hidden sm:flex"
                      isDisabled={loading}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          {!loading && totalRecords > 0 && (
            <div className="px-6 py-3 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
              <div className="flex items-center justify-center sm:justify-end space-x-6 text-xs text-gray-500">
                <span className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                  <span>Pending</span>
                </span>
                <span className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span>Approved</span>
                </span>
                <span className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                  <span>Rejected</span>
                </span>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Drawer Components */}
      <RequestAction
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        request={selectedRequest}
        setRequests={(updatedRequests) => {
          // When a request is updated through the drawer, refresh the current page
          fetchRequests(currentPage);
        }}
      />
    </>
  );
}
