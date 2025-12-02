// Payslip.jsx
"use client";
import React, { useMemo } from "react";
import { getInitials } from "@/lib/utils";
import Image from "next/image";
import { useCompanyContext } from "@/providers/CompanyProvider";
import dayjs from "dayjs";

import { useEffect, useState, useRef } from "react";
import { useReactToPrint } from "react-to-print";
import { Printer } from "lucide-react";

async function fetchEmployee(employeeId) {
  if (!employeeId) return null;
  try {
    const res = await fetch(`/api/employee/${employeeId}`);
    if (!res.ok) return null;

    const data = await res.json();
    console.log(data);
    return data || null;
  } catch {
    return null;
  }
}

async function fetchPayroll(payrollId) {
  if (!payrollId) return null;
  try {
    const res = await fetch(`/api/payroll/${payrollId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.payroll || null;
  } catch {
    return null;
  }
}

const Payslip = ({ slip }) => {
  const componentRef = useRef();
  const [currentCompany, setcurrentCompany] = useState({});
  const { companies } = useCompanyContext();
  let BrandColor = " #3182ce";

  const [employee, setEmployee] = useState({});
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(false);
  console.log(slip);
  useEffect(() => {
    let ignore = false;
    async function fetchData() {
      setLoading(true);
      if (slip?.employeeRef?._id) {
        const emp = await fetchEmployee(slip.employeeRef._id);
        if (!ignore && emp) {
          setEmployee(emp);
          let findCompany = companies.find(
            (c) => c._id === slip.employeeRef.company
          );
          BrandColor = findCompany?.brandColor || BrandColor;
          setcurrentCompany(findCompany);
        }
      }

      //   if (slip?._id) {
      //     const pr = await fetchPayroll(slip._id);
      //     if (!ignore && pr) setPayroll(pr);
      //   }
      setLoading(false);
    }
    fetchData();
    return () => {
      ignore = true;
    };
  }, [slip]);

  const getString = (val) => {
    if (!val) return "-";
    if (typeof val === "string") return val;
    if (typeof val === "object" && val.title) return val.title;
    return "-";
  };
  const emp = employee || {};
  const employeeInfo = [
    ["Employee Code", emp.employeeId || "-"],
    ["Gender", emp.gender || "-"],
    [
      "Employee Name",
      emp.fullName ||
        emp.displayName ||
        `${emp.firstName || "-"} ${emp.lastName || ""}`,
    ],
    [
      "Joining Date",
      emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : "-",
    ],
    ["Department", getString(emp.department)],
    ["Currency", emp.currency || "PKR"],
    [
      "Total. Working Days",
      slip?.workingDays ? `${slip.workingDays} DAYS` : "-",
    ],
    ["NTN No", emp.ntn || currentCompany?.ntn || "-"],
    [
      "Work Location",
      emp.workLocation || emp.location || currentCompany?.address || "-",
    ],
    ["CNIC", emp.cnic || "-"],
    ["Designation", getString(emp.designation)],
    ["Employee Type", emp.employmentType || emp.type || "-"],
  ];

  // Allowances
  const allowances = [
    ["Basic Salary", slip?.baseSalary?.toLocaleString() || "-"],
    ...(slip?.allowances || []).map((a) => [
      a.name,
      Number(a.amount).toLocaleString(),
    ]),
  ];

  // Deductions
  const deductions = (slip?.deductions || []).map((d) => [
    d.name,
    Number(d.amount).toLocaleString(),
  ]);

  // Loans (if available)
  const loans = slip?.loans
    ? Object.entries(slip.loans).map(([k, v]) => [
        k,
        Number(v).toLocaleString(),
      ])
    : [];

  // Provident Fund (if available)
  const providentFund = slip?.providentFund
    ? Object.entries(slip.providentFund).map(([k, v]) => [
        k,
        Number(v).toLocaleString(),
      ])
    : [];

  // Totals
  const grossPay = (
    Number(slip?.baseSalary || 0) +
    (slip?.allowances || []).reduce((a, e) => a + Number(e.amount || 0), 0)
  ).toLocaleString();
  const totalDeductions = (slip?.deductions || [])
    .reduce((a, d) => a + Number(d.amount || 0), 0)
    .toLocaleString();
  const netPay = Number(slip?.net || 0).toLocaleString();

  // Format month display
  const monthYear = slip?.month
    ? new Date(slip.month)
        .toLocaleDateString("en-US", { month: "short", year: "2-digit" })
        .toUpperCase()
    : "JAN-25";

  // Convert number to words for amount
  const numberToWords = (num) => {
    if (!num || num === 0) return "Zero";
    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
    ];
    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];
    const teens = [
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];

    const convertHundreds = (n) => {
      if (n === 0) return "";
      if (n < 10) return ones[n];
      if (n >= 10 && n < 20) return teens[n - 10];
      if (n >= 20 && n < 100)
        return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
      return (
        ones[Math.floor(n / 100)] +
        " Hundred" +
        (n % 100 ? " " + convertHundreds(n % 100) : "")
      );
    };

    if (num < 1000) return convertHundreds(num);
    if (num < 100000)
      return (
        convertHundreds(Math.floor(num / 1000)) +
        " Thousand" +
        (num % 1000 ? " " + convertHundreds(num % 1000) : "")
      );
    if (num < 10000000)
      return (
        convertHundreds(Math.floor(num / 100000)) +
        " Lakh" +
        (num % 100000 ? " " + convertHundreds(num % 100000) : "")
      );
    return "Amount Too Large";
  };

  const netPayInWords = numberToWords(Math.floor(Number(slip?.net || 0)));

  // Get month/year from payrun if available
  const payrunMonth = slip?.payrun?.month;
  const payrunYear = slip?.payrun?.year;

  // Format month display using payrun data
  const displayMonthYear = useMemo(() => {
    if (payrunYear && payrunMonth) {
      // Create a date object for the first day of the month to avoid day issues
      const date = dayjs()
        .year(payrunYear)
        .month(payrunMonth - 1)
        .date(1);
      return date.format("MMM-YY").toUpperCase();
    }
    // Fallback to old behavior if payrun not populated
    return slip?.month
      ? dayjs(slip.month).format("MMM-YY").toUpperCase()
      : "JAN-25";
  }, [payrunYear, payrunMonth, slip?.month]);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Payslip-${
      emp.employeeId || "employee"
    }-${displayMonthYear}`,
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payslip...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
            margin: 0;
            padding: 0;
          }
          .print-two-column {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
          }
          .print-container {
            padding: 0.5rem !important;
            margin: 0 !important;
            background: white !important;
          }
          .print-content {
            padding: 1rem !important;
            margin: 0 !important;
            box-shadow: none !important;
          }
          .print-section {
            margin-top: 0.75rem !important;
            margin-bottom: 0.75rem !important;
            padding: 0.5rem !important;
          }
          .print-header {
            margin-bottom: 0.75rem !important;
            padding-bottom: 0.5rem !important;
          }
          .print-signature {
            margin-top: 1rem !important;
            padding-top: 0.75rem !important;
          }
          .print-signature .border-t-2 {
            margin-top: 2rem !important;
          }
          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>

      <div className="bg-gradient-to-br from-gray-50 to-gray-100 py-4 sm:py-8 px-2 sm:px-4 print-container">
        {/* Action Buttons */}
        <div className="max-w-4xl mx-auto mb-4 flex justify-end gap-3 no-print">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md transition-colors duration-200 font-medium"
          >
            <Printer className="w-5 h-5" />
            Print / Download PDF
          </button>
        </div>

        <div
          ref={componentRef}
          className="bg-white shadow-2xl rounded-lg mx-auto w-full max-w-4xl font-sans overflow-hidden print-content"
        >
          <div
            style={{
              backgroundColor: currentCompany?.brandColor || BrandColor,
            }}
            className="h-2 sm:h-3"
          ></div>
          <div className="p-4 sm:p-6 lg:p-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-6 sm:mb-8 gap-4 sm:gap-6 pb-4 sm:pb-6 border-b-2 border-gray-200 print-header">
              <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 flex items-center justify-center bg-gray-50 rounded-lg p-2 order-1 sm:order-1">
                {(() => {
                  if (currentCompany?.logo?.[0]?.url) {
                    return (
                      <Image
                        src={currentCompany.logo[0].url}
                        alt={currentCompany.companyName}
                        width={120}
                        height={96}
                        className="object-contain mix-blend-multiply w-full h-full"
                      />
                    );
                  }
                })()}
              </div>
              <div className="text-center flex-1 order-2 sm:order-2">
                <h1
                  className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 tracking-wide"
                  style={{ color: currentCompany?.brandColor || BrandColor }}
                >
                  PAYSLIP
                </h1>
                <p className="text-sm sm:text-base text-gray-700 font-medium">
                  Pay slip for the month of {displayMonthYear}
                </p>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 flex items-center justify-center bg-gray-50 rounded-lg p-2 order-3 sm:order-3">
                {currentCompany?.logo?.[1]?.url ? (
                  <Image
                    src={currentCompany.logo[1]}
                    alt={`${currentCompany.companyName} Secondary Logo`}
                    width={128}
                    height={128}
                    className="object-contain mix-blend-multiply w-full h-full"
                  />
                ) : (
                  <img
                    src="/logo.png"
                    alt="Logo"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>

            {/* Employee Info */}
            <div className="bg-gradient-to-r from-gray-50 to-white border-2 border-gray-300 rounded-lg p-4 sm:p-5 shadow-sm print-section">
              <h2
                className="text-base sm:text-lg font-bold mb-4 pb-2 border-b-2"
                style={{ color: currentCompany?.brandColor || BrandColor }}
              >
                Employee Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {employeeInfo?.map(([label, value], i) => (
                  <div key={i} className="flex items-start">
                    <strong className="min-w-[140px] text-gray-700 shrink-0">
                      {label}:
                    </strong>
                    <p className="break-words text-gray-900 font-medium">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Allowances & Deductions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mt-6 sm:mt-8 print-two-column print-section">
              <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-sm">
                <div
                  style={{
                    backgroundColor: currentCompany?.brandColor || BrandColor,
                  }}
                  className="text-white font-bold py-3 px-4 text-sm sm:text-base"
                >
                  PAYMENT & ALLOWANCE
                </div>
                <div className="p-4">
                  <table className="w-full text-sm">
                    <tbody>
                      {allowances.map(([label, value], i) => (
                        <tr
                          key={i}
                          className="border-b border-gray-200 last:border-0"
                        >
                          <td className="py-2 text-gray-700">{label}</td>
                          <td className="text-right py-2 font-semibold text-gray-900">
                            {value}
                          </td>
                        </tr>
                      ))}
                      <tr className="font-bold border-t-2 border-gray-400">
                        <td className="pt-3 text-base text-gray-900">
                          GROSS PAY
                        </td>
                        <td
                          className="text-right pt-3 text-base"
                          style={{
                            color: currentCompany?.brandColor || BrandColor,
                          }}
                        >
                          {grossPay}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-sm">
                <div
                  style={{
                    backgroundColor: currentCompany?.brandColor || BrandColor,
                  }}
                  className="text-white font-bold py-3 px-4 text-sm sm:text-base"
                >
                  DEDUCTIONS
                </div>
                <div className="p-4">
                  <table className="w-full text-sm">
                    <tbody>
                      {deductions.length > 0 ? (
                        deductions.map(([label, value], i) => (
                          <tr
                            key={i}
                            className="border-b border-gray-200 last:border-0"
                          >
                            <td className="py-2 text-gray-700">{label}</td>
                            <td className="text-right py-2 font-semibold text-gray-900">
                              {value}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="2"
                            className="py-4 text-center text-gray-500"
                          >
                            No deductions
                          </td>
                        </tr>
                      )}
                      <tr className="font-bold border-t-2 border-gray-400">
                        <td className="pt-3 text-base text-gray-900">
                          TOTAL DEDUCTIONS:
                        </td>
                        <td className="text-right pt-3 text-base text-red-600">
                          {totalDeductions}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Net Pay */}
            <div className="mt-6 sm:mt-8 print-section">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-4 sm:p-5 shadow-md">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm text-gray-600 font-semibold mb-1">
                      AMOUNT IN WORDS:
                    </p>
                    <p className="text-sm sm:text-base text-gray-800 font-medium">
                      {netPayInWords} Only.
                    </p>
                  </div>
                  <div className="bg-white px-4 py-3 rounded-lg shadow-sm border-2 border-green-400">
                    <p className="text-xs text-gray-600 mb-1">NET PAY</p>
                    <p className="text-xl sm:text-2xl font-bold text-green-700">
                      {slip?.currency || "PKR"} {netPay}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Loan & PF */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mt-6 sm:mt-8 print-two-column print-section">
              <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-sm">
                <div
                  style={{
                    backgroundColor: currentCompany?.brandColor || BrandColor,
                  }}
                  className="text-white font-bold py-3 px-4 text-sm sm:text-base"
                >
                  LOAN & ADVANCES
                </div>
                <div className="p-4">
                  <table className="w-full text-sm">
                    <tbody>
                      {loans.length > 0 ? (
                        loans.map(([label, value], i) => (
                          <tr
                            key={i}
                            className="border-b border-gray-200 last:border-0"
                          >
                            <td className="py-2 text-gray-700">{label}</td>
                            <td className="text-right py-2 font-semibold text-gray-900">
                              {value}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="2"
                            className="py-4 text-center text-gray-500"
                          >
                            No loans
                          </td>
                        </tr>
                      )}
                      <tr className="font-bold border-t-2 border-gray-400">
                        <td className="pt-3 text-base text-gray-900">
                          Amount Outstanding
                        </td>
                        <td className="text-right pt-3 text-base text-orange-600">
                          0.00
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-sm">
                <div
                  style={{
                    backgroundColor: currentCompany?.brandColor || BrandColor,
                  }}
                  className="text-white font-bold py-3 px-4 text-sm sm:text-base"
                >
                  PROVIDENT FUND DETAILS
                </div>
                <div className="p-4">
                  <table className="w-full text-sm">
                    <tbody>
                      {providentFund.length > 0 ? (
                        providentFund.map(([label, value], i) => (
                          <tr
                            key={i}
                            className="border-b border-gray-200 last:border-0"
                          >
                            <td className="py-2 text-gray-700">{label}</td>
                            <td className="text-right py-2 font-semibold text-gray-900">
                              {value}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="2"
                            className="py-4 text-center text-gray-500"
                          >
                            No provident fund
                          </td>
                        </tr>
                      )}
                      <tr className="font-bold border-t-2 border-gray-400">
                        <td className="pt-3 text-base text-gray-900">
                          Total Provident
                        </td>
                        <td
                          className="text-right pt-3 text-base"
                          style={{
                            color: currentCompany?.brandColor || BrandColor,
                          }}
                        >
                          0.00
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Deposited To */}
            <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-sm mt-6 sm:mt-8 print-section">
              <div
                style={{
                  backgroundColor: currentCompany?.brandColor || BrandColor,
                }}
                className="text-white font-bold py-3 px-4 text-sm sm:text-base"
              >
                DEPOSITED TO ACCOUNT
              </div>
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 mb-1">Account Holder:</p>
                    <p className="font-semibold text-gray-900">
                      {employee?.bankDetails?.accountHolderName ||
                        emp?.accountHolderName ||
                        emp?.fullName ||
                        emp?.displayName ||
                        "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 mb-1">Bank Name:</p>
                    <p className="font-semibold text-gray-900">
                      {employee?.bankDetails?.bankName ||
                        emp?.bankName ||
                        "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 mb-1">Account Number:</p>
                    <p className="font-semibold text-gray-900">
                      {employee?.bankDetails?.accountNumber ||
                        emp?.accountNumber ||
                        "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 sm:mt-10 pt-6 border-t-2 border-gray-300 print-section">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4 sm:gap-6">
                <div className="text-xs sm:text-sm w-full sm:w-auto flex-1">
                  <h1
                    className="text-base sm:text-lg font-bold mb-3"
                    style={{ color: currentCompany?.brandColor || BrandColor }}
                  >
                    {currentCompany?.companyName}
                  </h1>
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">NTN:</span>{" "}
                      <span className="text-gray-900">
                        {currentCompany?.ntn || "N/A"}
                      </span>
                    </p>
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">UAN:</span>{" "}
                      <span className="text-gray-900">
                        {currentCompany?.uan || "N/A"}
                      </span>
                    </p>
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">
                        Phone:
                      </span>{" "}
                      <span className="text-gray-900">
                        {currentCompany?.mobileNo || "N/A"}
                      </span>
                    </p>
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">
                        Address:
                      </span>{" "}
                      <span className="text-gray-900">
                        {currentCompany?.address || "N/A"}
                      </span>
                    </p>
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">
                        Website:
                      </span>{" "}
                      <span className="text-gray-900 break-all">
                        {currentCompany?.website || "N/A"}
                      </span>
                    </p>
                    <p className="text-xs sm:text-sm">
                      <span className="font-semibold text-gray-700">
                        Email:
                      </span>{" "}
                      <span className="text-gray-900 break-all">
                        {currentCompany?.email || "N/A"}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto flex justify-center sm:justify-end items-center">
                  {currentCompany?.logo?.[0]?.url ? (
                    <Image
                      src={currentCompany.logo[0].url}
                      alt={currentCompany.companyName}
                      width={160}
                      height={96}
                      className="object-contain w-32 h-16 sm:w-40 sm:h-24"
                    />
                  ) : (
                    <img
                      src="https://workspace.google.com/static/img/google-workspace-logo.svg"
                      alt="Logo"
                      className="w-32 h-16 sm:w-40 sm:h-24 object-contain"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Signature Section */}
            <div className="mt-8 pt-6 border-t border-gray-300 grid grid-cols-3 gap-8 print-signature">
              <div className="text-center">
                <div className="min-h-[80px] flex flex-col justify-end">
                  {employee?.signature ? (
                    <div className="mb-0">
                      <img
                        src={employee.signature}
                        alt="Employee Signature"
                        className="max-h-20 max-w-60 mx-auto object-contain"
                      />
                    </div>
                  ) : null}
                  <div className="border-t-2 border-gray-400 mt-2"></div>
                </div>
                <p className="text-sm font-semibold text-gray-700 mt-2">
                  Employee Signature
                </p>
              </div>
              <div className="text-center">
                <div className="min-h-[80px] flex flex-col justify-end">
                  {slip?.approvedBy?.signature ? (
                    <div className="mb-0">
                      <img
                        src={slip.approvedBy?.signature}
                        alt="Approved By Signature"
                        className="max-h-20 max-w-60 mx-auto object-contain"
                      />
                    </div>
                  ) : null}
                  <div className="border-t-2 border-gray-400 mt-2"></div>
                </div>
                <p className="text-sm font-semibold text-gray-700 mt-2">
                  Approved By Signature
                </p>
              </div>
              {/* <div className="text-center">
                <div className="min-h-[80px] flex flex-col justify-end">
                  <div className="border-t-2 border-gray-400 mt-2"></div>
                </div>
                <p className="text-sm font-semibold text-gray-700 mt-2">
                  Authorized Signature
                </p>
              </div> */}
            </div>
          </div>
          <div className="h-2 sm:h-3 w-full flex">
            <div
              className="flex-1"
              style={{
                backgroundColor: currentCompany?.brandColor || "#3182ce",
              }}
            ></div>
            <div className="flex-1 bg-yellow-400"></div>
            <div className="flex-1 bg-green-600"></div>
            <div className="flex-1 bg-blue-600"></div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Payslip;
