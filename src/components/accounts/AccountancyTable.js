"use client";
import { useState, useEffect } from "react";
import { Eye, Filter, ChevronLeft, ChevronRight, Search } from "lucide-react";
import {
  Button,
  Tooltip,
  Input,
  Card,
  CardBody,
  Skeleton,
  Chip,
  Pagination,
  Select,
  SelectItem,
} from "@heroui/react";

const dummyRequests = [
  {
    _id: "1",
    name: "Cash Account",
    type: "Asset",
    detailType: "Bank",
    balance: 25000,
    status: "ACTIVE",
  },
  {
    _id: "2",
    name: "Salary Expense",
    type: "Expense",
    detailType: "Payroll",
    balance: -15000,
    status: "INACTIVE",
  },
  {
    _id: "3",
    name: "Sales Revenue",
    type: "Income",
    detailType: "Product Sales",
    balance: 78000,
    status: "ACTIVE",
  },
];

export default function AccountancyTable({ querry }) {
  const [requests, setRequests] = useState(dummyRequests);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const totalRecords = requests.length;
  const totalPages = Math.ceil(totalRecords / pageSize);

  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      let filtered = [...dummyRequests];

      if (searchTerm) {
        filtered = filtered.filter(
          (r) =>
            r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.detailType.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      if (filterStatus !== "ALL") {
        filtered = filtered.filter(
          (r) => r.status.toUpperCase() === filterStatus.toUpperCase()
        );
      }

      setRequests(filtered);
      setCurrentPage(1);
      setLoading(false);
    }, 100); // 100ms is enough to show loading

    // Cleanup timeout if effect re-runs
    return () => clearTimeout(timer);
  }, [searchTerm, filterStatus, querry]);

  const getStatusColor = (status) => {
    switch (status) {
      case "ACTIVE":
        return "success";
      case "INACTIVE":
        return "danger";
      default:
        return "default";
    }
  };

  // Pagination slice
  const paginatedRequests = requests.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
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
    <Card className="w-full shadow-lg border-0">
      <CardBody className="p-0">
        {/* Filters Section */}
        <div className="px-6 py-4 bg-white border-b border-gray-100">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-1">
              <div className="flex-1 max-w-md">
                <Input
                  placeholder="Search by name, type, or detail type..."
                  startContent={<Search className="w-4 h-4 text-gray-400" />}
                  variant="bordered"
                  size="sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                  isClearable
                  onClear={() => setSearchTerm("")}
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 whitespace-nowrap">
                  Filter by:
                </span>
                {["ALL", "ACTIVE", "INACTIVE"].map((status) => (
                  <Chip
                    key={status}
                    size="sm"
                    variant={filterStatus === status ? "solid" : "bordered"}
                    color={filterStatus === status ? "primary" : "default"}
                    className="cursor-pointer"
                    onClick={() => setFilterStatus(status)}
                  >
                    {status}
                  </Chip>
                ))}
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
                  "#",
                  "Name",
                  "Type",
                  "Detail Type",
                  "Balance",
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
                    <div className="flex flex-col items-center">
                      <Filter className="w-8 h-8 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600">No data found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRequests.map((row, index) => (
                  <tr key={row._id}>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {(currentPage - 1) * pageSize + index + 1}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {row.type}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {row.detailType}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {row.balance.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <Chip size="sm" color={getStatusColor(row.status)}>
                        {row.status}
                      </Chip>
                    </td>
                    <td className="px-6 py-4">
                      <Tooltip content="View Request">
                        <Button size="sm" isIconOnly variant="flat">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Tooltip>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalRecords > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
            <span className="text-sm text-gray-600">
              Showing {(currentPage - 1) * pageSize + 1} to{" "}
              {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords}{" "}
              results
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                isIconOnly
                onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                isDisabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                size="sm"
                isIconOnly
                onPress={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                isDisabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
