"use client";

import React, { useMemo } from "react";
import Spreadsheet from "react-spreadsheet";
import moment from "moment";

const MasterData = ({ data = [], heightOffset = 280 }) => {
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

  // Convert your data into spreadsheet-compatible 2D array
  const spreadsheetData = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [[]];

    // Header row
    const headers = columns.map((col) => ({ value: col.label }));

    // Data rows
    const rows = data.map((item) =>
      columns.map((col) => ({ value: col.accessor(item) }))
    );

    return [headers, ...rows];
  }, [data]);

  return (
    <div className="bg-white rounded-2xl shadow border border-gray-200 w-full p-4">
      
      <div
        className="overflow-auto"
        style={{ height: `calc(100vh - ${heightOffset}px)` }}
      >
        <Spreadsheet data={spreadsheetData} readOnly className="text-xs" />
      </div>
    </div>
  );
};

export default MasterData;
