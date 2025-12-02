import React from "react";
import { User, DollarSign, CheckCircle } from "lucide-react";

// Helper to format date strings
const formatDate = (dateString) => {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return date.toISOString().split("T")[0];
  } catch {
    return dateString;
  }
};

// Helper for currency formatting (assuming PKR)
const formatCurrency = (amount) => {
  const value = Number(amount) || 0;
  return `Rs. ${value.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export default function AdvanceView({
  values,
  empData,
  grossSalary = 0,
  advancePolicy = {},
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


  console.log(empData,"employee data")
  // Render a section header
  const SectionHeader = ({ icon: Icon, title }) => (
    <h3 className="flex items-center space-x-2 text-base font-semibold text-gray-800 border-b pb-2 mb-4">
      <Icon className="w-5 h-5 text-indigo-500" />
      <span>{title}</span>
    </h3>
  );
  // Render a data field
  const DataField = ({ label, value }) => (
    <div className="flex flex-col">
      <span className="text-xs font-medium text-gray-500 uppercase">
        {label}
      </span>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  );

  return (
    <div className="p-6 bg-white rounded-xl shadow-lg border border-gray-200">
      <div className="text-center mb-6">
        <h1 className="text-xl font-extrabold text-gray-900">
          MAR Group of Companies
        </h1>
        <p className="text-md font-semibold text-indigo-600">
          Advance Salary Request Form
        </p>
      </div>

      <div className="space-y-8">
        {/* Employee Information */}
        <section>
          <SectionHeader icon={User} title="Employee Information" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* Advance Request Details */}
        <section>
          <SectionHeader icon={DollarSign} title="Advance Request Details" />
          <div className="mb-4">
            <span className="text-xs font-medium text-gray-500 uppercase block mb-1">
              Reason for Advance
            </span>
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 whitespace-pre-wrap min-h-20 text-sm">
              {values?.reason || "-"}
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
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
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* Acknowledgment */}
        <section>
          <SectionHeader icon={CheckCircle} title="Acknowledgment" />
          <ol className="list-decimal ml-5 space-y-2 text-sm text-gray-700">
            <li>
              I agree that the full amount of this advance will be deducted from
              my next month�?Ts salary.
            </li>
            <li>
              {(() => {
                const m = Number(advancePolicy?.minMonthsBetweenAdvances || 0);
                return m > 0
                  ? `I understand that I must wait ${m} month${
                      m > 1 ? "s" : ""
                    } after availing this advance before applying again.`
                  : "I understand that eligibility to re-apply depends on company policy.";
              })()}
            </li>
            <li>
              I authorize MAR Group of Companies to deduct any unpaid balance
              from my final settlement if my employment ends before repayment.
            </li>
            <li>
              I agree to accept the management�?Ts decision regarding approval
              or rejection of this request.
            </li>
          </ol>
          <div className="grid grid-cols-2 gap-6 mt-4 pt-4 border-t border-dashed border-gray-200">
            <DataField
              label="Employee Signature"
              value={empData?.signature ? "Attached" : "Missing"}
            />
            <DataField label="Date" value={formatDate(values?.requestDate)} />
          </div>
        </section>
        <hr className="border-gray-100" />

        {/* FOR OFFICE USE ONLY */}
        <section className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="text-lg font-bold text-blue-700 mb-4">
            FOR OFFICE USE ONLY
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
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
                advancePolicy?.enabled && maxAllowed > 0
                  ? formatCurrency(maxAllowed)
                  : "No Cap"
              }
            />
            <DataField
              label="Amount Over Cap"
              value={formatCurrency(
                advancePolicy?.enabled && maxAllowed > 0
                  ? Math.max(0, computedAmount - maxAllowed)
                  : 0
              )}
            />
          </div>

          <div className="text-sm font-medium text-gray-700 space-y-3">
            <p className="font-semibold">
              Approval Status: {status || "Pending"}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                HR Department Approval:{" "}
                <span className="inline-block border-b border-gray-400 w-32"></span>{" "}
                Date:
                <span className="inline-block border-b border-gray-400 w-20"></span>
              </div>
              <div>
                CEO Approval:{" "}
                <span className="inline-block border-b border-gray-400 w-32"></span>{" "}
                Date:
                <span className="inline-block border-b border-gray-400 w-20"></span>
              </div>
            </div>
          </div>
        </section>

        {/* Payment Details */}
        <section>
          <SectionHeader
            icon={DollarSign}
            title="Payment Details (HR/Accounts)"
          />
          <div className="text-sm text-gray-700 space-y-2">
            <p className="font-medium">
              Payment Method: {values.paymentMethod}
            </p>
            <p>Payment Received:{values.recievedAmount} </p>
            <p>
              Date of Disbursement:{" "}
              <span className="inline-block border-b border-gray-400 w-40"></span>
            </p>
            <div className="pt-2 border-t border-dashed border-gray-200">
              <p className="font-semibold">
                Employee Acknowledgment on Receiving Advance
              </p>
              <p className="mt-1">
                Signature:{" "}
                <span className="inline-block border-b border-gray-400 w-40"></span>{" "}
                Thumb Impression:
                <span className="inline-block border-b border-gray-400 w-40"></span>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
