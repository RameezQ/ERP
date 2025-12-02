"use client";
import { useState } from "react";
import moment from "moment";
import {
  Calendar,
  Clock,
  Search,
  RefreshCcw,
  Filter,
  Download,
  Pencil,
  Save,
  XCircle,
  CheckCircle,
  CalendarX,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Users,
  Camera,
  Circle,
  MoreHorizontal,
  Upload,
  ClipboardList,
  Edit,
  Eye,
  UserCheck,
  FileText,
  Settings,
  RotateCw,
  RotateCwIcon,
  HistoryIcon,
  Route,
} from "lucide-react";
import StatusBadge from "@/components/ui/Status";
import { attendanceStatus } from "@/utils/Enums";
import Image from "next/image";
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Input,
  Select,
  SelectItem,
  Tooltip,
  useDisclosure,
} from "@heroui/react";
import { FileUpload, PrimaryButton, SecButton } from "@/components/ui";
import { useAttendance, useDepartments, useCompanies } from "@/hooks/useCrud";
import { useSearch } from "@/hooks/useDebounce";
import apiClient from "@/lib/api/apiClient";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ListLayout } from "@/components/layouts";
import { DailyAttendanceMetaData } from "@/utils/metaData";
import Pagination from "@/components/ui/Pagination";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import AddAttendanceModal from "@/components/hr/attendence/AddAttendanceModal";
import InputField from "@/components/reports/InputFiled";
import { useAuth } from "@/lib/useAuth";
import IconButton from "@/components/ui/IconButton";
import { tr } from "zod/v4/locales";

export default function DailyAttendance() {
  const router = useRouter();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const {
    isOpen: isAddOpen,
    onOpen: onAddOpen,
    onOpenChange: onAddOpenChange,
  } = useDisclosure();
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { searchTerm, debouncedSearchTerm, setSearchTerm } = useSearch("", 300);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { permissions } = useAuth();
  const canCreate = permissions?.hasPermission?.("attendance.create");
  const canEditAttendance = permissions?.hasPermission?.("attendance.edit");
  const canViewAttendance = permissions?.hasPermission?.("attendance.view");

  // Separate state for DatePicker display
  const [selectedDateRange, setSelectedDateRange] = useState([
    new Date(), // Today as start date
    new Date(), // Today as end date
  ]);

  const [filters, setFilters] = useState({
    search: "",
    page: 1,
    pageSize: 10,
    from: moment().startOf("day").format("YYYY-MM-DD HH:mm:ss"),
    to: moment().endOf("day").format("YYYY-MM-DD HH:mm:ss"),
    status: "all",
    department: "all",
    company: "all",
    searchFields: "firstName,lastName",
  });

  const { useGetAll } = useAttendance();
  const { useGetAll: useGetAllDepartment } = useDepartments();
  const { useGetAll: useGetAllCompanies } = useCompanies();

  const { data: companiesDataRaw } = useGetAllCompanies();
  const companies = companiesDataRaw?.companies || companiesDataRaw || [];

  const { data: departmentsDataRaw } = useGetAllDepartment();
  const departments =
    departmentsDataRaw?.departments || departmentsDataRaw || [];
  const {
    data: employeesData,
    refetch,
    isLoading,
    isFetching,
  } = useGetAll({
    ...filters,
    search: debouncedSearchTerm,
  });

  const transactions = employeesData?.attendance || [];
  const totalRecords = employeesData?.total || 0;
  const totalPages = employeesData?.totalPages || 1;
  const stats = employeesData?.stats || 1;
  console.log(stats, "transactions");
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const handleDateRangeChange = (dates) => {
    const [start, end] = dates;

    // Always update the visual state of date picker
    setSelectedDateRange([start, end]);

    // Only update filters when BOTH dates are selected
    if (start && end) {
      setFilters((prev) => ({
        ...prev,
        from: moment(start).startOf("day").format("YYYY-MM-DD HH:mm:ss"),
        to: moment(end).endOf("day").format("YYYY-MM-DD HH:mm:ss"),
        page: 1, // Reset to first page when filtering
      }));
    }
  };

  const handlePageChange = ({ selected }) => {
    console.log("Page Change:", {
      selected,
      totalPages,
      currentPage: filters.page,
    });

    setFilters((prev) => ({
      ...prev,
      page: selected + 1,
    }));
  };

  const handleEditClick = (employee) => {
    setSelectedEmployee(employee);
    console.log("Selected Employee:", employee);
    onOpen();
  };

  const handleInputChange = (field, value) => {
    if (field == "checkIn") {
      setSelectedEmployee((prev) => ({
        ...prev,
        isManualEditCheckIn: value != "--",
      }));
    }
    if (field == "checkOut") {
      setSelectedEmployee((prev) => ({
        ...prev,
        isManualEditCheckOut: value != "--",
      }));
    }
    setSelectedEmployee((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    if (!selectedEmployee) return;
    try {
      await apiClient.put(`attendance/${selectedEmployee._id}`, {
        checkIn: selectedEmployee.checkIn,
        checkOut: selectedEmployee.checkOut,
        status: selectedEmployee.status,
        isManualEditCheckIn: selectedEmployee.isManualEditCheckIn,
        isManualEditCheckOut: selectedEmployee.isManualEditCheckOut,
      });
      onOpenChange();
      refetch();
    } catch (error) {
      console.error("Update error:", error);
      alert("Failed to update attendance");
    }
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    const today = new Date();
    setSelectedDateRange([today, today]); // Reset date picker to today
    setFilters({
      search: "",
      page: 1,
      pageSize: 10,
      from: moment().startOf("day").format("YYYY-MM-DD HH:mm:ss"),
      to: moment().endOf("day").format("YYYY-MM-DD HH:mm:ss"),
      status: "all",
      department: "all",
      company: "all",
      searchFields: "firstName,lastName",
    });
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncResults, setSyncResults] = useState(null); // Store last sync results
  const [isExporting, setIsExporting] = useState(false);

  const handleClick = () => {
    router.push("/hr/attendence/uploadAttendence");
  };
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSync = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/attendanceSync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "range",
          from: filters.from,
          to: filters.to,
          // skipPrevious: true, // 🔥 This avoids syncing yesterday
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Store sync results for display - handle new nested structure
        setSyncResults(data.result);

        const { summary } = data.result;
        toast.success(
          `✅ Sync Completed! ${
            summary?.totalRecords || 0
          } records processed (${summary?.newRecords || 0} new, ${
            summary?.updatedRecords || 0
          } updated)`
        );

        // Show error details if any
        if (data.result.stats?.errors > 0) {
          toast.warning(
            `⚠️ ${data.result.stats.errors} errors occurred during sync`
          );
        }

        // Refresh the data to show updated attendance
        refetch();
      } else {
        toast.error(`❌ Sync failed: ${data.message || data.error}`);
      }
    } catch (error) {
      console.error("Sync error:", error);
      toast.error(`❌ Sync failed: ${error.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle export to Excel
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await fetch(
        `/api/attendance?search=${filters.search}&from=${filters.from}&to=${filters.to}&status=${filters.status}&department=${filters.department}&company=${filters.company}&page=1&pageSize=${totalRecords}`
      );
      const fullData = await res.json();
      const allRecords = fullData?.attendance || [];
      const exportData = allRecords.map((attendance) => ({
        "Employee ID": attendance.empNo,
        "Employee Name": `${attendance.employee?.firstName || ""} ${
          attendance.employee?.lastName || ""
        }`.trim(),
        Department: attendance.employee?.department?.title || "N/A",
        Designation: attendance.employee?.designation || "N/A",
        Date: moment(attendance.date).format("YYYY-MM-DD"),
        Day: attendance.dayOfWeek,
        "Check In": attendance.checkIn,
        "Check Out": attendance.checkOut,
        Status: attendance.status,
        "Total Hours": attendance.totalHours || "N/A",
      }));
      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Set column widths
      const colWidths = [
        { wch: 12 }, // Employee ID
        { wch: 20 }, // Employee Name
        { wch: 15 }, // Department
        { wch: 15 }, // Designation
        { wch: 12 }, // Date
        { wch: 10 }, // Day
        { wch: 10 }, // Check In
        { wch: 10 }, // Check Out
        { wch: 10 }, // Status
        { wch: 12 }, // Total Hours
      ];
      ws["!cols"] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Attendance Records");

      // Generate filename with date range
      const startDate = moment(selectedDateRange[0]).format("YYYY-MM-DD");
      const endDate = moment(selectedDateRange[1]).format("YYYY-MM-DD");
      const filename = `Attendance_Report_${startDate}_to_${endDate}.xlsx`;

      // Save file
      XLSX.writeFile(wb, filename);

      toast.success(
        `✅ Attendance report exported successfully! (${exportData.length} records)`
      );
    } catch (error) {
      console.error("Export error:", error);
      toast.error("❌ Failed to export attendance report");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <ListLayout
      metaData={DailyAttendanceMetaData}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={
        <div className="flex items-center gap-3">
          <div className="relative">
            <InputField
              size="sm"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setFilters((pre) => ({
                  ...pre,
                  page: 1,
                }));
              }}
              startContent={<Search className="w-4 h-4 text-gray-400" />}
              className="min-w-[280px]"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Reset Filters */}
            {(filters.status !== "all" || searchTerm) && (
              <Tooltip content="Reset All Filters" showArrow closeDelay={100}>
                <SecButton
                  className="flex items-center justify-center min-w-10 h-8 rounded-lg"
                  onClick={handleResetFilters}
                  color="warning"
                  variant="flat">
                  <RefreshCcw className="w-4 h-4" />
                </SecButton>
              </Tooltip>
            )}
            {/* Refresh */}
            <Tooltip content="Refresh Data" showArrow closeDelay={100}>
              <SecButton
                className="flex items-center justify-center min-w-10 h-8 rounded-lg"
                onClick={handleRefresh}
                disabled={isLoading || isFetching || isRefreshing}>
                {isLoading || isFetching || isRefreshing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCcw className="w-4 h-4" />
                )}
              </SecButton>
            </Tooltip>

            {/* Sync Attendance */}
            <Tooltip content="Sync from Machine" showArrow closeDelay={100}>
              <SecButton
                className="flex items-center justify-center min-w-10 h-8 rounded-lg"
                onClick={handleSync}
                disabled={isRefreshing}
                variant={isRefreshing ? "solid" : "bordered"}>
                {isRefreshing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <HistoryIcon className="w-4 h-4" />
                )}
              </SecButton>
            </Tooltip>

            {/* Import Attendance */}
            <Tooltip content="Import from Excel" showArrow closeDelay={100}>
              <SecButton
                className="flex items-center justify-center min-w-10 h-8 rounded-lg"
                onClick={handleClick}>
                <Upload className="w-4 h-4" />
              </SecButton>
            </Tooltip>
            <div className="flex items-center gap-3">
              <Tooltip content="Export to Excel">
                <IconButton
                  size="sm"
                  color="success"
                  variant="solid"
                  onClick={handleExport}>
                  <Download className="w-4 h-4 text-white" />
                </IconButton>
              </Tooltip>
            </div>
            {/* Add Attendance */}
            {canCreate && (
              <Tooltip content="Add New Attendance" showArrow closeDelay={100}>
                <PrimaryButton
                  className="flex items-center justify-center min-w-10 h-8 rounded-lg"
                  onClick={onAddOpen}>
                  <ClipboardList className="w-4 h-4" />
                </PrimaryButton>
              </Tooltip>
            )}
          </div>
        </div>
      }>
      <div className="min-h-screen">
        <div className="container mx-auto space-y-8">
          {/* Stats Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
            {[
              {
                label: "All Employees",
                count: stats.all > 0 ? stats.all : totalRecords,
                icon: <Users className="text-gray-600" />,
                bg: "bg-gradient-to-br from-gray-50 to-gray-100",
                border: "border-gray-200",
                trend: "",
                trendUp: true,
                status: "all",
              },
              {
                label: "Present Today",
                count: stats.present || 0,
                icon: <Users className="text-green-600" />,
                bg: "bg-gradient-to-br from-green-50 to-green-100",
                border: "border-green-200",
                trend: "+2.5%",
                trendUp: true,
                status: "present",
              },
              {
                label: "Absent Today",
                count: stats.absent || 0,
                icon: <XCircle className="text-red-600" />,
                bg: "bg-gradient-to-br from-red-50 to-red-100",
                border: "border-red-200",
                trend: "-1.2%",
                trendUp: false,
                status: "absent",
              },
              {
                label: "Late Arrivals",
                count: stats.late || 0,
                icon: <Clock className="text-orange-600" />,
                bg: "bg-gradient-to-br from-orange-50 to-orange-100",
                border: "border-orange-200",
                trend: "-0.8%",
                trendUp: false,
                status: "late",
              },
              {
                label: "On Leave",
                count: stats.leave || 0,
                icon: <CalendarX className="text-purple-600" />,
                bg: "bg-gradient-to-br from-purple-50 to-purple-100",
                border: "border-purple-200",
                trend: "+3.1%",
                trendUp: true,
                status: "leave",
              },
              {
                label: "Half Day",
                count: stats.halfDay || stats.half_day || 0,
                icon: <Calendar className="text-blue-600" />,
                bg: "bg-gradient-to-br from-blue-50 to-blue-100",
                border: "border-blue-200",
                trend: "0%",
                trendUp: true,
                status: "halfDay",
              },
            ].map(
              ({ label, count, icon, bg, border, trend, trendUp, status }) => (
                <div
                  key={label}
                  className={`${bg} ${border} border cursor-pointer rounded-2xl p-4 shadow-lg hover:shadow-2xl transition-all duration-300 ${
                    filters.status === status
                      ? "ring-2 ring-blue-500 ring-offset-2"
                      : ""
                  }`}
                  onClick={() => {
                    handleFilterChange("status", status);
                  }}>
                  <div className="">
                    <p className="text-sm font-medium text-gray-600 mb-2">
                      {label}
                    </p>
                    <div className="flex items-center justify-between mt-5">
                      <div className="p-4 rounded-xl bg-white shadow-sm">
                        {icon}
                      </div>
                      <p className="text-3xl font-bold text-gray-900 mb-1">
                        {count}
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>

          {/* Sync Results */}
          {syncResults && (
            <div className="bg-white rounded-2xl shadow-lg border border-blue-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-blue-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                    <div className="p-2 bg-blue-500 rounded-lg">
                      <RefreshCcw className="w-5 h-5 text-white" />
                    </div>
                    Sync Results
                  </h3>
                  <button
                    onClick={() => setSyncResults(null)}
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-100 transition-colors">
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600 mb-1">
                      {syncResults.summary?.totalRecords || 0}
                    </div>
                    <div className="text-sm text-gray-600">Total Processed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600 mb-1">
                      {syncResults.summary?.newRecords || 0}
                    </div>
                    <div className="text-sm text-gray-600">New Records</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-orange-600 mb-1">
                      {syncResults.summary?.updatedRecords || 0}
                    </div>
                    <div className="text-sm text-gray-600">Updated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-600 mb-1">
                      {syncResults.summary?.recordsWithCheckOut || 0}
                    </div>
                    <div className="text-sm text-gray-600">With Check-out</div>
                  </div>
                </div>

                {syncResults.stats?.errors > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h4 className="text-sm font-semibold text-red-800 mb-3 flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      Sync Errors ({syncResults.stats.errors})
                    </h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {syncResults.stats.errorDetails?.map((error, index) => (
                        <div
                          key={index}
                          className="text-sm text-red-700 bg-white rounded-lg p-2">
                          <span className="font-medium">
                            Employee #{error.empNo}
                          </span>
                          <span className="text-gray-600 mx-2">•</span>
                          <span className="text-gray-600">{error.date}</span>
                          <span className="mx-2">•</span>
                          <span>{error.error}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <DatePicker
                      selectsRange
                      startDate={selectedDateRange[0]}
                      endDate={selectedDateRange[1]}
                      onChange={handleDateRangeChange}
                      isClearable={true}
                      placeholderText="Select date range"
                      className="w-64 pl-10 pr-4 py-3 text-gray-700 border border-gray-300 rounded-xl focus:outline-none focus:ring-0 focus:ring-blue-400 focus:border-blue-400 hover:border-blue-400"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="w-5 h-5 text-gray-700" />
                    </div>
                  </div>
                </div>
                {filters.status !== "all" && (
                  <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 w-full">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500 rounded-lg">
                          <Filter className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-blue-900">
                            Active Filter Applied
                          </h4>
                          <p className="text-sm text-blue-700">
                            Showing only employees with status:{" "}
                            <span className="font-semibold capitalize">
                              {filters.status}
                            </span>
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        color="primary"
                        variant="flat"
                        onPress={() => handleFilterChange("status", "all")}
                        startContent={<XCircle className="w-4 h-4" />}>
                        Clear Filter
                      </Button>
                    </div>
                  </div>
                )}
                <div className="text-sm text-gray-600 whitespace-nowrap">
                  Showing {transactions.length} of {totalRecords} records
                </div>
              </div>
            </div>

            {/* {isFilterOpen && (
              <div className="px-6 py-6 bg-gray-50 border-t border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company
                    </label>
                    <Select
                      selectedKeys={[filters.company]}
                      onChange={(e) =>
                        handleFilterChange("company", e.target.value)
                      }
                      className="w-full"
                      radius="lg"
                    >
                      <SelectItem key="all" value="all">
                        All Companies
                      </SelectItem>
                      {companies?.map((co) => (
                        <SelectItem key={co._id} value={co._id}>
                          {co.name}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Department
                    </label>
                    <Select
                      selectedKeys={[filters.department]}
                      onChange={(e) =>
                        handleFilterChange("department", e.target.value)
                      }
                      className="w-full"
                      radius="lg"
                    >
                      <SelectItem key="all" value="all">
                        All Departments
                      </SelectItem>
                      {departments?.map((dept) => (
                        <SelectItem key={dept._id} value={dept._id}>
                          {dept.title}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <Select
                      selectedKeys={[filters.status]}
                      onChange={(e) =>
                        handleFilterChange("status", e.target.value)
                      }
                      className="w-full"
                      radius="lg"
                    >
                      {attendanceStatus.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.name}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <SecButton
                      onPress={handleResetFilters}
                      className="w-full rounded-xl"
                      startContent={<RefreshCcw className="w-4 h-4" />}
                    >
                      Reset Filters
                    </SecButton>
                  </div>
                </div>
              </div>
            )} */}
          </div>
          {/* Data Table */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            {/* <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <div className="p-2 bg-gray-700 rounded-lg">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  Attendance Records
                </h3>
              </div>
            </div> */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gradient-to-r from-gray-50 to-slate-50">
                  <tr>
                    {[
                      "Employee",
                      "Department",
                      "Day",
                      "Shifts",
                      "Check In",
                      "Check Out",
                      "Status",
                      "Actions",
                    ].map((col) => (
                      <th
                        key={col}
                        className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                  {isLoading || isFetching || isRefreshing ? (
                    Array.from({ length: 8 }).map((_, index) => (
                      <tr
                        key={index}
                        className="hover:bg-gray-25 transition-colors duration-200">
                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                            <div className="space-y-2">
                              <div className="h-3 bg-gray-200 rounded animate-pulse w-24"></div>
                              <div className="h-2 bg-gray-200 rounded animate-pulse w-16"></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-20"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-6 bg-gray-200 rounded-full animate-pulse w-20"></div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="h-8 bg-gray-200 rounded animate-pulse w-8"></div>
                        </td>
                      </tr>
                    ))
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <div className="p-6 bg-gray-100 rounded-full">
                            <Users className="w-12 h-12 text-gray-400" />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              No attendance records found
                            </h3>
                            <p className="text-sm text-gray-500 max-w-sm">
                              There are no attendance records matching your
                              current filters. Try adjusting your search
                              criteria or date range.
                            </p>
                          </div>
                          <div className="flex gap-3 mt-4">
                            <Button
                              size="sm"
                              variant="flat"
                              onPress={handleResetFilters}
                              startContent={<RefreshCcw className="w-4 h-4" />}>
                              Reset Filters
                            </Button>
                            <Button
                              size="sm"
                              color="primary"
                              onPress={() =>
                                router.push("/hr/attendence/uploadAttendence")
                              }
                              startContent={<Upload className="w-4 h-4" />}>
                              Upload Attendance
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    transactions.map(
                      (a) => (
                        console.log(
                          transactions,
                          "transactions attendance data"
                        ),
                        (
                          <tr
                            key={a._id}
                            className={`transition-colors duration-200 ${
                              a.isManualEditCheckIn || a.isManualEditCheckOut
                                ? "bg-amber-50/50"
                                : "hover:bg-gray-50"
                            }`}>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-3">
                                <div className="relative">
                                  {a.employee?.avatar?.url ? (
                                    <Image
                                      src={a.employee.avatar.url}
                                      alt={a.employee?.firstName || "Employee"}
                                      width={40}
                                      height={40}
                                      className="h-10 w-10 rounded-full border-2 border-gray-100 object-cover"
                                      onError={(e) =>
                                        (e.currentTarget.src =
                                          "/default-avatar.png")
                                      }
                                    />
                                  ) : (
                                    <div className="h-10 w-10 rounded-full border-2 border-gray-100 flex items-center justify-center bg-gray-200 text-gray-600 font-semibold">
                                      {a.employee?.firstName
                                        ?.charAt(0)
                                        ?.toUpperCase() || "?"}
                                    </div>
                                  )}
                                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                                    {a.employee?.firstName +
                                      " " +
                                      (a.employee?.lastName || "")}
                                    <span className="text-sm font-medium text-gray-900">
                                      (#{a.empNo})
                                    </span>
                                    {(a.isManualEditCheckIn ||
                                      a.isManualEditCheckOut) && (
                                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                                        <Pencil className="w-3 h-3" />
                                        Manual
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">
                                    {a.employee?.designation?.title || "N/A"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {a.employee?.department?.title || "N/A"}
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 font-medium">
                                {a.dayOfWeek}
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 font-medium">
                                {a.shift?.shiftName}
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <span className="text-sm font-medium text-gray-900 flex items-center gap-1">
                                  {a.checkIn}
                                  {a.isManualEditCheckIn && (
                                    <Pencil className="w-3 h-3 text-amber-600" />
                                  )}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                {a.checkOut === "Leave" ||
                                a.checkOut === "--" ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                    <span className="text-sm text-gray-500 flex items-center gap-1">
                                      {a.checkOut}
                                      {a.isManualEditCheckOut && (
                                        <Pencil className="w-3 h-3 text-amber-600" />
                                      )}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                    <span className="text-sm font-medium text-gray-900 flex items-center gap-1">
                                      {a.checkOut}
                                      {a.isManualEditCheckOut && (
                                        <Pencil className="w-3 h-3 text-amber-600" />
                                      )}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              {(() => {
                                const empStatusInfo = attendanceStatus.find(
                                  (s) => s.value === a.status
                                );
                                return (
                                  empStatusInfo && (
                                    <StatusBadge
                                      label={empStatusInfo.name}
                                      Icon={empStatusInfo.icon}
                                      bgColor={empStatusInfo.bgColor}
                                      textColor={empStatusInfo.textColor}
                                    />
                                  )
                                );
                              })()}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-left">
                              <div className="flex items-center gap-2">
                                {canViewAttendance && (
                                  <Tooltip content="View Details">
                                    <Button
                                      onPress={() =>
                                        router.push(`/hr/attendence/${a._id}`)
                                      }
                                      size="sm"
                                      variant="flat"
                                      isIconOnly
                                      className="rounded-lg">
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </Tooltip>
                                )}
                                {canEditAttendance && (
                                  <Tooltip content="Edit Record">
                                    <Button
                                      size="sm"
                                      variant="flat"
                                      isIconOnly
                                      className="rounded-lg"
                                      color="primary"
                                      onClick={() => handleEditClick(a)}>
                                      <Pencil className="w-4 h-4" />
                                    </Button>
                                  </Tooltip>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
              <Pagination
                currentPage={filters.page}
                totalPages={totalPages}
                totalRecords={totalRecords}
                pageSize={filters.pageSize}
                onPageChange={(page) => {
                  console.log("Changing to page:", page);
                  setFilters((prev) => ({
                    ...prev,
                    page: page,
                  }));
                }}
              />
            </div>
          </div>

          {/* Attendance Module Quick Actions */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
              <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                <div className="p-2 bg-blue-500 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-white" />
                </div>
                Attendance Module
              </h3>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Bulk Check-in */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                      <UserCheck className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Bulk Check-in
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Mark multiple employees as present
                      </p>
                      <Button
                        size="sm"
                        color="success"
                        variant="flat"
                        className="rounded-lg">
                        Start Check-in
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Manual Entry */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                      <Edit className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Manual Entry
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Add attendance records manually
                      </p>
                      <Button
                        size="sm"
                        color="primary"
                        variant="flat"
                        className="rounded-lg"
                        onClick={onAddOpen}>
                        Add Record
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Reports */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition-colors">
                      <FileText className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Generate Reports
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Create detailed attendance reports
                      </p>
                      <Button
                        size="sm"
                        color="secondary"
                        variant="flat"
                        className="rounded-lg">
                        View Reports
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Late Arrivals */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-orange-100 rounded-lg group-hover:bg-orange-200 transition-colors">
                      <Clock className="w-5 h-5 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Late Arrivals
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Review and manage late arrivals
                      </p>
                      <Button
                        size="sm"
                        color="warning"
                        variant="flat"
                        className="rounded-lg">
                        Manage Late
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Holidays & Leaves */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-yellow-100 rounded-lg group-hover:bg-yellow-200 transition-colors">
                      <CalendarX className="w-5 h-5 text-yellow-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Holidays & Leaves
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Manage holidays and leave requests
                      </p>
                      <Button size="sm" variant="flat" className="rounded-lg">
                        Manage Leaves
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Settings */}
                <div className="p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all duration-300 group">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-gray-100 rounded-lg group-hover:bg-gray-200 transition-colors">
                      <Settings className="w-5 h-5 text-gray-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        Attendance Settings
                      </h4>
                      <p className="text-sm text-gray-600 mb-3">
                        Configure attendance policies
                      </p>
                      <Button size="sm" variant="flat" className="rounded-lg">
                        Settings
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Drawer isOpen={isOpen} onOpenChange={onOpenChange}>
        <DrawerContent className="w-full max-w-lg mx-auto bg-white rounded-t-lg">
          {(onClose) => (
            <>
              <DrawerHeader className="flex items-center gap-4 p-6 border-b border-gray-200 bg-gray-50">
                <div className="relative w-16 h-16 overflow-hidden rounded-full border border-gray-300 shadow-sm flex items-center justify-center bg-gray-100">
                  {selectedEmployee?.employee?.avatar?.url ? (
                    <img
                      src={selectedEmployee.employee.avatar.url}
                      alt="Employee Avatar"
                      className="object-cover w-full h-full"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gray-200 text-gray-600 font-semibold text-xl">
                      {selectedEmployee?.employee?.firstName
                        ?.charAt(0)
                        ?.toUpperCase() || "?"}
                    </div>
                  )}
                </div>
                <div className="flex flex-col">
                  <h3 className="text-xl font-semibold text-gray-900">
                    {selectedEmployee?.employee?.firstName || "Employee Name"}
                  </h3>
                  <div className="flex items-center">
                    <p className="text-sm text-gray-500">
                      {selectedEmployee?.employee?.designation?.title ||
                        "Position"}{" "}
                      ·{" "}
                    </p>

                    <p>
                      {selectedEmployee?.employee?.department?.title ||
                        "Department"}
                    </p>
                  </div>

                  <p className="text-sm text-gray-400">
                    {selectedEmployee?.employee?.email || "Email not available"}
                  </p>
                </div>
              </DrawerHeader>

              <DrawerBody className="flex flex-col gap-6 p-6">
                <Input
                  type="time"
                  label="Check-In Time"
                  placeholder="e.g., 09:00"
                  value={selectedEmployee?.checkIn || ""}
                  onChange={(e) => handleInputChange("checkIn", e.target.value)}
                  startContent={<Clock className="w-4 h-4 text-gray-400" />}
                  className="w-full"
                />

                <Input
                  type="time"
                  label="Check-Out Time"
                  placeholder="e.g., 17:00"
                  value={selectedEmployee?.checkOut || ""}
                  onChange={(e) =>
                    handleInputChange("checkOut", e.target.value)
                  }
                  startContent={<Clock className="w-4 h-4 text-gray-400" />}
                  className="w-full"
                />
                <Select
                  label="Attendance Status"
                  selectedKeys={
                    selectedEmployee?.status ? [selectedEmployee.status] : []
                  }
                  onChange={(e) => handleInputChange("status", e.target.value)}
                  startContent={
                    <CheckCircle className="w-4 h-4 text-gray-400" />
                  }
                  className="w-full">
                  {attendanceStatus.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.name}
                    </SelectItem>
                  ))}
                </Select>
              </DrawerBody>

              <DrawerFooter className="flex items-center justify-end gap-3 p-4 border-t border-gray-200">
                <SecButton
                  onPress={onClose}
                  startContent={<XCircle className="w-4 h-4" />}>
                  Cancel
                </SecButton>

                <PrimaryButton
                  onPress={handleSave}
                  startContent={<Save className="w-4 h-4" />}>
                  Save
                </PrimaryButton>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>

      {/* Add Attendance Modal Component */}
      {isAddOpen && (
        <AddAttendanceModal
          isOpen={isAddOpen}
          onOpenChange={onAddOpenChange}
          onSuccess={refetch}
        />
      )}
    </ListLayout>
  );
}
