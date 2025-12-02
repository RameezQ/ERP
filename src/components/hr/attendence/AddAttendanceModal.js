"use client";
import { useState } from "react";
import moment from "moment";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Input,
  Select,
  SelectItem,
  Button,
} from "@heroui/react";
import {
  ClipboardList,
  Clock,
  Users,
  Save,
  XCircle,
  Calendar,
} from "lucide-react";
import { Form, Formik } from "formik";
import { PrimaryButton, SecButton } from "@/components/ui";
import { attendanceStatus } from "@/utils/Enums";
import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";

const AddAttendanceModal = ({ isOpen, onOpenChange, onSuccess }) => {
  // Handle add new attendance
  const handleAddAttendance = async (values, { setSubmitting, resetForm }) => {
    try {
      const attendanceDate = moment(values.date);
      const formattedDate = attendanceDate.format("YYYY-MM-DD");

      // First check if attendance record already exists for this employee and date
      const checkResponse = await apiClient.get(`/attendance`, {
        params: {
          empNo: values.empNo,
          date: formattedDate,
        },
      });

      // Check if any records exist for this employee and date
      const existingRecords =
        checkResponse.data?.attendance ||
        checkResponse.data?.data?.attendance ||
        checkResponse.data?.data ||
        [];
      const duplicateRecord = existingRecords.find(
        (record) =>
          record.empNo === values.empNo &&
          moment(record.date).format("YYYY-MM-DD") === formattedDate
      );

      if (duplicateRecord) {
        toast.error(
          `❌ Attendance record already exists for employee ${values.empNo} on ${formattedDate}`
        );
        setSubmitting(false);
        return;
      }

      // If no duplicate found, proceed with adding the new record
      const response = await apiClient.post("/attendance", {
        empNo: values.empNo,
        date: formattedDate,
        month: attendanceDate.month() + 1, // moment months are 0-indexed, so add 1
        year: attendanceDate.year(),
        checkIn: values.checkIn,
        checkOut: values.checkOut || null,
        status: values.status,
        dayOfWeek: attendanceDate.format("dddd"),
        employee: values.employee || null,
      });

      if (response.status === 201 || response.status === 200) {
        toast.success("✅ Attendance record added successfully!");
        resetForm();
        onOpenChange(false);
        if (onSuccess) onSuccess(); // Refresh parent data
      } else {
        toast.error("❌ Failed to add attendance record");
      }
    } catch (error) {
      console.error("Error adding attendance:", error);

      // Handle specific duplicate error from server
      if (
        error.response?.status === 409 ||
        error.response?.data?.error?.includes("already exists")
      ) {
        toast.error(
          "❌ Attendance record already exists for this employee and date"
        );
      } else {
        toast.error(
          error.response?.data?.error || "❌ Failed to add attendance record"
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="3xl"
      placement="center"
      backdrop="blur"
      scrollBehavior="outside"
      classNames={{
        base: "bg-transparent max-w-5xl mx-2 sm:mx-4", // ✅ smaller margin on mobile
        backdrop:
          "bg-gradient-to-br from-slate-900/50 via-blue-900/30 to-indigo-900/50 backdrop-blur-md",
      }}
    >
      <ModalContent className="max-h-fit min-h-[500px] sm:min-h-[650px] bg-gradient-to-br from-white/95 via-blue-50/80 to-indigo-100/70 backdrop-blur-xl border border-white/20 shadow-2xl rounded-2xl overflow-hidden">
        {(onClose) => (
          <Formik
            initialValues={{
              empNo: "",
              date: moment().format("YYYY-MM-DD"),
              checkIn: "09:00",
              checkOut: "",
              status: "Present",
            }}
            onSubmit={handleAddAttendance}
            validate={(values) => {
              const errors = {};
              if (!values.empNo) errors.empNo = "Employee is required";
              if (!values.date) errors.date = "Date is required";
              if (!values.checkIn) errors.checkIn = "Check-in time is required";
              if (!values.status) errors.status = "Status is required";
              return errors;
            }}
          >
            {({ values, setFieldValue, errors, touched, isSubmitting }) => (
              <Form className="flex flex-col h-full">
                {/* Header */}
                <ModalHeader className="border-b border-white/30 bg-gradient-to-r from-white/60 via-blue-50/70 to-indigo-100/60 backdrop-blur-lg px-4 sm:px-8 py-4 sm:py-6">
                  <div className="flex items-center gap-3 sm:gap-4 w-full">
                    <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg ring-2 ring-white/20">
                      <ClipboardList className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                        Add New Attendance
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        Record attendance when the system is unavailable
                      </p>
                    </div>
                  </div>
                </ModalHeader>

                {/* Body */}
                <ModalBody className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 bg-transparent">
                  <div className="space-y-6 sm:space-y-8 max-w-4xl mx-auto">
                    {/* Employee Selection */}
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-1 h-5 sm:h-6 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
                        <label className="text-sm sm:text-base font-bold text-gray-900">
                          Select Employee *
                        </label>
                      </div>
                      <div className="pl-2 sm:pl-4">
                        <SearchableEmployeeSelect
                          value={values.empNo}
                          onSelectionChange={(empNo, employee) => {
                            setFieldValue("empNo", empNo);
                            setFieldValue("employee", employee?._id);
                          }}
                          placeholder="Search and select employee..."
                          isInvalid={errors.empNo && touched.empNo}
                          errorMessage={
                            errors.empNo && touched.empNo ? errors.empNo : ""
                          }
                          className="w-full"
                        />
                      </div>
                    </div>

                    {/* Date and Status */}
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-1 h-5 sm:h-6 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
                        <label className="text-sm sm:text-base font-bold text-gray-900">
                          Date & Status Information
                        </label>
                      </div>
                      <div className="pl-2 sm:pl-4 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        {/* Date */}
                        <div className="space-y-2 sm:space-y-3">
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800">
                            Date *
                          </label>
                          <Input
                            type="date"
                            value={values.date}
                            onChange={(e) =>
                              setFieldValue("date", e.target.value)
                            }
                            radius="xl"
                            variant="bordered"
                            isInvalid={errors.date && touched.date}
                            errorMessage={
                              errors.date && touched.date ? errors.date : ""
                            }
                            startContent={
                              <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
                            }
                            classNames={{
                              input: "text-sm font-medium text-gray-800",
                              inputWrapper:
                                "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                            }}
                          />
                        </div>

                        {/* Status */}
                        <div className="space-y-2 sm:space-y-3">
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800">
                            Status *
                          </label>
                          <Select
                            placeholder="Select status"
                            selectedKeys={values.status ? [values.status] : []}
                            onSelectionChange={(keys) => {
                              const selectedKey = Array.from(keys)[0];
                              setFieldValue("status", selectedKey || "");
                            }}
                            radius="xl"
                            variant="bordered"
                            isInvalid={errors.status && touched.status}
                            errorMessage={
                              errors.status && touched.status
                                ? errors.status
                                : ""
                            }
                            startContent={
                              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
                            }
                            classNames={{
                              trigger:
                                "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                              value: "font-medium text-gray-800",
                            }}
                          >
                            {attendanceStatus.map((status) => (
                              <SelectItem
                                key={status.value}
                                value={status.value}
                              >
                                {status.name}
                              </SelectItem>
                            ))}
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Time Information */}
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-1 h-5 sm:h-6 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full"></div>
                        <label className="text-sm sm:text-base font-bold text-gray-900">
                          Time Information
                        </label>
                      </div>
                      <div className="pl-2 sm:pl-4 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        {/* Check In */}
                        <div className="space-y-2 sm:space-y-3">
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800">
                            Check In Time *
                          </label>
                          <Input
                            type="time"
                            value={values.checkIn}
                            onChange={(e) =>
                              setFieldValue("checkIn", e.target.value)
                            }
                            radius="xl"
                            variant="bordered"
                            isInvalid={errors.checkIn && touched.checkIn}
                            errorMessage={
                              errors.checkIn && touched.checkIn
                                ? errors.checkIn
                                : ""
                            }
                            startContent={
                              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
                            }
                            classNames={{
                              input: "text-sm font-medium text-gray-800",
                              inputWrapper:
                                "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-green-100/50",
                            }}
                          />
                        </div>

                        {/* Check Out */}
                        <div className="space-y-2 sm:space-y-3">
                          <label className="block text-xs sm:text-sm font-semibold text-gray-800">
                            Check Out Time
                          </label>
                          <Input
                            type="time"
                            value={values.checkOut}
                            onChange={(e) =>
                              setFieldValue("checkOut", e.target.value)
                            }
                            radius="xl"
                            variant="bordered"
                            startContent={
                              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                            }
                            classNames={{
                              input: "text-sm font-medium text-gray-800",
                              inputWrapper:
                                "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-orange-100/50",
                            }}
                          />
                          <div className="flex items-center gap-2 mt-2 sm:mt-3 p-2 sm:p-3 bg-blue-50/70 rounded-lg border border-blue-200/50">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-400 rounded-full animate-pulse"></div>
                            <p className="text-[10px] sm:text-xs text-blue-700 font-medium">
                              Optional - Leave empty if employee is still at
                              work
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ModalBody>

                {/* Footer */}
                <ModalFooter className="border-t border-white/30 bg-gradient-to-r from-white/70 via-blue-50/60 to-indigo-100/50 backdrop-blur-lg px-4 sm:px-8 py-4 sm:py-6">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full">
                    <SecButton
                      onPress={onClose}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-3 min-w-[100px] sm:min-w-[120px] bg-white/80 backdrop-blur-md hover:bg-white/95 border-white/50 shadow-lg hover:shadow-xl transition-all duration-300 text-gray-700 font-semibold"
                      isDisabled={isSubmitting}
                      radius="xl"
                      variant="bordered"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Cancel
                    </SecButton>
                    <PrimaryButton
                      type="submit"
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-3 min-w-[120px] sm:min-w-[140px] bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 backdrop-blur-md shadow-xl hover:shadow-2xl text-white font-semibold ring-2 ring-blue-200/50 hover:ring-blue-300/60 transition-all duration-300"
                      isLoading={isSubmitting}
                      isDisabled={isSubmitting}
                      radius="xl"
                    >
                      {isSubmitting ? (
                        "Adding..."
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Add Record
                        </>
                      )}
                    </PrimaryButton>
                  </div>
                </ModalFooter>
              </Form>
            )}
          </Formik>
        )}
      </ModalContent>
    </Modal>
  );
};

export default AddAttendanceModal;
