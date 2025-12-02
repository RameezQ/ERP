"use client";
import React from "react";
import { Button, Card, CardBody } from "@heroui/react";
import {
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  XCircle,
} from "lucide-react"; // Importing icons for a modern touch
import LoanView from "./LoanView";
import dayjs from "dayjs";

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
  const date = dayjs(dateString);
  return date.isValid() ? date.format("YYYY-MM-DD") : dateString;
};

// Helper for currency formatting (assuming Pakistani Rupees from the original code 'Rs.')
const formatCurrency = (amount) => {
  const value = Number(amount) || 0;
  return `Rs. ${value.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export default function LoanPreview({
  onClose,
  values,
  empData,
  grossSalary = 0,
  loanPolicy = {},
  maxAllowed = 0,
  submitting = false,
  onSubmit,
  hideActions = false,
  status = "PENDING",
}) {
  const paymentCheck = (key) =>
    (values?.paymentMethod || "") === key ? "✅" : "⬜";
  const day = getDayFromDate(values?.requestDate);
  const outOfWindow =
    loanPolicy?.enabled &&
    loanPolicy.applicationStartDay &&
    loanPolicy.applicationEndDay &&
    day != null &&
    (day < loanPolicy.applicationStartDay ||
      day > loanPolicy.applicationEndDay);
  const requestedPercent = Number(values?.requestedPercent || 0);
  const computedAmount =
    values?.requestType === "percent"
      ? Math.floor((Number(grossSalary || 0) * requestedPercent) / 100)
      : Number(values?.requestedAmount || 0);
  const overCap =
    loanPolicy?.enabled && maxAllowed > 0 && computedAmount > maxAllowed;

  const canSubmit = !outOfWindow && !overCap;

  // Also warn if today's date is outside the allowed window
  const todayDay = getDayFromDate(new Date());
  const outsideToday =
    loanPolicy?.enabled &&
    loanPolicy.applicationStartDay &&
    loanPolicy.applicationEndDay &&
    todayDay != null &&
    (todayDay < loanPolicy.applicationStartDay ||
      todayDay > loanPolicy.applicationEndDay);

  return (
    <div className="space-y-6">
      {/* Main View */}
      <LoanView
        values={values}
        empData={empData}
        grossSalary={grossSalary}
        loanPolicy={loanPolicy}
        maxAllowed={maxAllowed}
        status={status}
      />

      {/* Action Buttons at Bottom */}
      {!hideActions && (
        <div className="space-y-4">
          {/* Validation Messages - positioned above buttons */}
          {outsideToday && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Policy Notice
                  </p>
                  <p className="text-sm text-amber-700 mt-1">
                    Loan requests are granted once in{" "}
                    {Math.ceil((loanPolicy.nextLoanWaitingDays || 30) / 30)}{" "}
                    month
                    {Math.ceil((loanPolicy.nextLoanWaitingDays || 30) / 30) > 1
                      ? "s"
                      : ""}
                    .
                  </p>
                </div>
              </div>
            </div>
          )}
          {(outOfWindow || overCap) && (
            <div
              className={`p-4 rounded-lg border ${
                canSubmit
                  ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200"
                  : "bg-gradient-to-r from-red-50 to-pink-50 border-red-200"
              }`}
            >
              <div className="flex items-start gap-3">
                {canSubmit ? (
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
                )}
                <div className="flex-1">
                  <p
                    className={`text-sm font-semibold ${
                      canSubmit ? "text-green-800" : "text-red-800"
                    }`}
                  >
                    {canSubmit
                      ? "Ready to Submit"
                      : "Request Cannot Be Submitted"}
                  </p>
                  <div className="space-y-2 mt-2">
                    {outOfWindow && (
                      <p
                        className={`text-sm flex items-center gap-2 ${
                          canSubmit ? "text-green-700" : "text-red-700"
                        }`}
                      >
                        <Clock className="w-4 h-4" />
                        Request Date is outside the allowed policy window (Day{" "}
                        {loanPolicy.applicationStartDay} -{" "}
                        {loanPolicy.applicationEndDay} of the month).
                      </p>
                    )}
                    {overCap && (
                      <p
                        className={`text-sm flex items-center gap-2 ${
                          canSubmit ? "text-green-700" : "text-red-700"
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Requested amount ({formatCurrency(computedAmount)})
                        exceeds the maximum allowed cap of{" "}
                        {formatCurrency(maxAllowed)}.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Card className="shadow-xl rounded-2xl border-0 bg-white overflow-hidden">
            <CardBody className="p-4">
              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <Button
                  variant="light"
                  onPress={onClose}
                  className="px-6 py-2 text-gray-700 border-gray-300 hover:bg-gray-50"
                >
                  Back to Edit
                </Button>
                <Button
                  color="primary"
                  onPress={onSubmit}
                  isLoading={submitting}
                  className="px-8 py-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  {submitting ? "Submitting..." : "Submit Loan Request"}
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
