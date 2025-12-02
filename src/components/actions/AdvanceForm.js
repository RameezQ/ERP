"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Input,
  Textarea,
  Button,
  Card,
  CardBody,
  Spinner,
  Select,
  SelectItem,
  Checkbox,
} from "@heroui/react";
import {
  User,
  Building,
  CalendarDays,
  FileText,
  CircleDollarSign,
  AlertCircle,
  Users,
  ArrowRight,
} from "lucide-react";
import AdvancePreview from "./AdvancePreview";
import { toast } from "sonner";
import { Form, Formik } from "formik";
import * as Yup from "yup";
import { config } from "@/utils/config";

// Utility functions
const formatDate = (d) => new Date(d).toISOString().split("T")[0];
// Robustly get day-of-month from Date or YYYY-MM-DD string to avoid TZ issues
const dayOfMonth = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return Number(m[3]);
  }
  try {
    return new Date(value).getDate();
  } catch (_) {
    return null;
  }
};

// Validation schema
const AdvanceSchema = Yup.object().shape({
  requestedAmount: Yup.number()
    .typeError("Requested amount must be a number")
    .moreThan(0, "Requested amount must be greater than 0")
    .required("Requested amount is required"),
  reason: Yup.string().required("Reason is required"),
});

export default function AdvanceForm({ user, id }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState(null);
  const [eligibility, setEligibility] = useState({
    eligible: true,
    monthsSince: null,
  });
  const [advancePolicy, setAdvancePolicy] = useState({
    enabled: true,
    startDay: 15,
    endDay: 25,
    capType: "percent",
    capValue: 30,
    maxAmount: 0,
  });
  const [showPreview, setShowPreview] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [existingAdvance, setExistingAdvance] = useState(null);
  const [existingLoading, setExistingLoading] = useState(false);
  const [reportsToUser, setReportsToUser] = useState(null);
  const [advanceHierarchy, setAdvanceHierarchy] = useState(null);
  const [advancePolicySetting, setAdvancePolicySetting] = useState(null);
  const [confirmationChecks, setConfirmationChecks] = useState({});

  useEffect(() => {
    async function fetchHierarchy() {
      try {
        const res = await fetch(
          `/api/settings/request-hierarchy?requestType=advance`
        );
        const data = await res.json();
        const list = data?.hierarchies || data?.data || [];
        console.log(data, "request-hierarchy");
        setAdvanceHierarchy(list?.[0] || null);
      } catch (_) {}
    }
    fetchHierarchy();
  }, []);

  // Fetch general settings for advance policy
  useEffect(() => {
    async function fetchGeneralSettings() {
      try {
        const res = await fetch("/api/general-setting");
        const data = await res.json();
        if (data?.success && data.setting?.advancePolicy) {
          setAdvancePolicySetting(data.setting.advancePolicy);
          // Initialize confirmation checks
          const initialChecks = {};
          (data.setting.advancePolicy.confirmationStatements || []).forEach(
            (stmt, idx) => {
              initialChecks[idx] = false;
            }
          );
          setConfirmationChecks(initialChecks);
        }
      } catch (_) {}
    }
    fetchGeneralSettings();
  }, []);
  console.log(advanceHierarchy, "advanceHierarchy");
  // Fetch employee if id provided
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

  // Check advance eligibility

  // Check if there is already a pending advance request for this employee
  useEffect(() => {
    if (!empData?._id) return;
    (async () => {
      try {
        setExistingLoading(true);
        const params = new URLSearchParams({
          employee: empData._id,
          category: "advance",
          status: "PENDING",
          page: "1",
          limit: "1",
        });
        const res = await fetch(`/api/request?${params.toString()}`);
        const data = await res.json();
        if (
          data?.success &&
          Array.isArray(data.result) &&
          data.result.length > 0
        ) {
          setExistingAdvance(data.result[0]);
        } else {
          setExistingAdvance(null);
        }
      } catch (e) {
        // Silently ignore; treat as none found
        setExistingAdvance(null);
      } finally {
        setExistingLoading(false);
      }
    })();
  }, [empData?._id]);

  // Fetch advance policy
  useEffect(() => {
    if (!empData) return;
    const companyId =
      typeof empData.company === "object"
        ? empData.company?._id
        : empData.company;
    if (!companyId) return;

    (async () => {
      try {
        const res = await fetch(`/api/setup/hr/setting/${companyId}`);
        const data = await res.json();
        if (data?.success && data.settings?.advancePolicy) {
          const p = data.settings.advancePolicy;
          setAdvancePolicy({
            enabled: !!p.enabled,
            startDay: Number(p.startDay ?? 15),
            endDay: Number(p.endDay ?? 25),
            capType: p.capType ?? (p.maxAmount != null ? "fixed" : "percent"),
            capValue: Number(p.capValue ?? p.maxAmount ?? 0),
            maxAmount: Number(p.maxAmount ?? 0),
            minMonthsBetweenAdvances: Number(p.minMonthsBetweenAdvances ?? 2),
          });
        }
      } catch (_) {}
    })();
  }, [empData]);
  console.log("employeeeeeeeeeeeeee", empData);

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

  const grossSalary = Number(empData?.grossSalary || 0);

  const maxAllowed = useMemo(() => {
    if (!advancePolicy?.enabled) return 0;
    const type =
      advancePolicy.capType ?? (advancePolicy.maxAmount ? "fixed" : "percent");
    if (type === "percent") {
      const cap = Number(advancePolicy.capValue || 0);
      return Math.floor((grossSalary * cap) / 100);
    }
    if (type === "fixed") {
      return Number(advancePolicy.capValue || advancePolicy.maxAmount || 0);
    }
    return Number(advancePolicy.maxAmount || 0);
  }, [advancePolicy, grossSalary]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  const today = new Date();

  // If an existing pending advance request is present, show a read-only preview
  if (existingAdvance && empData) {
    const d = existingAdvance.details || {};
    const previewValues = {
      employee: empData?._id || "",
      department: empData?.department?._id || "",
      designation: empData?.designation?._id || "",
      requestDate: formatDate(
        d.dateOfRequest || d.requestDate || existingAdvance.createdAt
      ),
      reason: d.reason || "",
      requestType: d.requestType || d.requestedType || "amount",
      requestedPercent: d.requestedPercent ?? "",
      requestedAmount: d.requestedAmount ?? "",
    };

    return (
      <div className="mx-auto p-4 md:p-6 max-w-4xl">
        <AdvancePreview
          onClose={() => {}}
          values={previewValues}
          empData={empData}
          grossSalary={Number(empData?.grossSalary || 0)}
          advancePolicy={advancePolicy}
          maxAllowed={(() => {
            const type =
              advancePolicy.capType ??
              (advancePolicy.maxAmount ? "fixed" : "percent");
            if (type === "percent") {
              const cap = Number(advancePolicy.capValue || 0);
              return Math.floor(
                (Number(empData?.grossSalary || 0) * cap) / 100
              );
            }
            if (type === "fixed") {
              return Number(
                advancePolicy.capValue || advancePolicy.maxAmount || 0
              );
            }
            return Number(advancePolicy.maxAmount || 0);
          })()}
          submitting={false}
          hideActions={true}
          status={existingAdvance.status}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto p-4 md:p-6 max-w-4xl">
      <Formik
        enableReinitialize
        initialValues={{
          employee: empData?._id || "",
          department: empData?.department?._id || "",
          designation: empData?.designation?._id || "",
          requestDate: formatDate(today),
          reason: "",
          requestType: "amount",
          requestedPercent: "",
          requestedAmount: "",
        }}
        validationSchema={AdvanceSchema}
        validate={(values) => {
          const errs = {};
          const day = dayOfMonth(values.requestDate);
          if (
            advancePolicy.enabled &&
            (day < advancePolicy.startDay || day > advancePolicy.endDay)
          ) {
            errs.requestDate = `Request allowed only between ${advancePolicy.startDay} and ${advancePolicy.endDay}`;
          }
          const amt = Number(values.requestedAmount || 0);
          if (advancePolicy.enabled && maxAllowed > 0 && amt > maxAllowed) {
            errs.requestedAmount = `Cannot exceed max allowed amount (Rs. ${maxAllowed})`;
          }
          if (!eligibility.eligible) {
            errs.eligibility =
              "You are not eligible to request a new advance yet";
          }
          return errs;
        }}
        onSubmit={() => {}}
      >
        {({ values, handleChange, setFieldValue, touched, errors }) => (
          <Form className="space-y-6">
            {!showPreview ? (
              <>
                {advancePolicy.enabled &&
                (dayOfMonth(new Date()) < advancePolicy.startDay ||
                  dayOfMonth(new Date()) > advancePolicy.endDay) ? (
                  <div className="flex items-start gap-2 p-3 rounded-md bg-yellow-50 text-yellow-700 border border-yellow-200">
                    <AlertCircle className="w-4 h-4 mt-0.5" />
                    <span>
                      Advance/Advance requests are granted between days{" "}
                      {advancePolicy.startDay} and {advancePolicy.endDay} each
                      month.
                    </span>
                  </div>
                ) : null}

                <Card className="shadow-lg rounded-xl">
                  <CardBody className="space-y-6 p-6">
                    <h2 className="text-xl font-semibold flex items-center gap-2 text-gray-700">
                      <User className="w-5 h-5" /> Employee Information
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Employee Name"
                        value={`${empData?.firstName || ""} ${
                          empData?.name || ""
                        }`.trim()}
                        startContent={
                          <User className="w-4 h-4 text-gray-400" />
                        }
                      />
                      <Input
                        label="Date of Joining"
                        value={
                          empData?.joiningDate
                            ? formatDate(empData.joiningDate)
                            : ""
                        }
                        startContent={
                          <CalendarDays className="w-4 h-4 text-gray-400" />
                        }
                      />
                    </div>

                    <hr className="border-gray-200 my-2" />

                    <h2 className="text-xl font-semibold flex items-center gap-2 text-gray-700">
                      <FileText className="w-5 h-5" /> Advance Request Details
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div className="space-y-4">
                        <Textarea
                          name="reason"
                          label="Reason for Advance"
                          placeholder="Describe the reason for requesting advance..."
                          value={values.reason}
                          onChange={handleChange}
                          isInvalid={touched.reason && !!errors.reason}
                          errorMessage={touched.reason && errors.reason}
                          minRows={4}
                        />
                        {/* Payment Method Selection */}
                        <div className="space-y-3">
                          {/* Payment method is intentionally not selected by employee.
                              It will be filled later by HR/Accounts. */}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <Input
                          name="requestDate"
                          label="Date of Request"
                          type="date"
                          value={values.requestDate}
                          onChange={(e) =>
                            setFieldValue("requestDate", e.target.value)
                          }
                          isInvalid={
                            touched.requestDate && !!errors.requestDate
                          }
                          errorMessage={
                            touched.requestDate && errors.requestDate
                          }
                          startContent={
                            <CalendarDays className="w-4 h-4 text-gray-400" />
                          }
                        />

                        <Input
                          name="requestedAmount"
                          label={
                            advancePolicy.enabled && maxAllowed > 0
                              ? `Requested Amount (Max Rs. ${maxAllowed})`
                              : "Requested Amount"
                          }
                          type="number"
                          value={values.requestedAmount}
                          onChange={handleChange}
                          isInvalid={
                            touched.requestedAmount && !!errors.requestedAmount
                          }
                          errorMessage={
                            touched.requestedAmount && errors.requestedAmount
                          }
                          startContent={
                            <CircleDollarSign className="w-4 h-4 text-gray-400" />
                          }
                        />

                        <Input
                          label="Gross Salary"
                          value={`Rs. ${grossSalary || 0}`}
                          startContent={
                            <CircleDollarSign className="w-4 h-4 text-gray-400" />
                          }
                        />
                      </div>
                    </div>
                    {!eligibility.eligible && (
                      <div className="text-red-500 text-sm">
                        New advance not allowed for 2 months after last
                        approval.
                      </div>
                    )}
                    {/* Approval Workflow Preview */}
                    <div className="">
                      <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-600">
                        <Users className="w-5 h-5" /> Approval Workflow
                      </h2>
                      <div className="mt-3 flex flex-wrap items-center gap-2 p-3 bg-default-50 rounded-lg">
                        {reportsToUser ||
                        (advanceHierarchy?.approvers || []).length > 0 ? (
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
                                {(advanceHierarchy?.approvers || []).length >
                                  0 && (
                                  <ArrowRight className="w-3 h-3 text-default-400" />
                                )}
                              </>
                            )}
                            {/* Show other approvers from hierarchy */}
                            {advanceHierarchy?.approvers?.map((appr, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2"
                              >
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
                                {idx <
                                  advanceHierarchy.approvers.length - 1 && (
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

                    <div className="mt-4">
                      <h3 className="text-md font-semibold text-gray-700 mb-2">
                        Employee Acknowledgment (Signature from Profile)
                      </h3>
                      {empData?.signature ? (
                        <div className="flex items-center gap-4">
                          <img
                            src={empData.signature}
                            alt="Employee signature"
                            className="h-16 border rounded bg-white p-1"
                          />
                          <p className="text-xs text-green-600">
                            Signature found in profile and will be attached to
                            this request.
                          </p>
                        </div>
                      ) : (
                        <div className="text-sm text-red-500">
                          No signature found in your profile. Please upload your
                          signature in your profile (HR → Employee → Documents)
                          for better compliance, or HR can attach later.
                        </div>
                      )}
                    </div>

                    {/* Confirmation Statements */}
                    {advancePolicySetting?.confirmationStatements &&
                      advancePolicySetting.confirmationStatements.length >
                        0 && (
                        <div className="bg-amber-50 rounded-lg p-4 border border-amber-200 mt-4">
                          <h3 className="text-md font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-600" />
                            Confirmations Required
                          </h3>
                          <div className="space-y-2">
                            {advancePolicySetting.confirmationStatements
                              .sort((a, b) => (a.order || 0) - (b.order || 0))
                              .map((statement, idx) => (
                                <div
                                  key={idx}
                                  className="bg-white rounded p-2 border border-amber-100"
                                >
                                  <Checkbox
                                    isSelected={
                                      confirmationChecks[idx] || false
                                    }
                                    onValueChange={(checked) => {
                                      setConfirmationChecks((prev) => ({
                                        ...prev,
                                        [idx]: checked,
                                      }));
                                    }}
                                    size="sm"
                                    classNames={{
                                      label: "text-sm text-gray-700",
                                    }}
                                  >
                                    {statement.text}
                                    {statement.required && (
                                      <span className="text-red-500 ml-1">
                                        *
                                      </span>
                                    )}
                                  </Checkbox>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                    <Button
                      variant="flat"
                      onPress={() => {
                        // Validate confirmation statements
                        if (advancePolicySetting?.confirmationStatements) {
                          const requiredStatements =
                            advancePolicySetting.confirmationStatements.filter(
                              (s) => s.required
                            );
                          const uncheckedRequired = requiredStatements.some(
                            (stmt, idx) => {
                              const originalIdx =
                                advancePolicySetting.confirmationStatements.findIndex(
                                  (s) => s === stmt
                                );
                              return !confirmationChecks[originalIdx];
                            }
                          );
                          if (uncheckedRequired) {
                            toast.error(
                              "Please confirm all required statements"
                            );
                            return;
                          }
                        }
                        setShowPreview(true);
                      }}
                      isDisabled={
                        !values.reason ||
                        (values.requestType === "amount"
                          ? !values.requestedAmount
                          : !values.requestedPercent || !values.requestedAmount)
                      }
                    >
                      Next
                    </Button>
                  </CardBody>
                </Card>
              </>
            ) : (
              <AdvancePreview
                onClose={() => setShowPreview(false)}
                values={values}
                empData={empData}
                grossSalary={grossSalary}
                advancePolicy={advancePolicy}
                maxAllowed={maxAllowed}
                submitting={submitLoading}
                onSubmit={async () => {
                  try {
                    const day = dayOfMonth(values.requestDate);
                    if (
                      advancePolicy.enabled &&
                      (day < advancePolicy.startDay ||
                        day > advancePolicy.endDay)
                    ) {
                      toast.error(
                        `Advance requests are allowed only from ${advancePolicy.startDay} to ${advancePolicy.endDay}`
                      );
                      return;
                    }
                    if (!eligibility.eligible) {
                      toast.error(
                        "Not eligible: last approved advance is less than 2 months ago"
                      );
                      return;
                    }
                    const amt = Number(values.requestedAmount || 0);
                    if (
                      advancePolicy.enabled &&
                      maxAllowed > 0 &&
                      amt > maxAllowed
                    ) {
                      toast.error(
                        `Requested amount exceeds max allowed (Rs. ${maxAllowed})`
                      );
                      return;
                    }
                    const body = {
                      category: "advance",
                      employee: values.employee,
                      department: values.department,
                      designation: values.designation,
                      dateOfRequest: values.requestDate,
                      reason: values.reason,
                      requestedAmount: Number(values.requestedAmount),
                      requestedType: values.requestType,
                      requestedPercent:
                        values.requestType === "percent"
                          ? Number(values.requestedPercent || 0)
                          : 0,
                      status: "PENDING",
                      isReviewed: false,
                      reminderSettings: values.reminderSettings,
                    };
                    // Do not send paymentMethod — to be set by HR/Accounts later.
                    const res = await fetch("/api/request", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(body),
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success)
                      throw new Error(data.message || "Request failed");
                    toast.success("Advance request submitted");
                    setShowPreview(false);
                  } catch (err) {
                    toast.error(err.message || "Submission failed");
                  }
                }}
              />
            )}
          </Form>
        )}
      </Formik>
    </div>
  );
}
