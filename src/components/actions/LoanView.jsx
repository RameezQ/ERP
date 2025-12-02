import React from "react";
import { Card, CardBody } from "@heroui/react";
import { User, DollarSign, CheckCircle, FileText } from "lucide-react";
import dayjs from "dayjs";

// Helper to format date strings
const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = dayjs(dateString);
  return date.isValid() ? date.format("YYYY-MM-DD") : dateString;
};

// Helper for currency formatting (assuming PKR)
const formatCurrency = (amount) => {
  const value = Number(amount) || 0;
  return `Rs. ${value.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export default function LoanView({
  values,
  empData,
  grossSalary = 0,
  loanPolicy = {},
  maxAllowed = 0,
  status = "PENDING",
}) {
  const requestedPercent = Number(values?.requestedPercent || 0);
  const computedAmount =
    values?.requestType === "percent"
      ? Math.floor((Number(grossSalary || 0) * requestedPercent) / 100)
      : Number(values?.requestedAmount || 0);
  const paymentCheck = (key) =>
    (values?.paymentMethod || "") === key ? "�o." : "��o";

  console.log(empData, "employee data");
  // Render a section header
  const SectionHeader = ({ icon: Icon, title, color = "indigo" }) => (
    <h3
      className={`flex items-center space-x-2 text-lg font-semibold text-gray-800 border-b-2 pb-3 mb-4 border-${color}-200`}
    >
      <div
        className={`w-8 h-8 bg-${color}-100 rounded-lg flex items-center justify-center`}
      >
        <Icon className={`w-5 h-5 text-${color}-600`} />
      </div>
      <span>{title}</span>
    </h3>
  );
  // Render a data field
  const DataField = ({ label, value }) => (
    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {label}
      </span>
      <p className="text-sm font-medium text-gray-900 mt-1">{value}</p>
    </div>
  );

  return (
    <Card className="shadow-xl rounded-2xl border-0 bg-white overflow-hidden">
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-6 text-center">
        {/* <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <FileText className="w-8 h-8 text-white" />
        </div> */}
        <h1 className="text-3xl font-bold text-white mb-2">
          MAR Group of Companies
        </h1>
        <p className="text-xl font-semibold text-blue-100">Loan Request Form</p>
        <div className="mt-4 w-24 h-1 bg-white/30 rounded-full mx-auto"></div>
      </div>

      <CardBody className="p-6 space-y-6">
        {/* Employee Information */}
        <section className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
          <SectionHeader
            icon={User}
            title="Employee Information"
            color="blue"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <DataField
              label="Employee Name"
              value={`${empData?.firstName || ""} ${
                empData?.lastName || ""
              }`.trim()}
            />
            <DataField label="Employee ID" value={empData?.employeeId || "-"} />
            <DataField
              label="Date of Joining"
              value={formatDate(empData?.joiningDate)}
            />
            <DataField
              label="Department"
              value={empData?.department?.title || "-"}
            />
            <DataField
              label="Designation"
              value={empData?.designation?.title || "-"}
            />
            <DataField
              label="Gross Salary"
              value={formatCurrency(grossSalary)}
            />
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* Advance Request Details */}
        <section className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100">
          <SectionHeader
            icon={DollarSign}
            title="Loan Request Details"
            color="green"
          />
          <div className="mb-4">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-3">
              Reason for Loan
            </span>
            <div className="p-4 rounded-lg bg-white border border-green-200 shadow-sm min-h-20 text-sm font-medium text-gray-800">
              {values?.reason || "-"}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {values?.requestType === "percent" && (
              <DataField
                label="Requested Percent"
                value={`${requestedPercent || 0}%`}
              />
            )}
            <DataField
              label="Requested Amount"
              value={formatCurrency(computedAmount)}
            />
            <DataField
              label="Date of Request"
              value={formatDate(values?.requestDate)}
            />
            <DataField
              label="Loan Return Start Date"
              value={formatDate(values?.returnStartDate)}
            />
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* Acknowledgment */}
        <section className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
          <SectionHeader
            icon={CheckCircle}
            title="Employee Acknowledgment"
            color="purple"
          />
          <div className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
            {values?.confirmations && values.confirmations.length > 0 ? (
              <ol className="list-decimal ml-6 space-y-3 text-sm text-gray-700 font-medium">
                {values.confirmations
                  .sort((a, b) => (a.order || 0) - (b.order || 0))
                  .map((confirmation, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className={`text-xs ${
                          confirmation.checked
                            ? "text-green-600"
                            : "text-red-600"
                        } font-bold`}
                      >
                        {confirmation.checked ? "✓" : "✗"}
                      </span>
                      <span>{confirmation.text}</span>
                      {confirmation.required && (
                        <span className="text-red-500 text-xs">*</span>
                      )}
                    </li>
                  ))}
              </ol>
            ) : loanPolicy?.confirmationStatements &&
              loanPolicy.confirmationStatements.length > 0 ? (
              <ol className="list-decimal ml-6 space-y-3 text-sm text-gray-700 font-medium">
                {loanPolicy.confirmationStatements
                  .sort((a, b) => (a.order || 0) - (b.order || 0))
                  .map((statement, idx) => (
                    <li key={idx}>{statement.text}</li>
                  ))}
              </ol>
            ) : (
              <ol className="list-decimal ml-6 space-y-3 text-sm text-gray-700 font-medium">
                <li>
                  I confirm that my requested loan does not exceed one month's
                  gross salary.
                </li>
                <li>
                  {(() => {
                    const m = Math.ceil(
                      (loanPolicy?.nextLoanWaitingDays || 30) / 30
                    );
                    return m > 0
                      ? `I understand that I must wait ${m} month${
                          m > 1 ? "s" : ""
                        } after availing this Loan before applying again.`
                      : "I understand that eligibility to re-apply depends on company policy.";
                  })()}
                </li>
                <li>
                  I authorize MAR Group of Companies to deduct any unpaid
                  balance from my final settlement if my employment ends before
                  repayment.
                </li>
                <li>
                  I agree to accept the management's decision regarding approval
                  or rejection of this request.
                </li>
              </ol>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t-2 border-dashed border-purple-200">
              <DataField
                label="Employee Signature"
                value={empData?.signature ? "✓ Attached" : "✗ Missing"}
              />
              <DataField label="Date" value={formatDate(values?.requestDate)} />
            </div>
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* FOR OFFICE USE ONLY */}
        <section className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
          <h3 className="text-xl font-bold text-blue-800 mb-4 flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            FOR OFFICE USE ONLY
          </h3>
          <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <DataField
                label="Gross Salary"
                value={formatCurrency(grossSalary)}
              />
              <DataField
                label="Requested Amount"
                value={formatCurrency(computedAmount)}
              />
              <DataField
                label="Max Allowed"
                value={
                  loanPolicy?.enabled && maxAllowed > 0
                    ? formatCurrency(maxAllowed)
                    : "No Cap"
                }
              />
              <DataField
                label="Amount Over Cap"
                value={formatCurrency(
                  loanPolicy?.enabled && maxAllowed > 0
                    ? Math.max(0, computedAmount - maxAllowed)
                    : 0
                )}
              />
            </div>

            <div className="text-sm font-medium text-gray-700 space-y-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <p className="font-semibold text-blue-900">
                  Approval Status:{" "}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      status === "APPROVED"
                        ? "bg-green-100 text-green-800"
                        : status === "REJECTED"
                        ? "bg-red-100 text-red-800"
                        : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {status || "Pending"}
                  </span>
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="font-semibold text-gray-800 mb-2">
                    HR Department Approval
                  </p>
                  <div className="space-y-2 text-sm">
                    <div>
                      Signature:{" "}
                      <span className="inline-block border-b border-gray-400 w-32 ml-2"></span>
                    </div>
                    <div>
                      Date:{" "}
                      <span className="inline-block border-b border-gray-400 w-20 ml-2"></span>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="font-semibold text-gray-800 mb-2">
                    CEO Approval
                  </p>
                  <div className="space-y-2 text-sm">
                    <div>
                      Signature:{" "}
                      <span className="inline-block border-b border-gray-400 w-32 ml-2"></span>
                    </div>
                    <div>
                      Date:{" "}
                      <span className="inline-block border-b border-gray-400 w-20 ml-2"></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Payment Details */}
        <section className="bg-gradient-to-r from-green-50 to-teal-50 rounded-xl p-4 border border-green-100">
          <SectionHeader
            icon={DollarSign}
            title="Payment Details (HR/Accounts)"
            color="green"
          />
          <div className="bg-white rounded-lg p-4 border border-green-200 shadow-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <DataField
                label="Payment Method"
                value={values?.paymentMethod || "Not specified"}
              />
              <DataField
                label="Payment Received Amount"
                value={
                  values?.recievedAmount
                    ? formatCurrency(values.recievedAmount)
                    : "Pending"
                }
              />
            </div>
            <div className="pt-4 border-t border-dashed border-green-200">
              <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                <p className="font-semibold text-green-900 mb-2">
                  Employee Acknowledgment on Receiving Advance
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">
                      Signature:
                    </span>
                    <span className="inline-block border-b border-gray-400 w-32 ml-2 mb-2"></span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">
                      Thumb Impression:
                    </span>
                    <span className="inline-block border-b border-gray-400 w-24 ml-2 mb-2"></span>
                  </div>
                </div>
                <div className="mt-2">
                  <span className="font-medium text-gray-700">
                    Date of Disbursement:
                  </span>
                  <span className="inline-block border-b border-gray-400 w-32 ml-2"></span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </CardBody>
    </Card>
  );
}
