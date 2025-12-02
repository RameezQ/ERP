"use client";
import React, { useState, useMemo, useEffect } from "react";
import { Card, CardBody, CardHeader, Button } from "@heroui/react";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import AssignFeedback from "../../../../components/feedback/AssignFeedback";
import useAllEmployees from "@/hooks/useAllEmployees";

const Page = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectAll, setSelectAll] = useState(true);
  const { employees, loading } = useAllEmployees();

  useEffect(() => {
    if (selectAll) {
      setSelectedUser({
        _id: "all",
        name: "All Employees",
        firstName: "All",
        lastName: "Employees",
        empNo: "ALL",
      });
    } else {
      setSelectedUser(null);
    }
  }, [selectAll]);

  // When a specific employee is selected from dropdown, uncheck "Select All"
  const handleEmployeeSelect = (empNo, employee) => {
    if (employee?._id !== "all") {
      setSelectAll(false);
    }
    setSelectedUser(employee);
  };

  const handleClearSelection = () => {
    setSelectAll(false);
    setSelectedUser(null);
  };

  return (
    <div className="h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto h-full">
        <Card className="rounded-xl shadow-lg border border-gray-200 h-full">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6">
            <h1 className="text-2xl md:text-3xl font-bold">Assign Feedback</h1>
            <p className="text-blue-100 mt-1 text-sm font-medium">
              Select an employee to assign or manage their feedback reports
            </p>
          </div>
          <CardBody className="p-6">
            <div className="space-y-6">
              <div className="w-full">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Employee
                  </label>
                  {selectAll && (
                    <Button
                      onClick={handleClearSelection}
                      variant="light"
                      color="danger"
                    >
                      Clear Selection
                    </Button>
                  )}
                </div>

                <SearchableEmployeeSelect
                  value={selectedUser?._id || ""}
                  selectedEmployee={selectedUser}
                  onSelectionChange={handleEmployeeSelect}
                  placeholder="Search and select an employee..."
                  className="w-full"
                  allowSelectAll={false} // Optional: hide "Select All" from dropdown since we have checkbox
                  disabled={selectAll}
                />
              </div>

              {selectedUser ? (
                <div className="mt-2">
                  <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="bg-blue-100 text-blue-700 text-xs px-2.5 py-0.5 rounded-full">
                        Selected
                      </span>
                      {selectedUser._id === "all"
                        ? "All Employees"
                        : selectedUser.name ||
                          `${selectedUser.firstName} ${selectedUser.lastName}`}
                    </h2>
                    <AssignFeedback
                      id={selectedUser._id}
                      reportsTo={selectedUser.reportsTo}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex justify-center items-center h-40 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 mt-4">
                  <div className="text-center">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <p className="mt-3 text-gray-500 text-sm">
                      Please select an employee to assign feedback reports
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Page;
