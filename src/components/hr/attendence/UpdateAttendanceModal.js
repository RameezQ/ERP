"use client";
import { useState, useEffect } from "react";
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
  Edit3,
  Clock,
  Users,
  Save,
  XCircle,
  Calendar,
  Loader2,
} from "lucide-react";
import { Form, Formik } from "formik";
import { PrimaryButton, SecButton } from "@/components/ui";
import { attendanceStatus } from "@/utils/Enums";
import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import EmployeeSearchSelect from "../../ui/EmployeeSearchSelect";

const UpdateAttendanceModal = ({
  isOpen,
  onOpenChange,
  onSuccess,
  attendanceRecord = null,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  // Handle update attendance
  const handleUpdateAttendance = async (values, { setSubmitting }) => {
    if (!attendanceRecord?._id) {
      toast.error("❌ No attendance record selected");
      return;
    }

    try {
      const response = await apiClient.put(
        `/attendance/${attendanceRecord._id}`,
        {
          empNo: values.empNo,
          date: moment(values.date).format("YYYY-MM-DD"),
          checkIn: values.checkIn,
          checkOut: values.checkOut || null,
          status: values.status,
          dayOfWeek: moment(values.date).format("dddd"),
        }
      );

      if (response.status === 200) {
        toast.success("✅ Attendance record updated successfully!");
        onOpenChange(false);
        if (onSuccess) onSuccess(); // Refresh parent data
      } else {
        toast.error("❌ Failed to update attendance record");
      }
    } catch (error) {
      console.error("Error updating attendance:", error);
      toast.error(
        error.response?.data?.error || "❌ Failed to update attendance record"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Format initial values from attendance record
  const getInitialValues = () => {
    if (!attendanceRecord) {
      return {
        empNo: "",
        date: moment().format("YYYY-MM-DD"),
        checkIn: "09:00",
        checkOut: "",
        status: "Present",
      };
    }

    return {
      empNo: attendanceRecord.empNo || "",
      date: moment(attendanceRecord.date).format("YYYY-MM-DD"),
      checkIn: attendanceRecord.checkIn || "09:00",
      checkOut: attendanceRecord.checkOut || "",
      status: attendanceRecord.status || "Present",
    };
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="2xl"
      placement="center"
      backdrop="blur"
      scrollBehavior="inside"
    >
      <ModalContent className="max-h-[90vh]">
        {(onClose) => (
          <Formik
            key={attendanceRecord?._id} // Reset form when record changes
            initialValues={getInitialValues()}
            onSubmit={handleUpdateAttendance}
            validate={(values) => {
              const errors = {};
              if (!values.empNo) errors.empNo = "Employee is required";
              if (!values.date) errors.date = "Date is required";
              if (!values.checkIn) errors.checkIn = "Check-in time is required";
              if (!values.status) errors.status = "Status is required";
              return errors;
            }}
            enableReinitialize={true}
          >
            {({ values, setFieldValue, errors, touched, isSubmitting }) => (
              <Form className="flex flex-col h-full">
                <ModalHeader className="border-b border-gray-100 bg-gradient-to-r from-amber-50 to-orange-50">
                  <div className="flex items-center gap-3 w-full">
                    <div className="p-2 bg-amber-500 rounded-lg">
                      <Edit3 className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-xl font-semibold text-gray-900">
                        Update Attendance Record
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Edit attendance information for selected record
                      </p>
                    </div>
                  </div>
                </ModalHeader>

                <ModalBody className="flex-1 overflow-y-auto">
                  <div className="space-y-6">
                    {/* Employee Selection */}
                    <EmployeeSearchSelect
                      value={values.empNo}
                      onSelectionChange={(empNo) =>
                        setFieldValue("empNo", empNo)
                      }
                      placeholder="Choose an employee..."
                      isInvalid={errors.empNo && touched.empNo}
                      errorMessage={
                        errors.empNo && touched.empNo ? errors.empNo : ""
                      }
                      label="Select Employee"
                      required={true}
                      radius="lg"
                      variant="bordered"
                    />

                    {/* Date and Status Row */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Date *
                        </label>
                        <Input
                          type="date"
                          value={values.date}
                          onChange={(e) =>
                            setFieldValue("date", e.target.value)
                          }
                          radius="lg"
                          variant="bordered"
                          isInvalid={errors.date && touched.date}
                          errorMessage={
                            errors.date && touched.date ? errors.date : ""
                          }
                          startContent={
                            <Calendar className="w-4 h-4 text-gray-400" />
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Status *
                        </label>
                        <Select
                          placeholder="Select status"
                          selectedKeys={values.status ? [values.status] : []}
                          onSelectionChange={(keys) => {
                            const selectedKey = Array.from(keys)[0];
                            setFieldValue("status", selectedKey || "");
                          }}
                          radius="lg"
                          variant="bordered"
                          isInvalid={errors.status && touched.status}
                          errorMessage={
                            errors.status && touched.status ? errors.status : ""
                          }
                          startContent={
                            <Users className="w-4 h-4 text-gray-400" />
                          }
                        >
                          {attendanceStatus.map((status) => (
                            <SelectItem key={status} value={status}>
                              {status}
                            </SelectItem>
                          ))}
                        </Select>
                      </div>
                    </div>

                    {/* Time Row */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Check In Time *
                        </label>
                        <Input
                          type="time"
                          value={values.checkIn}
                          onChange={(e) =>
                            setFieldValue("checkIn", e.target.value)
                          }
                          radius="lg"
                          variant="bordered"
                          isInvalid={errors.checkIn && touched.checkIn}
                          errorMessage={
                            errors.checkIn && touched.checkIn
                              ? errors.checkIn
                              : ""
                          }
                          startContent={
                            <Clock className="w-4 h-4 text-gray-400" />
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Check Out Time
                        </label>
                        <Input
                          type="time"
                          value={values.checkOut}
                          onChange={(e) =>
                            setFieldValue("checkOut", e.target.value)
                          }
                          radius="lg"
                          variant="bordered"
                          startContent={
                            <Clock className="w-4 h-4 text-gray-400" />
                          }
                        />
                        <p className="text-xs text-gray-500">
                          Optional - Leave empty if still at work
                        </p>
                      </div>
                    </div>

                    {/* Record Info */}
                    {attendanceRecord && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-medium text-gray-700 mb-2">
                          Record Information:
                        </h4>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>Record ID: {attendanceRecord._id}</p>
                          <p>
                            Original Date:{" "}
                            {moment(attendanceRecord.date).format("YYYY-MM-DD")}
                          </p>
                          <p>
                            Last Updated:{" "}
                            {moment(attendanceRecord.updatedAt).format(
                              "MMM DD, YYYY HH:mm"
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </ModalBody>

                <ModalFooter className="border-t border-gray-100 bg-gray-50">
                  <SecButton
                    onPress={onClose}
                    className="min-w-[100px]"
                    isDisabled={isSubmitting}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Cancel
                  </SecButton>
                  <PrimaryButton
                    type="submit"
                    className="min-w-[120px] bg-amber-500 hover:bg-amber-600"
                    isLoading={isSubmitting}
                    isDisabled={isSubmitting || !attendanceRecord}
                  >
                    {isSubmitting ? (
                      "Updating..."
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Update Record
                      </>
                    )}
                  </PrimaryButton>
                </ModalFooter>
              </Form>
            )}
          </Formik>
        )}
      </ModalContent>
    </Modal>
  );
};

export default UpdateAttendanceModal;
