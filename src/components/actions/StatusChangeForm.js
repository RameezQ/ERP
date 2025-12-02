"use client";

import { useState, useEffect } from "react";

import {
  Form,
  Input,
  Select,
  SelectItem,
  Textarea,
  Button,
  Card,
  CardBody,
  Spinner,
  addToast,
} from "@heroui/react";
import { User, Building, ClipboardList, UserCheck } from "lucide-react";
import { employeeStatus } from "@/utils/Enums";
import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import { useParams } from "next/navigation";

export default function StatusChangeForm({ user, id }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("");

  useEffect(() => {
    if (user) {
      setEmpData(user);
    } else if (id && !user) {
      setLoading(true);
      fetch(`/api/users/${id}`)
        .then((res) => res.json())
        .then((data) => setEmpData(data))
        .catch(() => {
          addToast({ title: "Failed to load employee data", color: "danger" });
        })
        .finally(() => setLoading(false));
    }
  }, [user]);

  const onSubmit = async (e) => {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(e.currentTarget));

    if (!empData?._id) {
      toast.error("Employee data not available");
      return;
    }

    setIsSubmitting(true);
    try {
      const body = {
        status: data.newStatus,
        notes: data.details,
      };

      const response = await apiClient.put(
        `users/${empData._id}/updateStatus`,
        body
      );

      if (response.data && response.data.data) {
        setEmpData(response.data.data);
        toast.success("Employee status updated successfully!");
        setSelectedStatus("");
        // e.currentTarget.reset();
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentStatusInfo = employeeStatus.find(
    (status) => status.value === empData?.status
  );

  const newStatusInfo = employeeStatus.find(
    (status) => status.value === selectedStatus
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Form className="w-full space-y-6" onSubmit={onSubmit}>
        <Card className="shadow-xl border border-gray-200">
          <CardBody className="p-8">
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <User className="w-5 h-5" />
                Employee Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Employee Name"
                  value={`${empData?.firstName || ""} ${
                    empData?.lastName || ""
                  }`.trim()}
                  disabled
                  startContent={<User className="w-4 h-4 text-gray-400" />}
                  classNames={{
                    input: "text-gray-600",
                  }}
                />
                <Input
                  label="Department"
                  value={empData?.department?.title || ""}
                  disabled
                  startContent={<Building className="w-4 h-4 text-gray-400" />}
                  classNames={{
                    input: "text-gray-600",
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
                  <ClipboardList className="w-5 h-5" />
                  Status Update Details
                </h2>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Status
                  </label>
                  {currentStatusInfo ? (
                    <div
                      className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${currentStatusInfo.bgColor} ${currentStatusInfo.textColor}`}
                    >
                      <currentStatusInfo.icon className="w-4 h-4 mr-2" />
                      {currentStatusInfo.name}
                    </div>
                  ) : (
                    <span className="text-gray-500">No status set</span>
                  )}
                </div>

                <Select
                  name="newStatus"
                  label="New Status"
                  placeholder="Select new status"
                  isRequired
                  errorMessage="Please select a new status"
                  className="mb-6"
                  selectedKeys={selectedStatus ? [selectedStatus] : []}
                  onSelectionChange={(keys) => {
                    const selectedValue = Array.from(keys)[0] || "";
                    setSelectedStatus(selectedValue);
                  }}
                >
                  {employeeStatus
                    .filter((status) => status.value !== empData?.status)
                    .map((status) => (
                      <SelectItem
                        key={status.value}
                        value={status.value}
                        textValue={status.name}
                      >
                        <div className="flex items-center gap-2 text-gray-600">
                          <status.icon className="w-4 h-4" />
                          {status.name}
                        </div>
                      </SelectItem>
                    ))}
                </Select>

                <Textarea
                  name="details"
                  label="Additional Details"
                  placeholder="Provide detailed explanation for the status change..."
                  isRequired
                  errorMessage="Please provide details"
                  minRows={4}
                  className="mb-6"
                />
              </div>

              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
                  <UserCheck className="w-5 h-5" />
                  Status Change Summary
                </h2>

                <Card className="bg-gray-50">
                  <CardBody className="p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">
                      Change Preview
                    </h3>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">
                          From:
                        </span>
                        {currentStatusInfo ? (
                          <div
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${currentStatusInfo.bgColor} ${currentStatusInfo.textColor}`}
                          >
                            <currentStatusInfo.icon className="w-3 h-3 mr-1" />
                            {currentStatusInfo.name}
                          </div>
                        ) : (
                          <span className="text-gray-500">No status</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">
                          To:
                        </span>
                        {newStatusInfo ? (
                          <div
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${newStatusInfo.bgColor} ${newStatusInfo.textColor}`}
                          >
                            <newStatusInfo.icon className="w-3 h-3 mr-1" />
                            {newStatusInfo.name}
                          </div>
                        ) : (
                          <span className="text-gray-500">Not selected</span>
                        )}
                      </div>
                    </div>
                  </CardBody>
                </Card>

                <div className="mt-8">
                  <Button
                    type="submit"
                    color="primary"
                    size="lg"
                    className="w-full"
                    isLoading={isSubmitting}
                  >
                    {isSubmitting
                      ? "Updating Status..."
                      : "Update Employee Status"}
                  </Button>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </Form>
    </div>
  );
}
