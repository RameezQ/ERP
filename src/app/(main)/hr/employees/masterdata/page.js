"use client";

import React from "react";
import { Button, Spinner, Tooltip } from "@heroui/react";
import { Download, X } from "lucide-react";
import MasterData from "@/components/hr/employees/MasterData";
import { useEmployees } from "@/hooks/useCrud";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import moment from "moment";
import IconButton from "@/components/ui/IconButton";

const EmployeeMasterDataPage = () => {
  const router = useRouter();
  const { useGetAll } = useEmployees();
  const params = React.useMemo(() => ({ page: 1, pageSize: 1000 }), []);
  const { data, isLoading } = useGetAll(params);
  const employees = data?.employees || [];

  const columns = [
    {
      key: "employeeId",
      label: "Employee ID",
      readOnly: true,

      accessor: (e) => e.employeeId || "N/A",
    },
    {
      key: "firstName",
      label: "First Name",
      readOnly: true,

      accessor: (e) => e.firstName || "N/A",
    },
    {
      key: "lastName",
      label: "Last Name",
      readOnly: true,

      accessor: (e) => e.lastName || "N/A",
    },
    {
      key: "fullName",
      label: "Full Name",
      readOnly: true,

      accessor: (e) =>
        `${e.firstName || ""} ${e.lastName || ""}`.trim() || "N/A",
    },
    {
      key: "email",
      label: "Email",
      readOnly: true,
      accessor: (e) => e.email || "N/A",
    },
    {
      key: "phone",
      label: "Phone",
      readOnly: true,
      accessor: (e) => e.phone || "N/A",
    },
    {
      key: "department",
      label: "Department",
      readOnly: true,

      accessor: (e) => e.department?.title || "N/A",
    },
    {
      key: "designation",
      label: "Designation",
      readOnly: true,

      accessor: (e) => e.designation?.title || "N/A",
    },
    {
      key: "joiningDate",
      label: "Joining Date",
      readOnly: true,

      accessor: (e) =>
        e.joiningDate ? moment(e.joiningDate).format("YYYY-MM-DD") : "N/A",
    },
    {
      key: "salary",
      label: "Salary",
      readOnly: true,
      accessor: (e) => e.salary ?? "N/A",
    },
    {
      key: "status",
      label: "Status",
      readOnly: true,
      accessor: (e) => e.status || "N/A",
    },
    {
      key: "address",
      label: "Address",
      readOnly: true,
      accessor: (e) => e.address || "N/A",
    },
    {
      key: "dateOfBirth",
      label: "Date of Birth",
      readOnly: true,

      accessor: (e) =>
        e.dateOfBirth ? moment(e.dateOfBirth).format("YYYY-MM-DD") : "N/A",
    },
    { key: "gender", label: "Gender", accessor: (e) => e.gender || "N/A" },
    {
      key: "maritalStatus",
      label: "Marital Status",
      readOnly: true,
      accessor: (e) => e.maritalStatus || "N/A",
    },
    {
      key: "emergencyContact",
      label: "Emergency Contact",
      readOnly: true,

      accessor: (e) => e.emergencyContact || "N/A",
    },
    {
      key: "emergencyPhone",
      label: "Emergency Phone",
      readOnly: true,

      accessor: (e) => e.emergencyPhone || "N/A",
    },
    {
      key: "company",
      label: "Company",
      readOnly: true,

      accessor: (e) => e.company?.companyName || "N/A",
    },
    {
      key: "createdAt",
      label: "Created At",
      readOnly: true,

      accessor: (e) =>
        e.createdAt ? moment(e.createdAt).format("YYYY-MM-DD HH:mm") : "N/A",
    },
  ];

  const handleExport = () => {
    const header = columns.map((c) => c.label);
    const body = employees.map((item) =>
      columns.map((col) => col.accessor(item))
    );
    const ws = XLSX.utils.aoa_to_sheet([header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Employees");
    XLSX.writeFile(wb, "employees.xlsx");
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h1 className="text-base sm:text-lg font-semibold text-gray-800">
          Employee Master Data
        </h1>
        <div className="flex items-center gap-2">
          <Tooltip content="Export to Excel">
            <IconButton
              size="sm"
              color="success"
              variant="solid"
              onClick={handleExport}
            >
              <Download className="w-4 h-4 text-white" />
            </IconButton>
          </Tooltip>
          <Button
            size="sm"
            color="danger"
            variant="flat"
            startContent={<X size={16} />}
            onPress={() => router.push("/hr/employees")}>
            Exit
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden p-3 sm:p-4">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <Spinner label="Loading employees..." />
          </div>
        ) : (
          <MasterData data={employees} heightOffset={160} />
        )}
      </div>
    </div>
  );
};

export default EmployeeMasterDataPage;
