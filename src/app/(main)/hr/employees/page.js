"use client";

import ListLayout from "@/components/layouts/ListLayout";
import React, { useState, useMemo } from "react";
import {
  UserPlus,
  Award,
  Users,
  ClipboardCheck,
  CalendarCheck,
  Trophy,
  Briefcase,
  User,
  Building,
  BadgeDollarSign,
  Filter as FilterIcon,
  ChevronDown,
  LayoutGrid,
  List,
  Copy,
  Download,
  ArrowDownUp,
} from "lucide-react";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { useRouter } from "next/navigation";
import { employeeData } from "@/utils/metaData";
import { useEmployees } from "@/hooks/useCrud";
import { useDepartments, useCompanies, useDesignations } from "@/hooks/useCrud";
import { SkeletonCard } from "@/components/ui/Loading";
import {
  Button,
  ButtonGroup,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Input,
  Progress,
  Tooltip,
} from "@heroui/react";
import { useSearch } from "@/hooks/useDebounce";
import StatusBadge from "@/components/ui/Status";
import { employeeStatus } from "@/utils/Enums";
import EmployeeTable from "@/components/hr/employees/EmployeeTable";
import MasterData from "@/components/hr/employees/MasterData";
import InputField from "@/components/reports/InputFiled";
import { useAuth } from "@/lib/useAuth";
import IconButton from "@/components/ui/IconButton";
import { toast } from "sonner";
import { SecButton } from "@/components/ui";
import * as XLSX from "xlsx";

import moment from "moment";
import Sorting from "@/components/ui/Sorting";
const EmployeePage = () => {
  const { useGetAll } = useEmployees();
  const { useGetAll: getAllDepartments } = useDepartments();
  const { useGetAll: getAllCompanies } = useCompanies();
  const { useGetAll: getAllDesignations } = useDesignations();
  const router = useRouter();
  const { searchTerm, debouncedSearchTerm, setSearchTerm } = useSearch("");
  const [viewMode, setViewMode] = useState("cards");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  //Add Permissions
  const { permissions } = useAuth();
  const canAdd = permissions?.hasPermission?.("employees.create");
  const canViewDetails = permissions?.hasPermission?.("employees.view");
  const canEditEmployee = permissions?.hasPermission?.("employees.edit");
  // Fetch filter options
  const { data: departmentsDataRaw } = getAllDepartments();
  const departments =
    departmentsDataRaw?.departments || departmentsDataRaw || [];

  const { data: companiesDataRaw } = getAllCompanies();
  const companies = companiesDataRaw?.companies || companiesDataRaw || [];

  const { data: designationsDataRaw } = getAllDesignations();
  const [isExporting, setIsExporting] = useState(false);
  const { data: employeesData, isLoading: employeesLoading } = useGetAll({
    page: 1,
    pageSize: 1000,
  });
  const employees = employeesData?.employees || [];

  const designations =
    designationsDataRaw?.designations || designationsDataRaw || [];
  const [filters, setFilters] = useState({
    search: "",
    page: 1,
    pageSize: 10,
    sortBy: "firstName", 
    sortOrder: "asc",
    status: "all",
    department: "all",
    company: "all",
    designation: "all",
    gender: "all",
    maritalStatus: "all",
    employmentType: "all",
    workLocation: "all",
    joiningFrom: "",
    joiningTo: "",
  });

  React.useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: debouncedSearchTerm,
      page: 1, // Reset to first page when searching
    }));
  }, [debouncedSearchTerm]);

  const { data, isLoading, refetch } = useGetAll(filters);
  const transactions = data?.employees || [];
  const pagination = data?.pagination || {};

  const sortedTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    return [...transactions].sort((a, b) => {
      if (a.status === "Active" && b.status !== "Active") return -1;
      if (b.status === "Active" && a.status !== "Active") return 1;
      return 0;
    });
  }, [transactions]);

  const handleClick = () => {
    router.push("/hr/employees/addEmployee");
  };

  const [copyMsg, setCopyMsg] = useState("");
  const handleCopyLink = async () => {
    const fullUrl = `${window.location.origin}/employeeform`;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = fullUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      toast.success("Link copied successfully!");
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      toast.error("Failed to copy link");
    }
  };

  const handleCopyEmployeeLink = async (id) => {
    const fullUrl = `${window.location.origin}/employeeform/${id}`;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = fullUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      toast.success("Employee link copied successfully!");
    } catch (err) {
      console.error("Clipboard copy failed:", err);
      toast.error("Failed to copy link");
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };
  const handlePageChange = (newPage) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      page: 1,
      pageSize: 10,
      sortBy: "firstName", // 👈 changed
      sortOrder: "asc",
      status: "all",
      department: "all",
      company: "all",
      designation: "all",
      gender: "all",
      maritalStatus: "all",
      employmentType: "all",
      workLocation: "all",
      joiningFrom: "",
      joiningTo: "",
    });
    setSearchTerm("");
  };

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      page: 1,
      pageSize: 10,
      sortBy: "createdAt",
      sortOrder: "desc",
      status: "all",
      department: "all",
      company: "all",
      designation: "all",
      gender: "all",
      maritalStatus: "all",
      employmentType: "all",
      workLocation: "all",
      joiningFrom: "",
      joiningTo: "",
    });
    setSearchTerm("");
  };
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const exportData = employees.map((employee) => ({
        "Employee ID": employee.employeeId || "N/A",
        "First Name": employee.firstName || "N/A",
        "Last Name": employee.lastName || "N/A",
        "Full Name": `${employee.firstName || ""} ${
          employee.lastName || ""
        }`.trim(),
        Email: employee.email || "N/A",
        Phone: employee.phone || "N/A",
        Department: employee.department?.title || "N/A",
        Designation: employee.designation?.title || "N/A",
        "Joining Date": employee.joiningDate
          ? moment(employee.joiningDate).format("YYYY-MM-DD")
          : "N/A",
        Salary: employee.salary || "N/A",
        Status: employee.status || "N/A",
        Address: employee.address || "N/A",
        "Date of Birth": employee.dateOfBirth
          ? moment(employee.dateOfBirth).format("YYYY-MM-DD")
          : "N/A",
        Gender: employee.gender || "N/A",
        "Marital Status": employee.maritalStatus || "N/A",
        "Emergency Contact": employee.emergencyContact || "N/A",
        "Emergency Phone": employee.emergencyPhone || "N/A",
        "Created At": employee.createdAt
          ? moment(employee.createdAt).format("YYYY-MM-DD HH:mm:ss")
          : "N/A",
      }));

      // Create workbook
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Set column widths
      ws["!cols"] = Array(18).fill({ wch: 20 });

      // Add sheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Employee Records");

      // File name
      const filename = `Employee_Records_${moment().format("YYYY-MM-DD")}.xlsx`;

      // Save file
      XLSX.writeFile(wb, filename);

      toast.success(
        `Employee records exported! (${exportData.length} records)`
      );
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export employee records");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div>
      <ListLayout
        metaData={employeeData}
        showBack={true}
        showHome={true}
        handleRefresh={handleRefresh}
        actions={
          <div className="flex gap-3 items-center">
            <InputField
              size="sm"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              inputClass=" h-[32px]"
              containerClass="w-full lg:w-[300px]"
            />
            <Tooltip
              content="Copy Link"
              className="text-gray-700 text-xs"
              showArrow={true}
              closeDelay={100}>
              <div className="relative">
                <IconButton onClick={handleCopyLink} variant="ghost">
                  <Copy className="size-4" />
                </IconButton>
              </div>
            </Tooltip>
            <Tooltip content="Export to Excel">
              <IconButton
                size="sm"
                color="success"
                variant="solid"
                onClick={handleExport}
                isLoading={isExporting}
                // disabled={isExporting || employees.length === 0}
              >
                <Download className="w-4 h-4 text-white" />
              </IconButton>
            </Tooltip>
            {canAdd && (
              <Tooltip
                content="Add New Employee"
                className="text-gray-700 text-xs"
                showArrow={true}
                closeDelay={100}>
                <PrimaryButton size="sm" onClick={handleClick}>
                  <UserPlus />
                </PrimaryButton>
              </Tooltip>
            )}
          </div>
        }>
        {/* Filter Section */}
        <div className="flex flex-wrap justify-between items-center  bg-white border border-gray-200 shadow-sm gap-3 p-4 mb-4 rounded-2xl">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Department Filter */}
            <Dropdown>
              <DropdownTrigger>
                <Button
                  variant="bordered"
                  size="sm"
                  endContent={<ChevronDown size={16} />}
                  className="">
                  <span
                    className={
                      filters.department === "all"
                        ? "text-gray-600 font-normal"
                        : "font-semibold text-gray-800"
                    }>
                    {filters.department === "all"
                      ? "All Departments"
                      : departments.find((d) => d._id === filters.department)
                          ?.title || "Department"}
                  </span>
                </Button>
              </DropdownTrigger>

              <DropdownMenu
                disallowEmptySelection
                aria-label="Department filter"
                selectionMode="single"
                selectedKeys={[filters.department]}
                onAction={(key) => handleFilterChange("department", key)}>
                <DropdownItem key="all">All Departments</DropdownItem>

                {departments.map((dept) => (
                  <DropdownItem key={dept._id}>{dept.title}</DropdownItem>
                ))}
              </DropdownMenu>
            </Dropdown>

            {/* Status Filter */}
            <Dropdown className="text-gray-600">
              <DropdownTrigger>
                <Button
                  variant="bordered"
                  size="sm"
                  endContent={<ChevronDown size={12} />}>
                  <span
                    className={
                      filters.status === "all"
                        ? "text-gray-600 font-normal"
                        : "font-semibold text-gray-800"
                    }>
                    {filters.status === "all" ? "All Status" : filters.status}
                  </span>
                </Button>
              </DropdownTrigger>
              <DropdownMenu
                aria-label="Status filter"
                onAction={(key) => handleFilterChange("status", key)}>
                <DropdownItem key="all">All Status</DropdownItem>
                {[
                  ...employeeStatus.filter((s) => s.value === "active"),
                  ...employeeStatus.filter((s) => s.value !== "active"),
                ].map((status) => (
                  <DropdownItem key={status.value}>{status.name}</DropdownItem>
                ))}
              </DropdownMenu>
            </Dropdown>
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex gap-2 items-center">
              <IconButton
                size="sm"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}>
                <FilterIcon className="size-4" />
              </IconButton>
              <Tooltip
                content={`Sort: ${
                  filters.sortOrder === "asc" ? "Ascending" : "Descending"
                }`}>
                <IconButton
                  size="sm"
                  onClick={() => {
                    setFilters((prev) => ({
                      ...prev,
                      sortOrder: prev.sortOrder === "asc" ? "desc" : "asc",
                    }));
                  }}>
                    <ArrowDownUp className="size-4 " />
                </IconButton>
              </Tooltip>
            </div>
            <div className=" inline-flex rounded-lg border border-gray-200  shadow-sm overflow-hidden">
              <button
                onClick={() => router.push("/hr/employees/masterdata")}
                className={`flex items-center gap-1.5 px-3 h-8 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "masterData"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <LayoutGrid size={14} />
                Preview
              </button>
              {/* List View */}
              <button
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 px-3 h-8 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "list"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <List size={14} />
                List
              </button>

              {/* Cards View */}
              <button
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1.5 px-3 h-8 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-primary text-white"
                    : "bg-white text-gray-600 hover:bg-gray-50"
                }`}>
                <LayoutGrid size={14} />
                Cards
              </button>
            </div>
          </div>
        </div>
        {showAdvancedFilters && (
          <div className="p-4 mb-4 bg-white border border-gray-200 rounded-2xl shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Company Filter */}
              <Dropdown className="text-gray-600">
                <DropdownTrigger>
                  <Button
                    variant="bordered"
                    size="sm"
                    className="min-w-[140px] justify-between  rounded-lg border border-gray-100"
                    endContent={<ChevronDown size={16} />}>
                    <span
                      className={
                        filters.company === "all"
                          ? "text-gray-600 font-normal"
                          : "font-semibold text-gray-800"
                      }>
                      {filters.company === "all"
                        ? "All Companies"
                        : companies.find((c) => c._id === filters.company)
                            ?.companyName || "Company"}
                    </span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label="Company filter"
                  onAction={(key) => handleFilterChange("company", key)}>
                  <DropdownItem key="all">All Companies</DropdownItem>
                  {companies.map((company) => (
                    <DropdownItem key={company._id}>
                      {company.companyName}
                    </DropdownItem>
                  ))}
                </DropdownMenu>
              </Dropdown>

              {/* Designation Filter */}
              <Dropdown className="text-gray-600">
                <DropdownTrigger>
                  <Button
                    variant="bordered"
                    size="sm"
                    className="min-w-[140px] justify-between rounded-lg border border-gray-100"
                    endContent={<ChevronDown size={16} />}>
                    <span
                      className={
                        filters.designation === "all"
                          ? "text-gray-600 font-normal"
                          : "font-semibold text-gray-800"
                      }>
                      {filters.designation === "all"
                        ? "All Designations"
                        : designations.find(
                            (d) => d._id === filters.designation
                          )?.title || "Designation"}
                    </span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label="Designation filter"
                  onAction={(key) => handleFilterChange("designation", key)}>
                  <DropdownItem key="all">All Designations</DropdownItem>
                  {designations.map((designation) => (
                    <DropdownItem key={designation._id}>
                      {designation.title}
                    </DropdownItem>
                  ))}
                </DropdownMenu>
              </Dropdown>

              {/* Sort Dropdown */}
              <Dropdown className="text-gray-600">
                <DropdownTrigger>
                  <Button
                    variant="bordered"
                    size="sm"
                    className="min-w-[140px] justify-between flex rounded-lg border border-gray-100"
                    endContent={<ChevronDown size={16} />}>
                    <span
                      className={
                        filters.sortBy === "all"
                          ? "text-gray-600 font-normal"
                          : "font-semibold text-gray-800"
                      }>
                      Sort:
                      {filters.sortBy === "createdAt"
                        ? "Date Created"
                        : filters.sortBy === "firstName"
                        ? "Name"
                        : filters.sortBy === "joiningDate"
                        ? "Join Date"
                        : filters.sortBy}
                    </span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label="Sort options"
                  onAction={(key) => {
                    const [sortBy, sortOrder] = key.split("-");
                    setFilters((prev) => ({ ...prev, sortBy, sortOrder }));
                  }}>
                  <DropdownItem key="firstName-asc">Asc (A-Z)</DropdownItem>
                  <DropdownItem key="firstName-desc">Desc (Z-A)</DropdownItem>
                  <DropdownItem key="createdAt-desc">Newest First</DropdownItem>
                  <DropdownItem key="createdAt-asc">Oldest First</DropdownItem>
                  <DropdownItem key="joiningDate-desc">
                    Recently Joined
                  </DropdownItem>
                  <DropdownItem key="joiningDate-asc">
                    Oldest Employees
                  </DropdownItem>
                </DropdownMenu>
              </Dropdown>

              {/* Gender */}
              <Dropdown className="text-gray-600">
                <DropdownTrigger>
                  <Button
                    variant="bordered"
                    size="sm"
                    className="min-w-[160px] justify-between rounded-lg border border-gray-100"
                    endContent={<ChevronDown size={16} />}>
                    <span
                      className={
                        filters.gender === "all"
                          ? "text-gray-600 font-normal"
                          : "font-semibold text-gray-800"
                      }>
                      {filters.gender === "all"
                        ? "All Genders"
                        : filters.gender}
                    </span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label="Gender filter"
                  onAction={(key) => handleFilterChange("gender", key)}>
                  <DropdownItem key="all">All Genders</DropdownItem>
                  <DropdownItem key="Male">Male</DropdownItem>
                  <DropdownItem key="Female">Female</DropdownItem>
                  <DropdownItem key="Other">Other</DropdownItem>
                </DropdownMenu>
              </Dropdown>

              {/* Employment Type */}
              <Dropdown className="text-gray-600">
                <DropdownTrigger>
                  <Button
                    variant="bordered"
                    size="sm"
                    className="min-w-[160px] justify-between  rounded-lg border border-gray-100"
                    endContent={<ChevronDown size={16} />}>
                    <span
                      className={
                        filters.employmentType === "all"
                          ? "text-gray-600 font-normal"
                          : "font-semibold text-gray-800"
                      }>
                      {filters.employmentType === "all"
                        ? "All Employment Types"
                        : filters.employmentType}
                    </span>
                  </Button>
                </DropdownTrigger>
                <DropdownMenu
                  aria-label="Employment Type filter"
                  onAction={(key) => handleFilterChange("employmentType", key)}>
                  <DropdownItem key="all">All Employment Types</DropdownItem>
                  <DropdownItem key="Full-time">Full-time</DropdownItem>
                  <DropdownItem key="Part-time">Part-time</DropdownItem>
                  <DropdownItem key="Contract">Contract</DropdownItem>
                  <DropdownItem key="Internship">Internship</DropdownItem>
                  <DropdownItem key="Temporary">Temporary</DropdownItem>
                </DropdownMenu>
              </Dropdown>
              <PrimaryButton size="sm" onPress={clearFilters}>
                Clear Filters
              </PrimaryButton>
            </div>
          </div>
        )}
        <div className="flex justify-end text-sm text-gray-600 ">
          {pagination.total ? (
            <>
              Showing {(pagination.current - 1) * pagination.pageSize + 1} to{" "}
              {Math.min(
                pagination.current * pagination.pageSize,
                pagination.total
              )}{" "}
              of {pagination.total} employees
            </>
          ) : (
            "No employees found"
          )}
        </div>
        <div>
          {isLoading || isRefreshing ? (
            viewMode === "list" ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                <span className="ml-2">Loading...</span>
              </div>
            ) : (
              <div className="flex flex-col gap-10 p-4 mt-4 max-w-7xl w-full">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            )
          ) : sortedTransactions.length === 0 ? (
            <tr>
              <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                No records found.
              </td>
            </tr>
          ) : viewMode === "list" ? (
            <div className="bg-white shadow-md rounded-xl  mt-4 max-w-7xl w-full">
              <EmployeeTable
                data={sortedTransactions}
                onView={(emp) =>
                  router.push(`/hr/employees/employeeDetails/${emp._id}`)
                }
                onEdit={(emp) => router.push(`/hr/employees/${emp._id}`)}
                onAction={(emp) =>
                  router.push(`/hr/employees/actions/${emp._id}`)
                }
              />
            </div>
          ) : viewMode === "cards" ? (
            sortedTransactions.map((a, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl border mb-4 border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200 p-5 w-full ">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  {/* Employee Name & Designation */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">
                      {a.firstName} {a.lastName}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {a.designation?.title || "Designation not set"}
                    </p>
                  </div>

                  {/* Status & Actions */}
                  <div className="flex items-center gap-2">
                    {(() => {
                      const empStatus = employeeStatus.find(
                        (s) => s.value === a.status
                      );
                      return empStatus ? (
                        <StatusBadge
                          label={empStatus.name}
                          Icon={empStatus.icon}
                          bgColor={empStatus.bgColor}
                          textColor={empStatus.textColor}
                        />
                      ) : null;
                    })()}

                    <Dropdown>
                      <DropdownTrigger>
                        <PrimaryButton size="sm" className="px-3 py-1.5">
                          <span className="text-xs font-medium">Actions</span>
                          <ChevronDown className="w-3.5 h-3.5 ml-1" />
                        </PrimaryButton>
                      </DropdownTrigger>
                      <DropdownMenu
                        aria-label="Actions Menu"
                        className="min-w-[200px]">
                        {canViewDetails && (
                          <DropdownItem
                            key="details"
                            onClick={() =>
                              router.push(
                                `/hr/employees/employeeDetails/${a._id}`
                              )
                            }>
                            View Details
                          </DropdownItem>
                        )}
                        {canEditEmployee && (
                          <DropdownItem
                            key="edit"
                            onClick={() =>
                              router.push(`/hr/employees/${a._id}`)
                            }>
                            Edit Employee
                          </DropdownItem>
                        )}
                        <DropdownItem
                          key="copy"
                          onClick={() => handleCopyEmployeeLink(a._id)}>
                          Copy Employee Link
                        </DropdownItem>
                        <DropdownItem
                          key="assign"
                          onClick={() =>
                            router.push(`/hr/employees/assignreport/${a._id}`)
                          }>
                          Assign Report
                        </DropdownItem>
                        <DropdownItem
                          key="status"
                          onClick={() =>
                            router.push(`/hr/employees/actions/${a._id}`)
                          }>
                          Status Change
                        </DropdownItem>
                      </DropdownMenu>
                    </Dropdown>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Avatar Section */}
                  <div className="flex flex-col items-center w-full lg:w-auto lg:items-start">
                    <div
                      onClick={() => {
                        if (canViewDetails) {
                          router.push(`/hr/employees/employeeDetails/${a._id}`);
                        }
                      }}
                      className={`inline-block cursor-pointer ${
                        canViewDetails ? "hover:opacity-90" : ""
                      }`}>
                      <Tooltip
                        content={
                          <div className="text-left p-2">
                            <p className="font-semibold text-gray-900">
                              {a.firstName} {a.lastName || ""}
                            </p>
                            <p className="text-xs text-gray-600">
                              {a.email || "No email"}
                            </p>
                          </div>
                        }
                        placement="top"
                        closeDelay={200}
                        classNames={{
                          base: "before:bg-transparent",
                          content:
                            "bg-white text-gray-900 px-3 py-2 rounded-lg shadow-lg text-sm",
                        }}>
                        {a.avatar?.url ? (
                          <div className="w-[140px] h-[190px] rounded-xl overflow-hidden border-2 border-gray-100">
                            <img
                              src={a.avatar.url}
                              alt={a.firstName || "Employee"}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                const parent = e.currentTarget.parentElement;
                                if (parent) {
                                  parent.innerHTML = `
                  <div class="flex items-center justify-center w-full h-full bg-gray-100 text-gray-600 font-bold text-2xl">
                    ${a.firstName?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                `;
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <div className="flex items-center justify-center w-[140px] h-[190px] rounded-xl bg-gray-100 text-gray-600 font-bold text-2xl border-2 border-gray-100">
                            {a.firstName?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                        )}
                      </Tooltip>
                    </div>
                  </div>

                  {/* Stats & Info Grid */}
                  <div className="flex-1 w-full">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                      <StatItem
                        label="Company"
                        icon={<Building size={14} />}
                        value={a.company?.companyName || "—"}
                      />
                      <StatItem
                        label="Tasks"
                        icon={<ClipboardCheck size={14} />}
                        value={`${a.tasksCompleted || 0} / ${
                          a.tasksAssign || 0
                        }`}
                      />
                      <StatItem
                        label="Attendance"
                        icon={<CalendarCheck size={14} />}
                        value={`${a.attendance || 0}%`}
                      />
                      <StatItem
                        label="Score"
                        icon={<Trophy size={14} />}
                        value={`${a.obtailScore || 0}/${a.totalScore || 0}`}
                      />
                    </div>

                    {/* Performance Bar */}
                    <div className="mb-5">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-1.5">
                          <Briefcase size={16} className="text-gray-600" />
                          <span className="text-sm font-medium text-gray-700">
                            Performance
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-gray-900">
                          {a.performance || 0}%
                        </span>
                      </div>
                      <Progress
                        aria-label="Performance"
                        size="md"
                        classNames={{ indicator: "bg-primary" }}
                        value={a.performance || 10}
                      />
                    </div>

                    {/* Bottom Info Row */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                      <InfoItem
                        label="Achievements"
                        icon={<Award size={14} />}
                        value={a.achievements || 0}
                      />
                      <InfoItem
                        label="Joining Date"
                        icon={<CalendarCheck size={14} />}
                        value={
                          a.joiningDate
                            ? new Date(a.joiningDate)
                                .toISOString()
                                .split("T")[0]
                            : "—"
                        }
                      />
                      <InfoItem
                        label="Employee ID"
                        icon={<User size={14} />}
                        value={a.employeeId || "—"}
                      />
                      <InfoItem
                        label="Department"
                        icon={<Building size={14} />}
                        value={a.department?.title || "—"}
                      />
                      <InfoItem
                        label="Dues"
                        icon={<BadgeDollarSign size={14} />}
                        value={`PKR ${a.dues || 0}`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="mt-4">
              <MasterData data={employees} />
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.total > 0 && pagination.pages > 1 && (
          <div className="flex justify-center mt-8">
            <div className="flex gap-2 items-center">
              <Button
                size="sm"
                variant="ghost"
                className="text-gray-600"
                disabled={pagination.current === 1}
                onPress={() => handlePageChange(pagination.current - 1)}>
                Previous
              </Button>

              {/* Page Numbers */}
              <div className="flex gap-1 text-gray-600">
                {Array.from(
                  { length: Math.min(5, pagination.pages) },
                  (_, i) => {
                    let pageNum;
                    if (pagination.pages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.current <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.current >= pagination.pages - 2) {
                      pageNum = pagination.pages - 4 + i;
                    } else {
                      pageNum = pagination.current - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        size="sm"
                        variant={
                          pagination.current === pageNum ? "solid" : "bordered"
                        }
                        onPress={() => handlePageChange(pageNum)}
                        className="min-w-[40px] text-gray-600 hover:bg-gray-200">
                        {pageNum}
                      </Button>
                    );
                  }
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-gray-600"
                disabled={pagination.current === pagination.pages}
                onClick={() => handlePageChange(pagination.current + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </ListLayout>
    </div>
  );
};
const StatItem = ({ label, icon, value }) => (
  <div className="bg-gray-50 rounded-lg p-3 shadow-md border border-gray-200">
    <p className="text-xs text-gray-600 flex items-center gap-1 mb-1">
      {icon} {label}
    </p>
    <p className="text-sm font-semibold text-gray-900">{value}</p>
  </div>
);

// Reusable Info Item (for bottom row)
const InfoItem = ({ label, icon, value }) => (
  <div>
    <p className="text-xs text-gray-600 flex items-center gap-1">
      {icon} {label}
    </p>
    <p className="text-sm font-medium text-gray-900 mt-1">{value}</p>
  </div>
);
export default EmployeePage;
