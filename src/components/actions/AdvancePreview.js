"use client";
import React from "react";
import AdvanceView from "./AdvanceView";
import { Button } from "@heroui/react";
import { FileText, CheckCircle, Clock, AlertTriangle, XCircle } from "lucide-react"; // Importing icons for a modern touch

// Safely extract day-of-month from a date value or an ISO date string (YYYY-MM-DD)
function getDayFromDate(value) {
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
}

// Helper to format date strings
const formatDate = (dateString) => {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    // Format to YYYY-MM-DD
    return date.toISOString().split("T")[0];
  } catch {
    return dateString; // Return original if parsing fails
  }
};

// Helper for currency formatting (assuming Pakistani Rupees from the original code 'Rs.')
const formatCurrency = (amount) => {
  const value = Number(amount) || 0;
  return `Rs. ${value.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export default function AdvancePreview({
  onClose,
  values,
  empData,
  grossSalary = 0,
  advancePolicy = {},
  maxAllowed = 0,
  submitting = false,
  onSubmit,
  hideActions = false,
  status = "PENDING",
}) {
  const paymentCheck = (key) =>
    (values?.paymentMethod || "") === key ? "✅" : "⬜"; // Using better check/box emojis
  const day = getDayFromDate(values?.requestDate);
  const outOfWindow =
    advancePolicy?.enabled &&
    day != null &&
    (day < advancePolicy.startDay || day > advancePolicy.endDay);
  const requestedPercent = Number(values?.requestedPercent || 0);
  const computedAmount =
    values?.requestType === "percent"
      ? Math.floor((Number(grossSalary || 0) * requestedPercent) / 100)
      : Number(values?.requestedAmount || 0);
  const overCap =
    advancePolicy?.enabled && maxAllowed > 0 && computedAmount > maxAllowed;

  const canSubmit = !outOfWindow && !overCap;

  // Also warn if today's date is outside the allowed window
  const todayDay = getDayFromDate(new Date());
  const outsideToday =
    advancePolicy?.enabled &&
    todayDay != null &&
    (todayDay < advancePolicy.startDay || todayDay > advancePolicy.endDay);

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      {!hideActions ? (
        <div className="flex justify-end gap-3 mt-3 md:mt-0">
          <Button variant="light" onPress={onClose}>
            Close
          </Button>
          <Button
            color="primary"
            onPress={onSubmit}
            isLoading={submitting}
            isDisabled={!canSubmit || submitting}>
            Submit Advance Request
          </Button>
        </div>
      ) : (
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-6 h-6 text-indigo-600" />
          Previous Advance Salary Request
        </h2>
      )}

      {/* Validation Messages */}
      {outsideToday && (
        <div className="flex items-start gap-2 p-3 rounded-md bg-yellow-50 text-yellow-700 border border-yellow-200">
          <AlertTriangle className="w-4 h-4 mt-0.5" />
          <span>
            Advance requests are granted once in{" "}
            {advancePolicy.minMonthsBetweenAdvances}.
          </span>
        </div>
      )}
      {(outOfWindow || overCap) && (
        <div
          className={`p-4 rounded-lg ${
            canSubmit ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
          } flex items-center gap-3 font-medium`}>
          {canSubmit ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <XCircle className="w-5 h-5" />
          )}
          <div className="space-y-1">
            <span className="font-bold">
              {canSubmit ? "Ready to Submit" : "Request Cannot Be Submitted"}
            </span>
            {outOfWindow && (
              <p className="text-sm flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Request Date is outside the allowed policy window (Day{" "}
                {advancePolicy.startDay} - {advancePolicy.endDay} of the month).
              </p>
            )}
            {overCap && (
              <p className="text-sm flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                Requested amount ({formatCurrency(computedAmount)}) exceeds the
                maximum allowed cap of {formatCurrency(maxAllowed)}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main View */}
      <AdvanceView
        values={values}
        empData={empData}
        grossSalary={grossSalary}
        advancePolicy={advancePolicy}
        maxAllowed={maxAllowed}
        status={status}
      />
    </div>
  );
}
