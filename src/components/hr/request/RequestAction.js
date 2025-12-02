"use client";

import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Button,
  Card,
  CardBody,
  Tooltip,
  Textarea,
  SelectItem,
  Select,
} from "@heroui/react";
import React from "react";
import { useAuth } from "@/lib/useAuth.js";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Calendar,
  ClipboardList,
  Mail,
  List,
  CalendarCheck,
  Info,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Users, CheckCircle, XCircle, Clock } from "lucide-react";
import AdvanceView from "@/components/actions/AdvanceView";
import LoanView from "@/components/actions/LoanView";

const RequestAction = ({ isOpen, onOpenChange, request, setRequests }) => {
  const { user } = useAuth();

  // Advance policy state (used when category is "advance")
  const [advancePolicy, setAdvancePolicy] = useState();
  const [policyLoading, setPolicyLoading] = useState(false);

  useEffect(() => {
    // Fetch HR settings for the employee's company to compute advance policy
    const companyId =
      typeof request?.employee?.company === "object"
        ? request?.employee?.company?._id
        : request?.employee?.company;

    if (!companyId || request?.category !== "advance") return;

    setPolicyLoading(true);
    fetch(`/api/setup/hr/setting/${companyId}`)
      .then((res) => res.json())
      .then((data) => {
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
      })
      .catch(() => {})
      .finally(() => setPolicyLoading(false));
  }, [request?.employee?.company, request?.category]);

  const grossSalary = Number(request?.employee?.grossSalary || 0);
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

  const approvals = Array.isArray(request?.approvals) ? request.approvals : [];
  const totalSteps = approvals.length;

  // Find current user's approval step
  const myApprovalIndex = approvals.findIndex(
    (approval) => String(approval.userId) === String(user?.id)
  );
  const myApproval = myApprovalIndex >= 0 ? approvals[myApprovalIndex] : null;

  // Check if it's the user's turn - parallel approval logic (no sequence)
  const isMyTurn = useMemo(() => {
    if (!myApproval || myApproval.status !== "PENDING") return false;

    // Show approval action only if needApproval is true (default true if not set)
    return myApproval.needApproval !== false;
  }, [myApproval]);

  // Current approval level (how many approvals have been completed)
  const currentApprovalLevel = approvals.filter(
    (approval) => approval.status === "APPROVED"
  ).length;

  console.log("🔍 Approval Status:", {
    myApprovalIndex,
    isMyTurn,
    myApprovalStatus: myApproval?.status,
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      status: request?.status || "APPROVED",
      reason: "",
    },
    validationSchema: Yup.object({
      status: Yup.string().required("Status is required"),
    }),
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      if (!request) return;

      try {
        const body = {
          status: values.status,
          reviewedBy: user.id,
          reason: values.reason,
        };

        const res = await fetch(`/api/request/${request._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to update request");
        }

        // Show success message
        const actionText =
          values.status === "APPROVED" ? "approved" : "rejected";
        console.log(`✅ Request ${actionText} successfully`);

        // Update the parent component's request list
        setRequests((prev) =>
          prev.map((r) =>
            r._id === request._id ? { ...r, ...data.request } : r
          )
        );

        resetForm();
        onOpenChange(false);
      } catch (err) {
        console.error("❌ Failed to update request:", err);
        // You can add a toast notification here if available
      } finally {
        setSubmitting(false);
      }
    },
  });

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : "—");
  const formatDateTime = (d) => {
    if (!d) return "—";
    const date = new Date(d);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderWorkflow = () => {
    const approvals = request?.approvals || [];

    if (approvals.length === 0) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <div className="p-4">
            <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Users className="text-primary-500 size-5" />
              Approval Workflow
            </h4>
            <div className="mt-3 text-center py-4">
              <Clock className="mx-auto w-12 h-12 text-gray-400 mb-2" />
              <p className="text-sm text-gray-500">
                No approval workflow configured
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <div className="p-4">
          <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Users className="text-primary-500 size-5" />
            Approval Workflow
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full ml-2">
              Parallel
            </span>
          </h4>

          <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-xs text-amber-800">
              <Info className="w-4 h-4 inline mr-1" />
              This request requires approval from designated approvers. All
              eligible approvers can review and act simultaneously.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            {approvals.map((approval, idx) => {
              const isActive =
                approval.status === "PENDING" &&
                approval.needApproval !== false;
              const isPending = approval.status === "PENDING";
              const isApproved = approval.status === "APPROVED";
              const isRejected = approval.status === "REJECTED";

              const Icon = isApproved
                ? CheckCircle
                : isRejected
                ? XCircle
                : isPending && approval.needApproval === false
                ? Users // Different icon for informational pending
                : Clock;

              const bgColor = isActive
                ? "bg-blue-50 border-blue-200"
                : isApproved
                ? "bg-green-50 border-green-200"
                : isRejected
                ? "bg-red-50 border-red-200"
                : isPending && approval.needApproval === false
                ? "bg-gray-50 border-gray-200" // Gray for informational pending
                : "bg-gray-50 border-gray-200";

              const statusColor = isApproved
                ? "text-green-600"
                : isRejected
                ? "text-red-600"
                : isActive
                ? "text-blue-600"
                : "text-gray-500";

              // Get approver name
              const approverName = approval.userDetails?.firstName
                ? `${approval.userDetails.firstName} ${
                    approval.userDetails.lastName || ""
                  }`.trim()
                : approval.userDetails?.name || "Unknown Approver";

              const isMyApproval = String(approval.userId) === String(user?.id);

              return (
                <div
                  key={approval.userId || idx}
                  className={`p-4 rounded-lg border-2 transition-all duration-200 ${bgColor} ${
                    isActive ? "shadow-md" : "shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-white text-sm font-bold ${
                          isApproved
                            ? "bg-green-500"
                            : isRejected
                            ? "bg-red-500"
                            : isActive
                            ? "bg-blue-500"
                            : "bg-gray-400"
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {approverName}
                          {isMyApproval && (
                            <span className="ml-1 text-xs text-blue-600 font-semibold">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          {approval.userDetails?.designation?.title ||
                            "Approver"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {approval.needApproval !== false
                            ? "Approval Required"
                            : "No Approval Required"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Icon className={`size-5 ${statusColor}`} />
                      <span
                        className={`text-sm font-semibold ${statusColor} capitalize`}
                      >
                        {approval.status === "PENDING" &&
                        approval.needApproval === false
                          ? "No Action Required"
                          : approval.status?.toLowerCase() || "pending"}
                      </span>
                    </div>
                  </div>

                  {approval.actedAt && (
                    <div className="text-xs text-gray-500 ml-11 mb-2">
                      Acted on: {formatDateTime(approval.actedAt)}
                    </div>
                  )}

                  {approval.note && (
                    <div className="ml-11 mt-2 p-3 bg-white rounded-md border border-gray-100">
                      <p className="text-xs font-medium text-gray-600 mb-1">
                        Note:
                      </p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                        {approval.note}
                      </p>
                    </div>
                  )}

                  {isMyApproval &&
                    isPending &&
                    isActive &&
                    myApproval.needApproval !== false && (
                      <div className="ml-11 mt-2 text-xs text-green-600 font-medium bg-green-50 p-2 rounded border border-green-200">
                        → Your action is required
                      </div>
                    )}

                  {isMyApproval &&
                    isPending &&
                    myApproval.needApproval === false && (
                      <div className="ml-11 mt-2 text-xs text-gray-600 font-medium bg-gray-50 p-2 rounded border border-gray-200">
                        → No approval required from you
                      </div>
                    )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderDetails = () => {
    if (!request) return null;
    switch (request.category) {
      case "leave":
        return (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="p-4">
              <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Calendar className="text-primary-500 size-5" />
                Leave Details
              </h4>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Start Date
                    </p>
                    <p className="text-sm text-gray-600">
                      {formatDate(request.details?.startDate) ||
                        formatDate(request.startDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      End Date
                    </p>
                    <p className="text-sm text-gray-600">
                      {formatDate(request.details?.endDate) ||
                        formatDate(request.endDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <List className="w-5 h-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Leave Type
                    </p>
                    <p className="text-sm text-gray-600">
                      {request.details?.type || request.type || "—"}
                      {console.log(request, "Request Details All Type")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <List className="w-5 h-5 text-purple-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Last Day Type
                    </p>
                    <p className="text-sm text-gray-600 capitalize">
                      {request.details?.lastDayType || "Full Day"}
                      {request.details?.lastDayType === "half" &&
                        request.details?.lastHalf &&
                        ` (${request.details.lastHalf} half)`}
                    </p>
                  </div>
                </div>

                <div className="md:col-span-2 flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-orange-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700">Reason</p>
                    <p className="text-sm text-gray-600 mt-1">
                      {request.details?.reason || request.reason || "—"}
                    </p>
                  </div>
                </div>
              </div>

              {(request.details?.description || request.description) && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Additional Notes
                  </p>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {request.details?.description || request.description}
                  </p>
                </div>
              )}

              {request.details?.attachment && (
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Attachment
                  </p>
                  <p className="text-sm text-blue-600 underline cursor-pointer">
                    {request.details.attachment}
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case "resignation":
        return (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="space-y-4 p-4">
              <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <ClipboardList className="text-primary-500 size-5" />
                Resignation Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 size-5">
                    <Calendar />
                  </span>
                  <p className="text-gray-700 text-sm">
                    <strong>Join Date:</strong>{" "}
                    <span className="text-gray-600">
                      {formatDate(request.details?.joinDate)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 size-5">
                    <Calendar />
                  </span>
                  <p className="text-gray-700 text-sm">
                    <strong>Last Working Day:</strong>{" "}
                    <span className="text-gray-600">
                      {formatDate(request.details?.lastDay)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 size-5">
                    <CalendarCheck />
                  </span>
                  <p className="text-gray-700 text-sm">
                    <strong>Notice Period End:</strong>{" "}
                    <span className="text-gray-600">
                      {formatDate(request.details?.noticePeriodEnd)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 size-5">
                    <ClipboardList />
                  </span>
                  <p className="text-gray-700 text-sm">
                    <strong>Reason:</strong>{" "}
                    <span className="text-gray-600">
                      {request.details?.reason || "—"}
                    </span>
                  </p>
                </div>
              </div>
              {request.details.details && (
                <div className="flex gap-2">
                  <span className="text-gray-500 size-5">
                    <ClipboardList />
                  </span>
                  <p className="text-gray-700 text-sm">
                    <strong>Additional Details:</strong>{" "}
                    <span className="text-gray-600">
                      {request.details?.details}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case "advance": {
        const d = request.details || {};
        // Normalize values to the shape expected by AdvancePreview
        const previewValues = {
          employee: request?.employee?._id || "",
          department:
            (typeof request?.employee?.department === "object"
              ? request?.employee?.department?._id
              : request?.employee?.department) ||
            d.department ||
            "",
          designation:
            (typeof request?.employee?.designation === "object"
              ? request?.employee?.designation?._id
              : request?.employee?.designation) ||
            d.designation ||
            "",
          requestDate:
            d.dateOfRequest || d.requestDate || request?.submittedAt || "",
          reason: d.reason || "",
          requestType: d.requestType || d.requestedType || "amount",
          requestedPercent: d.requestedPercent ?? "",
          requestedAmount: d.requestedAmount ?? "",
          paymentMethod: d.paymentMethod || undefined,
        };

        return (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="space-y-4 p-4">
              <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <ClipboardList className="text-primary-500 size-5" />
                Advance Details
              </h4>
              <div>
                <AdvanceView
                  values={previewValues}
                  empData={request?.employee}
                  grossSalary={grossSalary}
                  advancePolicy={advancePolicy || {}}
                  maxAllowed={maxAllowed}
                  status={request?.status}
                />
              </div>
            </div>
          </div>
        );
      }
      case "loan": {
        const d = request.details || {};
        // Normalize values to the shape expected by AdvancePreview
        const previewValues = {
          employee: request?.employee?._id || "",
          department:
            (typeof request?.employee?.department === "object"
              ? request?.employee?.department?._id
              : request?.employee?.department) ||
            d.department ||
            "",
          designation:
            (typeof request?.employee?.designation === "object"
              ? request?.employee?.designation?._id
              : request?.employee?.designation) ||
            d.designation ||
            "",
          requestDate:
            d.dateOfRequest || d.requestDate || request?.submittedAt || "",
          reason: d.reason || "",
          requestType: d.requestType || d.requestedType || "amount",
          requestedPercent: d.requestedPercent ?? "",
          requestedAmount: d.requestedAmount ?? "",
          paymentMethod: d.paymentMethod || undefined,
        };

        return (
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="space-y-4 p-4">
              <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <ClipboardList className="text-primary-500 size-5" />
                Loan Details
              </h4>
              <div>
                <LoanView
                  values={previewValues}
                  empData={request?.employee}
                  grossSalary={grossSalary}
                  advancePolicy={advancePolicy || {}}
                  maxAllowed={maxAllowed}
                  status={request?.status}
                />
              </div>
            </div>
          </div>
        );
      }
      default:
        return (
          <div className="p-4 bg-gray-50 rounded-lg text-gray-500 text-sm">
            No details available for this category.
          </div>
        );
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      size="4xl"
      onOpenChange={onOpenChange}
      placement="right"
    >
      <DrawerContent>
        {(onClose) => (
          <form onSubmit={formik.handleSubmit} className="flex flex-col h-full">
            {/* Header */}
            <DrawerHeader className="flex flex-col gap-2 border-b bg-gray-50">
              <div className="flex items-center gap-2 text-primary-600">
                <Mail className="size-6" />
                <h3 className="text-2xl font-bold capitalize">
                  {request?.category} Request
                </h3>
              </div>
              <p className="text-sm text-gray-500">
                Current Status:{" "}
                <span
                  className={`text-xs font-medium px-3 py-1 rounded-full ${
                    request?.status === "PENDING"
                      ? "bg-yellow-100 text-yellow-700 border border-yellow-200"
                      : request.status === "APPROVED"
                      ? "bg-green-100 text-green-700 border border-green-200"
                      : "bg-red-100 text-red-700 border border-red-200"
                  }`}
                >
                  {request.status}
                  {console.log(request, "request data")}
                </span>
              </p>
            </DrawerHeader>

            {/* Body */}
            <DrawerBody className="space-y-6 overflow-y-auto">
              {renderDetails()}
              {renderWorkflow()}

              {/* Action Form */}
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
                <div className="p-4 space-y-4">
                  <h4 className="text-lg font-semibold text-gray-800">
                    Take Action
                  </h4>

                  {!isMyTurn && !request?.isReviewed && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-blue-800">
                            Awaiting Approvals
                          </p>
                          <p className="text-xs text-blue-600 mt-1">
                            This request requires approval from designated
                            approvers. You will be notified when your action is
                            required.
                          </p>
                          {currentApprovalLevel > 0 && (
                            <p className="text-xs text-blue-500 mt-1">
                              Current approvals: {currentApprovalLevel} of{" "}
                              {request?.approvals?.length}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {request?.isReviewed && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <CheckCircle className="w-4 h-4 inline mr-2" />
                        This request has been completed and no further action is
                        needed.
                      </p>
                    </div>
                  )}

                  {isMyTurn && !request?.isReviewed && (
                    <>
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-start gap-2">
                          <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              Your Approval Required
                            </p>
                            <p className="text-xs text-green-600 mt-1">
                              Please review the request details and take
                              appropriate action.
                            </p>
                            {currentApprovalLevel > 0 && (
                              <p className="text-xs text-green-500 mt-1">
                                Current approvals: {currentApprovalLevel} of{" "}
                                {request?.approvals?.length}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <Button
                          color="success"
                          variant={
                            formik.values.status === "APPROVED"
                              ? "solid"
                              : "bordered"
                          }
                          onPress={() => {
                            formik.setFieldValue("status", "APPROVED");
                            formik.setFieldTouched("status", true);
                            formik.setFieldValue("reason", ""); // Clear reason on approve
                          }}
                          className="flex-1"
                          startContent={<CheckCircle className="w-4 h-4" />}
                        >
                          Approve
                        </Button>

                        <Button
                          color="danger"
                          variant={
                            formik.values.status === "REJECTED"
                              ? "solid"
                              : "bordered"
                          }
                          onPress={() => {
                            formik.setFieldValue("status", "REJECTED");
                            formik.setFieldTouched("status", true);
                          }}
                          className="flex-1"
                          startContent={<XCircle className="w-4 h-4" />}
                        >
                          Reject
                        </Button>
                      </div>
                    </>
                  )}

                  {formik.touched.status && formik.errors.status && (
                    <p className="text-red-500 text-sm mt-1">
                      {formik.errors.status}
                    </p>
                  )}

                  {formik.values.status === "REJECTED" && isMyTurn && (
                    <Textarea
                      label="Reason for Rejection"
                      placeholder="Please provide a reason for rejecting this request"
                      value={formik.values.reason}
                      onChange={(e) =>
                        formik.setFieldValue("reason", e.target.value)
                      }
                      onBlur={formik.handleBlur}
                      isInvalid={
                        formik.touched.reason && !!formik.errors.reason
                      }
                      errorMessage={
                        formik.touched.reason && formik.errors.reason
                      }
                      minRows={3}
                      isRequired
                      description="This reason will be shared with the requester"
                    />
                  )}
                </div>
              </div>
            </DrawerBody>

            {/* Footer */}
            <DrawerFooter className="border-t bg-gray-50 flex justify-end gap-3">
              <Button variant="flat" onPress={onClose}>
                Close
              </Button>

              {isMyTurn && !request?.isReviewed && (
                <Button
                  color="primary"
                  type="submit"
                  isLoading={formik.isSubmitting}
                  isDisabled={
                    !formik.values.status ||
                    (formik.values.status === "REJECTED" &&
                      !formik.values.reason)
                  }
                  startContent={
                    formik.isSubmitting ? null : formik.values.status ===
                      "APPROVED" ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )
                  }
                >
                  {formik.isSubmitting
                    ? "Processing..."
                    : formik.values.status === "APPROVED"
                    ? "Submit Approval"
                    : "Submit Rejection"}
                </Button>
              )}
            </DrawerFooter>
          </form>
        )}
      </DrawerContent>
    </Drawer>
  );
};

export default RequestAction;
