"use client";
import AssignReport from "@/components/reports/AssignReport";

import React, { useState } from "react";
import { Card, CardBody, CardHeader } from "@heroui/react";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";

const Page = () => {
  const [selectedUser, setSelectedUser] = useState(null);

  return (
    <div className="p-6 space-y-6 h-screen">
      <Card className="h-full">
        <CardHeader>
          <h1 className="text-2xl font-semibold">Assign Report</h1>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            <SearchableEmployeeSelect
              value={selectedUser?._id || ""}
              selectedEmployee={selectedUser}
              onSelectionChange={(empNo, employee) => {
                setSelectedUser(employee);
              }}
              placeholder="Search and select employee..."
              className="w-full"
            />

            {selectedUser ? (
              <AssignReport
                id={selectedUser._id}
                reportsTo={selectedUser.reportsTo}
              />
            ) : (
              <div className="text-center py-8 text-gray-500">
                Please select a user/employee to assign reports
              </div>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default Page;
