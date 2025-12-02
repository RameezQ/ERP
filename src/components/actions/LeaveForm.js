"use client";
import { useState, useEffect } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { Checkbox, Chip, DatePicker } from "@heroui/react";
import "react-datepicker/dist/react-datepicker.css";
import {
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
import { User, Phone, FileText, ClipboardList } from "lucide-react";
import { FileUpload } from "../ui";
import { lastDayOptions } from "@/utils/Enums";
import { Users, ArrowRight } from "lucide-react";
import { toast, Toaster } from "sonner";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { config } from "@/utils/config";

// ✅ Validation schema
const LeaveSchema = Yup.object().shape({
  type: Yup.string().required("Leave type is required"),
  startDate: Yup.date().required("Start date is required"),
  endDate: Yup.date()
    .nullable()
    .required("End date is required")
    .typeError("Invalid end date")
    .min(Yup.ref("startDate"), "End date must be on or after start date"),
  lastDayType: Yup.string().oneOf(["full", "half", "non-working"]).required(),
  lastHalf: Yup.string().when("lastDayType", {
    is: "half",
    then: (schema) =>
      schema.required("Please select which half of the last day"),
    otherwise: (schema) => schema.notRequired(),
  }),

  reason: Yup.string().required("reason required"),
  // Require medical document if sick leave exceeds 2 days
  attachment: Yup.mixed()
    .nullable()
    .test(
      "doc-required-for-sick",
      "Medical document required for sick leave over 2 days",
      function (value) {
        const { type, startDate, endDate, lastDayType } = this.parent || {};
        if (type !== "sick" || !startDate || !endDate) return true;
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (isNaN(start) || isNaN(end)) return true;
        let days = (end - start) / (1000 * 60 * 60 * 24) + 1;
        if (lastDayType === "half") days -= 0.5;
        if (days > 2) {
          if (!value) return false;
          if (typeof value === "string") return value.trim().length > 0;
          if (typeof value === "object") return !!value.url;
          return false;
        }
        return true;
      }
    ),
});

export default function LeaveForm({ user, id }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveLoading, setLeaveLoading] = useState(true);
  const [leaveHierarchy, setLeaveHierarchy] = useState(null);
  const [reportsToUser, setReportsToUser] = useState(null);
  const [leaveBlanace, setLeavealance] = useState([]);

  const { currentCompany } = useCompanyContext();
  const toJsDate = (value) => {
    if (!value) return null;
    if (value instanceof Date) return isNaN(value) ? null : value;
    if (typeof value === "string") {
      const d = new Date(value);
      return isNaN(d) ? null : d;
    }
    // HeroUI DatePicker may return a CalendarDate-like object with year/month/day
    if (
      typeof value === "object" &&
      value !== null &&
      "year" in value &&
      "month" in value &&
      "day" in value
    ) {
      const d = new Date(value.year, value.month - 1, value.day);
      return isNaN(d) ? null : d;
    }
    // Some libraries expose toDate()
    if (typeof value === "object" && typeof value.toDate === "function") {
      try {
        const d = value.toDate();
        return d instanceof Date && !isNaN(d) ? d : null;
      } catch (_) {
        return null;
      }
    }
    return null;
  };

  const toIsoStringOrNull = (value) => {
    const d = toJsDate(value);
    return d ? d.toISOString() : null;
  };
  useEffect(() => {
    async function fetchLeaveTypes() {
      try {
        setLeaveLoading(true);
        // Fetch ALL leave types — no company filter
        const res = await fetch("/api/leave-types?pageSize=100");
        const data = await res.json();

        if (data.success) {
          setLeaveTypes(data.data || []);
        } else {
          console.error("Failed to load leave types:", data.message);
          toast.error("Failed to load leave types");
        }
      } catch (error) {
        console.error("Failed to load leave types:", error);
        toast.error("Failed to load leave types");
      } finally {
        setLeaveLoading(false);
      }
    }

    fetchLeaveTypes();
  }, []);
  useEffect(() => {
    const employeeId = empData?.id || empData?._id;
    if (!employeeId) return;

    // Prevent unnecessary fetches
    if (leaveBlanace.length > 0) return;

    async function fetchLeaveBalance() {
      try {
        setLeaveLoading(true);
        const currentYear = new Date().getFullYear();
        const res = await fetch(
          `/api/leave-balance?employeeId=${employeeId}&year=${currentYear}`
        );
        const data = await res.json();
        console.log(data, "Total Leave Balance");
        if (data.success) {
          setLeavealance(data.result[0].balances || []);
        } else {
          console.error("Failed to load leave balance:", data.message);
          toast.error("Failed to load leave balance");
        }
      } catch (error) {
        console.error("Failed to load leave balance:", error);
        toast.error("Failed to load leave balance");
      } finally {
        setLeaveLoading(false);
      }
    }

    fetchLeaveBalance();
  }, [empData?.id || empData?._id]);
  const LeavesLimit =
    leaveBlanace &&
    typeof leaveBlanace.used === "number" &&
    typeof leaveBlanace.total === "number" &&
    leaveBlanace.used > leaveBlanace.total;

  useEffect(() => {
    async function fetchHierarchy() {
      try {
        const res = await fetch(
          `/api/settings/request-hierarchy?requestType=leave`
        );
        const data = await res.json();
        const list = data?.hierarchies || data?.data || [];
        setLeaveHierarchy(list?.[0] || null);
      } catch (_) {}
    }
    fetchHierarchy();
  }, []);

  // Fetch employee data - always fetch from API to ensure reportsTo is populated
  useEffect(() => {
    async function fetchEmployeeData() {
      // Determine user ID - prefer id prop, then user._id, then user.id
      const userId = id || user?._id || user?.id;

      if (!userId) {
        console.warn("No user ID available to fetch employee data");
        return;
      }

      // Prevent unnecessary fetches if we already have the data
      if (empData && (empData._id === userId || empData.id === userId)) {
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) {
          throw new Error("Failed to fetch employee data");
        }
        const data = await res.json();
        setEmpData(data);
      } catch (err) {
        console.error("Failed to fetch employee:", err);
        // Fallback to user prop if API fails
        if (user) {
          setEmpData(user);
        }
        addToast({ title: "Failed to load employee", color: "danger" });
      } finally {
        setLoading(false);
      }
    }

    fetchEmployeeData();
  }, [user?._id || user?.id, id]); // Use stable ID values instead of entire user object

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-5xl">
      <Formik
        enableReinitialize
        initialValues={{
          employee: empData?.id || "",
          // department: empData?.department?._id || "",
          contact: empData?.phone || "",
          type: "",
          startDate: null,
          endDate: null,
          lastDayType: "full",
          lastHalf: "",
          reason: "",
          attachment: null,
          reminderSettings: config.notificationLists.reduce((acc, item) => {
            acc[item.value] = item.defultactive;
            return acc;
          }, {}),
        }}
        validationSchema={LeaveSchema}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          setLoading(true);
          try {
            const body = {
              category: "leave",
              employee: values.employee,
              // department: values.department,
              type: values.type,
              startDate: toIsoStringOrNull(values.startDate),
              endDate: toIsoStringOrNull(values.endDate),
              lastDayType: values.lastDayType,
              lastHalf:
                values.lastDayType === "half" && values.lastHalf
                  ? values.lastHalf
                  : undefined,
              reason: values.reason,
              // Persist only URL/string for attachment to match schema
              attachment: values.attachment?.url || values.attachment || "",
              status: "PENDING",
              isReviewed: false,
              // Pass selected notification channels to backend to notify approvers
              reminderSettings: values.reminderSettings,
            };

            const res = await fetch("/api/request", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            });

            const data = await res.json();
            if (!data.success)
              throw new Error(data.message || "Leave request failed");

            resetForm();
            toast.success("Leave request submitted successfully");
          } catch (err) {
            console.error("Submit failed:", err);
            toast.error("Something went Wrong");
          } finally {
            setLoading(false);
            setSubmitting(false);
          }
        }}
      >
        {({
          values,
          handleChange,
          setFieldValue,
          errors,
          touched,
          isSubmitting,
        }) => {
          // Calculate leave days dynamically
          const leaveDays = (() => {
            const s = toJsDate(values.startDate);
            const e = toJsDate(values.endDate);
            if (!s || !e) return 0;
            let diff = (e - s) / (1000 * 60 * 60 * 24) + 1;
            if (values.lastDayType === "half") diff = diff - 0.5;
            return Math.max(diff, 0);
          })();

          return (
            <Form className="space-y-6">
              <Card className="shadow-lg rounded-xl">
                <CardBody className="space-y-6 p-6">
                  {/* Employee Details */}
                  <section>
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                      <User className="w-5 h-5 " /> Employee Details
                    </h2>
                    <div className="grid grid-cols-1 gap-4 mt-4">
                      <Input
                        label="Employee Name"
                        value={empData?.firstName || ""}
                        disabled
                        startContent={
                          <User className="w-4 h-4 text-gray-400" />
                        }
                      />
                    </div>
                  </section>

                  {/* Leave Details */}
                  <section>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                          <ClipboardList className="w-5 h-5 text-gray-600" />
                          Leave Details
                        </h2>
                        <div className="gap-3 pt-4">
                          <Select
                            name="type"
                            label="Leave Type"
                            value={values.type}
                            isInvalid={
                              (errors.type && touched.type) ||
                              (() => {
                                const selected = leaveBlanace.find(
                                  (b) =>
                                    b.leaveType?._id?.toString() ===
                                    values.type?.toString()
                                );
                                return selected && selected.remaining <= 0;
                              })()
                            }
                            errorMessage={
                              touched.type && errors.type
                                ? errors.type
                                : (() => {
                                    const selected = leaveBlanace.find(
                                      (b) =>
                                        b.leaveType?._id?.toString() ===
                                        values.type?.toString()
                                    );
                                    return selected && selected.remaining <= 0
                                      ? "No remaining leave available for this type."
                                      : null;
                                  })()
                            }
                            isDisabled={leaveLoading}
                            onChange={(e) => {
                              setFieldValue("type", e.target.value);
                            }}
                          >
                            {leaveTypes.map((lt) => (
                              <SelectItem key={lt._id} value={lt._id}>
                                {lt.title}
                              </SelectItem>
                            ))}
                          </Select>

                          {values.type && (
                            <div className="mt-2">
                              {(() => {
                                const selectedBalance = leaveBlanace.find(
                                  (b) =>
                                    b.leaveType?._id?.toString() ===
                                    values.type?.toString()
                                );
                                const remaining =
                                  selectedBalance?.remaining ?? 0;
                                console.log(remaining, "Remaining Blance");
                                if (remaining <= 0) {
                                  return null;
                                }
                                return (
                                  <Chip
                                    color="primary"
                                    variant="flat"
                                    size="sm"
                                  >
                                    {remaining} leave remaining
                                  </Chip>
                                );
                              })()}
                            </div>
                          )}
                          <div className="mt-4">
                            <DatePicker
                              label="Start Date"
                              value={values.startDate}
                              onChange={(date) =>
                                setFieldValue("startDate", date)
                              }
                              className="w-full"
                              dateFormat="yyyy-MM-dd"
                            />
                            {touched.startDate && errors.startDate && (
                              <div className="text-red-500 text-sm mt-1">
                                {errors.startDate}
                              </div>
                            )}
                          </div>

                          <div className="mt-4">
                            <DatePicker
                              label="End Date"
                              value={values.endDate}
                              onChange={(date) =>
                                setFieldValue("endDate", date)
                              }
                              dateFormat="yyyy-MM-dd"
                            />
                            {touched.endDate && errors.endDate && (
                              <div className="text-red-500 text-sm mt-1">
                                {errors.endDate}
                              </div>
                            )}
                          </div>

                          <Textarea
                            name="reason"
                            label="Reason for Leave"
                            placeholder="Enter reason here..."
                            value={values.reason}
                            onChange={handleChange}
                            isInvalid={touched.reason && !!errors.reason}
                            errorMessage={touched.reason && errors.reason}
                            startContent={
                              <FileText className="w-4 h-4 text-gray-400" />
                            }
                            className="mt-4"
                          />
                          <div className="mt-4">
                            <FileUpload
                              accept=".pdf,image/*"
                              label="Upload Attachment"
                              maxFiles={1}
                              updateFiles={(files) =>
                                setFieldValue("attachment", files?.[0] || null)
                              }
                            />
                            {values.type === "sick" && leaveDays > 2 && (
                              <p className="text-xs text-red-500 mt-1">
                                Medical document required for sick leave over 2
                                days.
                              </p>
                            )}
                            {errors.attachment &&
                              (touched.attachment || isSubmitting) && (
                                <div className="text-red-500 text-sm mt-1">
                                  {errors.attachment}
                                </div>
                              )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                          <ClipboardList className="w-5 h-5 " /> Leave Summary
                        </h2>

                        <Select
                          name="lastDayType"
                          label="Last Day Type"
                          placeholder="Select"
                          value={values.lastDayType}
                          onChange={(e) =>
                            setFieldValue("lastDayType", e.target.value)
                          }
                          className="mt-4"
                        >
                          {lastDayOptions.map((opt) => (
                            <SelectItem
                              className="text-gray-600"
                              key={opt.value}
                              value={opt.value}
                            >
                              {opt.label}
                            </SelectItem>
                          ))}
                        </Select>

                        {values.lastDayType === "half" && (
                          <Select
                            name="lastHalf"
                            label="Which half of the last day?"
                            placeholder="Select"
                            value={values.lastHalf}
                            onChange={(e) =>
                              setFieldValue("lastHalf", e.target.value)
                            }
                            isInvalid={touched.lastHalf && !!errors.lastHalf}
                            errorMessage={touched.lastHalf && errors.lastHalf}
                            className="mt-4"
                          >
                            <SelectItem key="first" value="first">
                              First Half
                            </SelectItem>
                            <SelectItem key="second" value="second">
                              Second Half
                            </SelectItem>
                          </Select>
                        )}

                        <div className="flex flex-col mt-6 border-t pt-4 justify-end">
                          <p className="mb-4">
                            <strong>{leaveDays}</strong> total leave days
                          </p>
                          <Button
                            type="submit"
                            color="primary"
                            className="w-full md:w-auto"
                            disabled={isSubmitting}
                          >
                            {isSubmitting ? (
                              <Spinner size="sm" />
                            ) : (
                              "Submit Leave Request"
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Approval Workflow Preview */}
                  <section>
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600 mt-6">
                      <Users className="w-5 h-5" /> Approval Workflow
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-2 p-3 bg-default-50 rounded-lg">
                      {reportsToUser ||
                      (leaveHierarchy?.approvers || []).length > 0 ? (
                        <>
                          {/* Show reportsTo as first approver */}
                          {reportsToUser && (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="text-xs bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center">
                                  1
                                </span>
                                <span className="text-xs text-default-600 font-medium">
                                  {reportsToUser.firstName ||
                                  reportsToUser.lastName
                                    ? `${reportsToUser.firstName || ""} ${
                                        reportsToUser.lastName || ""
                                      }`.trim()
                                    : reportsToUser.name ||
                                      reportsToUser.email ||
                                      "Supervisor"}
                                </span>
                              </div>
                              {(leaveHierarchy?.approvers || []).length > 0 && (
                                <ArrowRight className="w-3 h-3 text-default-400" />
                              )}
                            </>
                          )}
                          {/* Show other approvers from hierarchy */}
                          {leaveHierarchy?.approvers?.map((appr, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="text-xs bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center">
                                {reportsToUser ? idx + 2 : idx + 1}
                              </span>
                              <span className="text-xs text-default-600">
                                {appr.type === "departmentHead"
                                  ? "Department Head"
                                  : appr.type === "team"
                                  ? `${appr.label || "Team"} (${
                                      appr.scope === "hod" ? "HOD" : "All"
                                    })`
                                  : appr.label || "User"}
                              </span>
                              <span className="text-xs text-default-600">
                                {appr.needApproval === false ? "" : "Approver"}
                              </span>
                              {idx < leaveHierarchy.approvers.length - 1 && (
                                <ArrowRight className="w-3 h-3 text-default-400" />
                              )}
                            </div>
                          ))}
                        </>
                      ) : (
                        <span className="text-xs text-default-500 italic">
                          No approvers configured
                        </span>
                      )}
                    </div>
                  </section>
                </CardBody>
              </Card>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
