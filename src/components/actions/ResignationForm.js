"use client";

import { useState, useEffect } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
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
  Checkbox,
} from "@heroui/react";
import { User, FileText, CalendarDays, Users, ArrowRight } from "lucide-react";
import { resignationReason } from "@/utils/Enums";
import { toast } from "sonner";
import { config } from "@/utils/config";

const ResignationSchema = Yup.object().shape({
  lastDay: Yup.date().required("Proposed last day is required"),
  type: Yup.string().required("Resignation type is required"),
  reason: Yup.string().required("Reason is required"),
});

const formatDate = (iso) =>
  iso ? new Date(iso).toISOString().split("T")[0] : "";

export default function ResignationForm({ user, onSubmitted }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState(null);
  const [resignationHierarchy, setResignationHierarchy] = useState(null);
  const [reportsToUser, setReportsToUser] = useState(null);

  useEffect(() => {
    async function fetchEmployee() {
      const userId = user?._id || user?.id;
      if (!userId && user) {
        // If user object exists but no id fields, still store it
        setEmpData(user);
        return;
      }
      if (!userId) return;

      setLoading(true);
      try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) throw new Error("Failed to load employee data");
        const data = await res.json();
        setEmpData(data);
      } catch (_err) {
        // Fallback to provided user if API fails
        if (user) setEmpData(user);
        addToast({ title: "Failed to load employee data", color: "danger" });
      } finally {
        setLoading(false);
      }
    }

    fetchEmployee();
  }, [user]);
  console.log("empData", empData);

  // Fetch approval hierarchy for Resignation to display steps
  useEffect(() => {
    async function fetchHierarchy() {
      try {
        const res = await fetch(
          `/api/settings/request-hierarchy?requestType=resignation`
        );
        const data = await res.json();
        const list = data?.hierarchies || data?.data || [];
        console.log(data, "request-hierarchy");
        setResignationHierarchy(list?.[0] || null);
      } catch (_) {}
    }
    fetchHierarchy();
  }, []);
  console.log(resignationHierarchy, "resignationHierarchy");

  // Fetch reportsTo user information (show as first approver like LeaveForm)
  useEffect(() => {
    async function fetchReportsTo() {
      if (!empData) {
        setReportsToUser(null);
        return;
      }

      if (
        !empData?.reportsTo ||
        !Array.isArray(empData.reportsTo) ||
        empData.reportsTo.length === 0
      ) {
        setReportsToUser(null);
        return;
      }

      try {
        const firstReportsTo = empData.reportsTo[0];
        if (
          firstReportsTo &&
          typeof firstReportsTo === "object" &&
          (firstReportsTo._id ||
            firstReportsTo.id ||
            firstReportsTo.firstName ||
            firstReportsTo.name)
        ) {
          setReportsToUser(firstReportsTo);
        } else {
          const reportsToId = firstReportsTo?.toString
            ? firstReportsTo.toString()
            : firstReportsTo;
          if (!reportsToId) {
            setReportsToUser(null);
            return;
          }
          const res = await fetch(`/api/users/${reportsToId}`);
          if (!res.ok) {
            throw new Error(`Failed to fetch reportsTo user: ${res.status}`);
          }
          const data = await res.json();
          if (data && (data._id || data.id)) {
            setReportsToUser(data);
          } else {
            setReportsToUser(null);
          }
        }
      } catch (err) {
        setReportsToUser(null);
      }
    }

    if (empData) {
      fetchReportsTo();
    }
  }, [empData]);

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl">
      <Formik
        enableReinitialize
        initialValues={{
          employee: empData?._id || empData?.id || "",
          department: empData?.department?._id || empData?.department?.id || "",
          contact: empData?.phone || "",
          joinDate: formatDate(empData?.joiningDate),
          lastDay: "",
          noticePeriodEnd: "",
          type: "",
          reason: "",
        }}
        validationSchema={ResignationSchema}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          try {
            setLoading(true);
            const body = {
              employee: values.employee,
              // department: values.department,
              joinDate: values.joinDate,
              lastDay: values.lastDay,
              noticePeriodEnd: values.noticePeriodEnd,
              type: values.type,
              reason: values.reason,
              category: "resignation",
              status: "PENDING",
              isReviewed: false,
            };

            console.log("Submitting resignation body:", body);
            const res = await fetch("/api/request", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            });

            // 👀 Log status + parsed JSON
            console.log("Response status:", res.status);
            const data = await res.json();
            if (!data.success)
              throw new Error(data.message || "Leave request failed");
            resetForm();
            toast.success("submted");
            if (typeof onSubmitted === "function") onSubmitted();
          } catch (err) {
            console.error("Submit failed:", err);
            toast.error("something went wrong");
          } finally {
            setLoading(false);
            setSubmitting(false);
          }
        }}
      >
        {({
          values,
          handleChange,
          touched,
          errors,
          setFieldValue,
          isSubmitting,
        }) => (
          <Form className="space-y-6">
            <Card className="shadow-lg rounded-xl">
              <CardBody className="space-y-6 p-6">
                <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                  <User className="w-5 h-5 " /> Employee Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-1">
                  <Input
                    label="Employee Name"
                    value={`${empData?.firstName || ""} ${empData?.lastName || ""}`}
                    disabled
                    startContent={<User className="w-4 h-4 text-gray-400" />}
                  />
                </div>
                <hr className="border-gray-200 my-4" />
                <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                  <FileText className="w-5 h-5 " /> Resignation Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <Select
                    name="type"
                    label="Type"
                    value={values.type}
                    onChange={(e) => setFieldValue("type", e.target.value)}
                    isInvalid={touched.type && !!errors.type}
                    errorMessage={touched.type && errors.type}
                    placeholder="Resignation type"
                  >
                    {resignationReason.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </Select>
                  <Input
                    name="joinDate"
                    label="Date of Joining"
                    type="date"
                    value={values.joinDate}
                    onChange={handleChange}
                    startContent={
                      <CalendarDays className="w-4 h-4 text-gray-400" />
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <Input
                    name="lastDay"
                    label="Proposed Last Day"
                    type="date"
                    value={values.lastDay}
                    onChange={handleChange}
                    isInvalid={touched.lastDay && !!errors.lastDay}
                    errorMessage={touched.lastDay && errors.lastDay}
                    startContent={
                      <CalendarDays className="w-4 h-4 text-gray-400" />
                    }
                  />
                  <Input
                    name="noticePeriodEnd"
                    label="Notice Period End"
                    type="date"
                    value={values.noticePeriodEnd}
                    onChange={handleChange}
                    startContent={
                      <CalendarDays className="w-4 h-4 text-gray-400" />
                    }
                  />
                </div>
                <Textarea
                  name="reason"
                  label="Reason"
                  placeholder="Enter resignation reason..."
                  value={values.reason}
                  onChange={handleChange}
                  isInvalid={touched.reason && !!errors.reason}
                  errorMessage={touched.reason && errors.reason}
                  className="mt-4"
                />

                {/* Notification Method  */}
                {/* <div className="space-y-4 mb-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">
                    📣 Send Notification Via
                  </h4>
                  <p className="text-sm text-gray-500 mb-3">
                    Choose which channels should be used when sending report
                    notifications.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {config.notificationLists.map((item) => {
                      const currentValue =
                        values.reminderSettings?.[item.value] ??
                        item.defultactive;
                      return (
                        <Checkbox
                          key={item.value}
                          isSelected={currentValue}
                          isDisabled={item.disable}
                          onValueChange={(isSelected) => {
                            setFieldValue("reminderSettings", {
                              ...values.reminderSettings,
                              [item.value]: isSelected,
                            });
                          }}
                          size="sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{item.icon}</span>
                            <span className="text-sm capitalize">
                              {item.label}
                            </span>
                          </div>
                        </Checkbox>
                      );
                    })}
                  </div>
                </div> */}

                {/* Approval Workflow Preview */}
                <div className="">
                  <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                    <Users className="w-5 h-5" /> Approval Workflow
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center gap-2 p-3 bg-default-50 rounded-lg">
                    {reportsToUser ||
                    (resignationHierarchy?.approvers || []).length > 0 ? (
                      <>
                        {/* Show reportsTo as first approver */}
                        {reportsToUser && (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="text-xs bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center">
                                1
                              </span>
                              <span className="text-xs text-default-600 font-medium">
                                {reportsToUser.firstName || reportsToUser.lastName
                                  ? `${reportsToUser.firstName || ""} ${reportsToUser.lastName || ""}`.trim()
                                  : reportsToUser.name || reportsToUser.email || "Supervisor"}
                              </span>
                            </div>
                            {(resignationHierarchy?.approvers || []).length > 0 && (
                              <ArrowRight className="w-3 h-3 text-default-400" />
                            )}
                          </>
                        )}
                        {/* Show other approvers from hierarchy */}
                        {resignationHierarchy?.approvers?.map((appr, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="text-xs bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center">
                              {reportsToUser ? idx + 2 : idx + 1}
                            </span>
                            <span className="text-xs text-default-600">
                              {appr.type === "departmentHead"
                                ? "Department Head"
                                : appr.type === "team"
                                ? `${appr.label || "Team"} (${appr.scope === "hod" ? "HOD" : "All"})`
                                : appr.label || "User"}
                            </span>
                            {idx < resignationHierarchy.approvers.length - 1 && (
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
                </div>
                <Button
                  type="submit"
                  color="primary"
                  className="mt-6"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <Spinner size="sm" /> : "Submit Resignation"}
                </Button>
              </CardBody>
            </Card>
          </Form>
        )}
      </Formik>
    </div>
  );
}
