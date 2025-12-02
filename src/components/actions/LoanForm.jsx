"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Input,
  Textarea,
  Button,
  Card,
  CardBody,
  Spinner,
  Checkbox,
} from "@heroui/react";
import {
  User,
  CalendarDays,
  FileText,
  CircleDollarSign,
  AlertCircle,
  Users,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { Form, Formik } from "formik";
import * as Yup from "yup";
import { config } from "@/utils/config";
import LoanPreview from "./LoanPreview";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import dayjs from "dayjs";

// Utility functions
const formatDate = (d) => {
  if (!d) return "";
  const date = dayjs(d);
  return date.isValid() ? date.format("YYYY-MM-DD") : "";
};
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
const LoanSchema = Yup.object().shape({
  requestedAmount: Yup.number()
    .typeError("Requested amount must be a number")
    .moreThan(0, "Requested amount must be greater than 0")
    .required("Requested amount is required"),
  reason: Yup.string().required("Reason is required"),
});

export default function LoanForm({ user, id, onBack }) {
  const [loading, setLoading] = useState(false);
  const [empData, setEmpData] = useState(null);
  const [eligibility, setEligibility] = useState({
    eligible: true,
    monthsSince: null,
  });
  const [showPreview, setShowPreview] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [existingLoan, setExistingLoan] = useState(null);
  const [existingLoading, setExistingLoading] = useState(false);
  const [advanceHierarchy, setAdvanceHierarchy] = useState(null);
  const [loanPolicy, setLoanPolicy] = useState(null);
  const [confirmationChecks, setConfirmationChecks] = useState({});
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchHierarchy() {
      try {
        const res = await fetch(
          `/api/settings/request-hierarchy?requestType=loan`
        );
        const data = await res.json();
        const list = data?.hierarchies || data?.data || [];
        if (isMounted) {
          setAdvanceHierarchy(list?.[0] || null);
        }
      } catch (_) {}
    }
    fetchHierarchy();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch general settings for loan policy
  useEffect(() => {
    let isMounted = true;
    async function fetchGeneralSettings() {
      try {
        const res = await fetch("/api/general-setting");
        const data = await res.json();
        if (isMounted && data?.success && data.setting?.loanPolicy) {
          setLoanPolicy(data.setting.loanPolicy);
          // Initialize confirmation checks
          const initialChecks = {};
          (data.setting.loanPolicy.confirmationStatements || []).forEach(
            (stmt, idx) => {
              initialChecks[idx] = true;
            }
          );
          setConfirmationChecks(initialChecks);
        }
      } catch (_) {}
    }
    fetchGeneralSettings();
    return () => {
      isMounted = false;
    };
  }, []);
  // Fetch employee if id provided
  useEffect(() => {
    let isMounted = true;
    const currentUserId = user?._id || user?.id;
    if (!currentUserId) return;

    // If user object exists but no id fields, still store it
    if (user && isMounted) {
      setEmpData(user);
      setLoading(false);
    }
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Check if there is already a pending loan request for the current user
  useEffect(() => {
    const currentUserId =
      (selectedEmployee || user)?._id || (selectedEmployee || user)?.id;
    if (!currentUserId) {
      setExistingLoan(null);
      return;
    }
    let isMounted = true;
    (async () => {
      try {
        if (isMounted) setExistingLoading(true);
        const params = new URLSearchParams({
          employee: currentUserId,
          category: "loan",
          status: "PENDING",
          page: "1",
          limit: "1",
        });
        const res = await fetch(`/api/request?${params.toString()}`);
        const data = await res.json();

        if (isMounted) {
          if (
            data?.success &&
            Array.isArray(data.result) &&
            data.result.length > 0
          ) {
            setExistingLoan(data.result[0]);
            setShowPreview(true);
          } else {
            setShowPreview(false);
            setExistingLoan(null);
          }
        }
      } catch (e) {
        // Silently ignore; treat as none found
        if (isMounted) setExistingLoan(null);
      } finally {
        if (isMounted) setExistingLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [(selectedEmployee || user)?._id, (selectedEmployee || user)?.id]);

  // Reset state when user changes to prevent stale data

  const grossSalary = Number((selectedEmployee || user)?.grossSalary || 0);

  const maxAllowed = useMemo(() => {
    if (!loanPolicy?.enabled) return 0;
    const maxPercentage = Number(loanPolicy.maxAmountPercentage || 100);
    return Math.floor((grossSalary * maxPercentage) / 100);
  }, [loanPolicy, grossSalary]);

  if (loading || !(selectedEmployee || user)) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  const today = new Date();

  // If the current user has a pending loan request, show a read-only preview
  if (existingLoan && (selectedEmployee || user)) {
    const d = existingLoan.details || {};
    const previewValues = {
      employee: (selectedEmployee || user)?._id || "",
      department: (selectedEmployee || user)?.department?._id || "",
      designation: (selectedEmployee || user)?.designation?._id || "",
      requestDate: formatDate(
        d.dateOfRequest || d.requestDate || existingLoan.createdAt
      ),
      returnStartDate: formatDate(d.returnStartDate),
      reason: d.reason || "",
      requestType: d.requestType || d.requestedType || "amount",
      requestedPercent: d.requestedPercent ?? "",
      requestedAmount: d.requestedAmount ?? "",
      confirmations: d.confirmations || [],
    };

    return (
      <div className="mx-auto p-4 md:p-6 max-w-4xl">
        <LoanPreview
          onClose={() => {}}
          values={previewValues}
          empData={selectedEmployee || user}
          grossSalary={Number((selectedEmployee || user)?.grossSalary || 0)}
          loanPolicy={loanPolicy}
          maxAllowed={maxAllowed}
          submitting={false}
          hideActions={true}
          status={existingLoan.status}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto p-4 max-w-4xl">
      <Formik
        enableReinitialize
        initialValues={{
          employee: (selectedEmployee || user)?._id || "",
          department: (selectedEmployee || user)?.department?._id || "",
          designation: (selectedEmployee || user)?.designation?._id || "",
          requestDate: formatDate(today),
          returnStartDate: "",
          reason: "",
          requestType: "amount",
          requestedPercent: "",
          requestedAmount: "",
        }}
        validationSchema={LoanSchema}
        validate={(values) => {
          const errs = {};
          const day = dayOfMonth(values.requestDate);
          if (
            loanPolicy?.enabled &&
            loanPolicy.applicationStartDay &&
            loanPolicy.applicationEndDay &&
            (day < loanPolicy.applicationStartDay ||
              day > loanPolicy.applicationEndDay)
          ) {
            errs.requestDate = `Request allowed only between ${loanPolicy.applicationStartDay} and ${loanPolicy.applicationEndDay}`;
          }
          const amt = Number(values.requestedAmount || 0);
          if (loanPolicy?.enabled && maxAllowed > 0 && amt > maxAllowed) {
            errs.requestedAmount = `Cannot exceed max allowed amount (Rs. ${maxAllowed})`;
          }
          if (!eligibility.eligible) {
            errs.eligibility = "You are not eligible to request a new loan yet";
          }
          return errs;
        }}
        onSubmit={() => {}}
      >
        {({ values, handleChange, setFieldValue, touched, errors }) => (
          <Form className="space-y-6">
            {!showPreview ? (
              <>
                {loanPolicy?.enabled &&
                loanPolicy.applicationStartDay &&
                loanPolicy.applicationEndDay &&
                (dayOfMonth(new Date()) < loanPolicy.applicationStartDay ||
                  dayOfMonth(new Date()) > loanPolicy.applicationEndDay) ? (
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-semibold text-amber-800">
                          Request Period Notice
                        </h3>
                        <p className="text-sm text-amber-700 mt-1">
                          Loan requests are granted between days{" "}
                          <span className="font-semibold">
                            {loanPolicy.applicationStartDay} and{" "}
                            {loanPolicy.applicationEndDay}
                          </span>{" "}
                          each month.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}

                <Card className="shadow-xl rounded-2xl border-0 bg-white overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      Loan Request Form
                    </h1>
                    <p className="text-blue-100 mt-2">
                      Submit your loan request for approval
                    </p>
                  </div>
                  <CardBody className="p-8 space-y-8">
                    <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
                      <h2 className="text-xl font-semibold flex items-center gap-3 text-gray-800 mb-6">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        Employee Information
                      </h2>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            Select Employee{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <SearchableEmployeeSelect
                            value={selectedEmployee}
                            onSelectionChange={(val, emp) => {
                              console.log(emp);
                              setSelectedEmployee(emp);
                              if (emp) {
                                setFieldValue("employee", emp._id || emp.id);
                                setFieldValue(
                                  "department",
                                  emp.department?._id || emp.department
                                );
                                setFieldValue(
                                  "designation",
                                  emp.designation?._id || emp.designation
                                );
                                setFieldValue(
                                  "signature",
                                  emp.signature || emp.signature
                                );
                              }
                            }}
                            placeholder="Search and select employee"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            Date of Joining
                          </label>
                          <Input
                            label=""
                            value={
                              (selectedEmployee || user)?.joiningDate
                                ? formatDate(
                                    (selectedEmployee || user).joiningDate
                                  )
                                : ""
                            }
                            isReadOnly
                            startContent={
                              <CalendarDays className="w-5 h-5 text-gray-400" />
                            }
                            className="bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-6 border border-gray-200">
                      <h2 className="text-xl font-semibold flex items-center gap-3 text-gray-800 mb-6">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                          <FileText className="w-5 h-5 text-green-600" />
                        </div>
                        Loan Request Details
                      </h2>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              Reason for Loan{" "}
                              <span className="text-red-500">*</span>
                            </label>
                            <Textarea
                              name="reason"
                              label=""
                              placeholder="Please describe the reason for requesting this loan..."
                              value={values.reason}
                              onChange={handleChange}
                              isInvalid={touched.reason && !!errors.reason}
                              errorMessage={touched.reason && errors.reason}
                              minRows={5}
                              className="bg-gray-50 border-gray-200 focus:bg-white"
                            />
                          </div>

                          <div className="space-y-3">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              Loan Return Start Date
                            </label>
                            <Input
                              name="returnStartDate"
                              label=""
                              type="date"
                              value={values.returnStartDate}
                              onChange={(e) =>
                                setFieldValue("returnStartDate", e.target.value)
                              }
                              isInvalid={
                                touched.returnStartDate &&
                                !!errors.returnStartDate
                              }
                              errorMessage={
                                touched.returnStartDate &&
                                errors.returnStartDate
                              }
                              startContent={
                                <CalendarDays className="w-5 h-5 text-gray-400" />
                              }
                              className="bg-gray-50 border-gray-200 focus:bg-white"
                            />
                            <p className="text-xs text-gray-500">
                              Date when loan repayment installments will begin
                            </p>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-3">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              Date of Request
                            </label>
                            <Input
                              name="requestDate"
                              label=""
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
                                <CalendarDays className="w-5 h-5 text-gray-400" />
                              }
                              className="bg-gray-50 border-gray-200 focus:bg-white"
                            />
                          </div>

                          <div className="space-y-3">
                            <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              Requested Amount{" "}
                              <span className="text-red-500">*</span>
                            </label>
                            <Input
                              name="requestedAmount"
                              label=""
                              type="number"
                              placeholder="Enter amount in PKR"
                              value={values.requestedAmount}
                              onChange={handleChange}
                              isInvalid={
                                touched.requestedAmount &&
                                !!errors.requestedAmount
                              }
                              errorMessage={
                                touched.requestedAmount &&
                                errors.requestedAmount
                              }
                              startContent={
                                <CircleDollarSign className="w-5 h-5 text-gray-400" />
                              }
                              className="bg-gray-50 border-gray-200 focus:bg-white"
                            />
                            {loanPolicy?.enabled && maxAllowed > 0 && (
                              <p className="text-xs text-gray-500">
                                Maximum allowed: Rs.{" "}
                                {maxAllowed.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    {!eligibility.eligible && (
                      <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-semibold text-red-800">
                              Eligibility Restriction
                            </p>
                            <p className="text-sm text-red-700 mt-1">
                              New loan not allowed for 2 months after last
                              approval.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Approval Workflow Preview */}
                    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-6 border border-purple-100">
                      <h2 className="text-xl font-semibold flex items-center gap-3 text-gray-800 mb-4">
                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                          <Users className="w-5 h-5 text-purple-600" />
                        </div>
                        Approval Workflow
                      </h2>
                      <div className="bg-white rounded-lg p-4 border border-purple-200">
                        {(advanceHierarchy?.approvers || []).length > 0 ? (
                          <div className="flex flex-wrap items-center gap-4">
                            {advanceHierarchy?.approvers?.map((appr, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-3"
                              >
                                <div className="flex items-center gap-2 bg-purple-100 px-3 py-2 rounded-full">
                                  <span className="text-xs font-bold bg-purple-600 text-white rounded-full w-5 h-5 flex items-center justify-center">
                                    {idx + 1}
                                  </span>
                                  <span className="text-sm font-medium text-purple-900">
                                    {appr.type === "departmentHead"
                                      ? "Department Head"
                                      : appr.type === "team"
                                      ? `${appr.label || "Team"} (${
                                          appr.scope === "hod" ? "HOD" : "All"
                                        })`
                                      : appr.label || "User"}
                                  </span>
                                </div>
                                {idx <
                                  advanceHierarchy.approvers.length - 1 && (
                                  <ArrowRight className="w-4 h-4 text-purple-400" />
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <span className="text-sm text-gray-500 italic">
                              No approvers configured
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {loanPolicy?.confirmationStatements &&
                      loanPolicy.confirmationStatements.length > 0 && (
                        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-6 border border-amber-100">
                          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <div className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center">
                              <AlertCircle className="w-4 h-4 text-amber-600" />
                            </div>
                            Confirmations Required
                          </h3>
                          <div className="space-y-3">
                            {loanPolicy.confirmationStatements
                              .sort((a, b) => (a.order || 0) - (b.order || 0))
                              .map((statement, idx) => (
                                <div
                                  key={idx}
                                  className="bg-white rounded-lg p-3 border border-amber-200"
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
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-100">
                      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-green-600">
                            ✓
                          </span>
                        </div>
                        Employee Acknowledgment
                      </h3>
                      {(selectedEmployee || user)?.signature ? (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="flex items-center gap-4">
                            <img
                              src={(selectedEmployee || user)?.signature}
                              alt="Employee signature"
                              className="h-16 border border-green-300 rounded bg-white p-2 shadow-sm"
                            />
                            <div className="flex-1">
                              <p className="text-sm text-green-700 font-medium">
                                ✓ Signature found in profile
                              </p>
                              <p className="text-xs text-gray-600 mt-1">
                                Your signature will be attached to this request
                                for compliance.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                            <div>
                              <p className="text-sm text-yellow-800 font-medium">
                                Signature Required
                              </p>
                              <p className="text-xs text-yellow-700 mt-1">
                                Please upload your signature in your profile (HR
                                → Employee → Documents) for better compliance,
                                or HR can attach it later.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="solid"
                      color="primary"
                      onPress={() => {
                        // Validate required fields before showing preview
                        if (!(selectedEmployee || user)?._id) {
                          toast.error("Please select an employee");
                          return;
                        }
                        if (!values.reason?.trim()) {
                          toast.error("Please provide a reason for the loan");
                          return;
                        }
                        if (
                          !values.requestedAmount ||
                          Number(values.requestedAmount) <= 0
                        ) {
                          toast.error("Please enter a valid requested amount");
                          return;
                        }
                        // Validate confirmation statements
                        if (loanPolicy?.confirmationStatements) {
                          const requiredStatements =
                            loanPolicy.confirmationStatements.filter(
                              (s) => s.required
                            );
                          const uncheckedRequired = requiredStatements.some(
                            (stmt, idx) => {
                              const originalIdx =
                                loanPolicy.confirmationStatements.findIndex(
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
                      className="w-full md:w-auto px-8 py-3 text-lg font-semibold bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      Next: Review Request
                    </Button>
                  </CardBody>
                </Card>
              </>
            ) : (
              <>
                <LoanPreview
                  onClose={() => setShowPreview(false)}
                  values={values}
                  empData={selectedEmployee || user}
                  grossSalary={grossSalary}
                  loanPolicy={loanPolicy}
                  maxAllowed={maxAllowed}
                  submitting={submitLoading}
                  onSubmit={async () => {
                    setSubmitLoading(true);
                    try {
                      const day = dayOfMonth(values.requestDate);
                      if (
                        loanPolicy?.enabled &&
                        loanPolicy.applicationStartDay &&
                        loanPolicy.applicationEndDay &&
                        (day < loanPolicy.applicationStartDay ||
                          day > loanPolicy.applicationEndDay)
                      ) {
                        toast.error(
                          `Loan requests are allowed only from ${loanPolicy.applicationStartDay} to ${loanPolicy.applicationEndDay}`
                        );
                        setSubmitLoading(false);
                        return;
                      }
                      if (!eligibility.eligible) {
                        toast.error(
                          "Not eligible: last approved loan is less than 2 months ago"
                        );
                        setSubmitLoading(false);
                        return;
                      }
                      const amt = Number(values.requestedAmount || 0);
                      if (
                        loanPolicy?.enabled &&
                        maxAllowed > 0 &&
                        amt > maxAllowed
                      ) {
                        toast.error(
                          `Requested amount exceeds max allowed (Rs. ${maxAllowed})`
                        );
                        setSubmitLoading(false);
                        return;
                      }
                      const body = {
                        category: "loan",
                        employee: values.employee,
                        department: values.department,
                        designation: values.designation,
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
                        details: {
                          dateOfRequest: values.requestDate,
                          returnStartDate: values.returnStartDate,
                          signature: (selectedEmployee || user)?.signature,
                          confirmations:
                            loanPolicy?.confirmationStatements?.map(
                              (stmt, idx) => ({
                                text: stmt.text,
                                required: stmt.required,
                                checked: confirmationChecks[idx] || false,
                                order: stmt.order || 0,
                              })
                            ) || [],
                        },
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
                      toast.success("Loan request submitted");
                      setShowPreview(false);
                    } catch (err) {
                      toast.error(err.message || "Submission failed");
                    } finally {
                      setSubmitLoading(false);
                    }
                  }}
                />
              </>
            )}
          </Form>
        )}
      </Formik>
    </div>
  );
}
