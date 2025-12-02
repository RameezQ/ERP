// Payslip.jsx
"use client";
import React from "react";
import { getInitials } from "@/lib/utils";
import Image from "next/image";
import { useCompanyContext } from "@/providers/CompanyProvider";

const Payslip = () => {
  const { currentCompany } = useCompanyContext();
  let BrandColor = " #3182ce";

  const employeeInfo = [
    ["Employee Code", "MAR-002"],
    ["Gender", "MALE"],
    ["Employee Name", "Hassan Ramzan"],
    ["Joining Date", "25/01/2023"],
    ["Department", "Sales"],
    ["Currency", "PKR"],
    ["Total. Working Days", "31 DAYS"],
    ["NTN No", "39202-0628052-5"],
    ["Work Location", "462 D2, Block 1, Phase 1"],
    ["CNIC", "39202-0628052-5"],
    ["Designation", "Operation Manager"],
    ["Employee Type", "Permanent"],
  ];

  const allowances = [
    ["Basic Salary", "36,000.00"],
    ["House Rent Allowance", "6,000.00"],
    ["Utility Allowance", "6,000.00"],
    ["Medical Allowance", "6,000.00"],
    ["Other Allowance", "6,000.00"],
    ["Sales Incentive", "26,164.00"],
  ];

  const deductions = [
    ["Provident Fund", "2,700.00"],
    ["Late & Early Out", "0.00"],
    ["Loan Deductions", "5,500.00"],
    ["Advance Salary Deduction", "0.00"],
    ["Lunch Contribution", "0.00"],
    ["Fine / Other Deduction", "0.00"],
    ["Car / Bike Loan Deduction", "0.00"],
  ];

  const loans = [
    ["Previous Loan & Advances Amount", "0.00"],
    ["New Loan & Advances Amount", "5,500.00"],
    ["Total", "0.00"],
    ["Monthly Deductions", "5,500.00"],
  ];

  const providentFund = [
    ["PF Balance as on:", "-"],
    ["Ow& Co. Cont. (gross)", "36,506.50"],
    ["PF Permanent", "36,506.50"],
    ["Employer Contribution", "36,506.50"],
  ];

  return (
    <div className="bg-white my-2 sm:my-6 px-2 sm:px-4">
      <div className="bg-white border border-gray-300 mx-auto w-full max-w-4xl font-sans">
        <div
          style={{ backgroundColor: BrandColor }}
          className="h-3 sm:h-5 mb-2 sm:mb-4"
        ></div>
        <div className="p-3 sm:p-4 lg:p-6">
          {/* Header */}
          <div className="flex  justify-between items-center mb-3 sm:mb-4 gap-3 sm:gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-28 lg:h-28 flex items-center justify-center bg-white order-1 sm:order-1">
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
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-1">
                PAYSLIP
              </h1>
              <p className="text-xs sm:text-sm text-gray-600">
                Pay slip for the month of JAN-25
              </p>
            </div>
            <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 flex items-center justify-center bg-white order-3 sm:order-3">
              {currentCompany?.logo?.[1]?.url ? (
                <Image
                  src={currentCompany.logo[1]}
                  alt={`${currentCompany.companyName} Secondary Logo`}
                  width={96}
                  height={96}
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
          <div className="border border-gray-400 p-2 sm:p-3 text-xs sm:text-sm grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-2">
            {employeeInfo.map(([label, value], i) => (
              <div key={i} className="flex items-start sm:items-center">
                <strong className="min-w-[120px] sm:min-w-[140px] shrink-0">
                  {label}:
                </strong>
                <p className="break-words">{value}</p>
              </div>
            ))}
          </div>

          {/* Allowances & Deductions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mt-3 sm:mt-4">
            <div className="border border-gray-400 p-2">
              <div
                style={{ backgroundColor: BrandColor }}
                className="text-white font-bold py-1 px-2 mb-2 text-xs sm:text-sm"
              >
                PAYMENT & ALLOWANCE
              </div>
              <table className="w-full text-xs sm:text-sm">
                <tbody>
                  {allowances.map(([label, value], i) => (
                    <tr key={i} className="">
                      <td className="py-0.5">{label}</td>
                      <td className="text-right py-0.5">{value}</td>
                    </tr>
                  ))}
                  <tr className="font-bold border-t">
                    <td className="pt-2">GROSS PAY</td>
                    <td className="text-right border-t pt-2">86,164.00</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border border-gray-400 p-2">
              <div
                style={{ backgroundColor: BrandColor }}
                className="text-white font-bold py-1 px-2 mb-2 text-xs sm:text-sm"
              >
                DEDUCTIONS
              </div>
              <table className="w-full text-xs sm:text-sm">
                <tbody>
                  {deductions.map(([label, value], i) => (
                    <tr key={i}>
                      <td className="py-0.5">{label}</td>
                      <td className="text-right py-0.5">{value}</td>
                    </tr>
                  ))}
                  <tr className="font-bold border-t">
                    <td className="pt-2">TOTAL DEDUCTIONS:</td>
                    <td className="text-right pt-2">8,200.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Net Pay */}
          <div className="border border-gray-400 p-2 mt-3 sm:mt-4 flex flex-col sm:flex-row justify-between gap-2 text-xs sm:text-sm">
            <span>
              <strong>AMOUNT IN:</strong> Seventy Seven Thousand Nine Hundred
              Sixty Four Only.
            </span>
            <span className="font-bold whitespace-nowrap">
              NET PAY: 77,964.00
            </span>
          </div>

          {/* Loan & PF */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mt-3 sm:mt-4">
            <div className="border border-gray-400 p-2">
              <div
                style={{ backgroundColor: BrandColor }}
                className="text-white font-bold py-1 px-2 mb-2 text-xs sm:text-sm"
              >
                LOAN & ADVANCES:
              </div>
              <table className="w-full text-xs sm:text-sm">
                <tbody>
                  {loans.map(([label, value], i) => (
                    <tr key={i}>
                      <td className="py-0.5">{label}</td>
                      <td className="text-right py-0.5">{value}</td>
                    </tr>
                  ))}
                  <tr className="font-bold border-t">
                    <td className="pt-2">Amount Outstanding</td>
                    <td className="text-right pt-2">00.00</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border border-gray-400 p-2">
              <div
                style={{ backgroundColor: BrandColor }}
                className="text-white font-bold py-1 px-2 mb-2 text-xs sm:text-sm"
              >
                PROVIDENT FUND DETAILS
              </div>
              <table className="w-full text-xs sm:text-sm">
                <tbody>
                  {providentFund.map(([label, value], i) => (
                    <tr key={i}>
                      <td className="py-0.5">{label}</td>
                      <td className="text-right py-0.5">{value}</td>
                    </tr>
                  ))}
                  <tr className="font-bold border-t">
                    <td className="pt-1">Total Provident</td>
                    <td className="text-right pt-1">73,013.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Deposited To */}
          <div className="border border-gray-400 p-2 mt-3 sm:mt-4">
            <div
              style={{ backgroundColor: BrandColor }}
              className="text-white font-bold py-1 px-2 mb-2 text-xs sm:text-sm"
            >
              DEPOSITED TO AC:
            </div>
            <div className="text-xs sm:text-sm">Bank</div>
          </div>

          {/* Footer */}
          <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="text-xs w-full sm:w-auto">
              <h1 className="text-sm sm:text-base font-bold mb-1">
                {currentCompany?.companyName}
              </h1>
              <p className="text-xs sm:text-sm font-bold mb-0.5">
                National Tax Number:{" "}
                <span className="font-normal">{currentCompany?.ntn}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <p className="text-xs sm:text-sm font-bold">
                  UAN:
                  <span className="font-normal ml-1">
                    {currentCompany?.uan}
                  </span>
                </p>
                <p className="text-xs sm:text-sm font-bold">
                  Phone:{" "}
                  <span className="font-normal">
                    {currentCompany?.mobileNo}
                  </span>
                </p>
              </div>
              <p className="text-xs sm:text-sm font-bold mb-0.5">
                Address:{" "}
                <span className="font-normal">{currentCompany?.address}</span>
              </p>
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-bold">
                  URL:
                  <span className="font-normal ml-1 break-all">
                    {currentCompany?.website}
                  </span>
                </p>
                <p className="text-xs sm:text-sm font-bold">
                  Email:{" "}
                  <span className="font-normal break-all">
                    {currentCompany?.email}
                  </span>
                </p>
              </div>
            </div>
            <div className="w-full sm:w-auto flex justify-center sm:justify-end">
              <img
                src="https://workspace.google.com/static/img/google-workspace-logo.svg"
                alt="Logo"
                className="w-32 h-16 sm:w-40 sm:h-24 object-contain"
              />
            </div>
          </div>
        </div>
        <div className="h-3 sm:h-4 w-full flex">
          <div className="flex-1 bg-red-600"></div>
          <div className="flex-1 bg-yellow-400"></div>
          <div className="flex-1 bg-green-600"></div>
          <div className="flex-1 bg-blue-600"></div>
        </div>
      </div>
    </div>
  );
};

export default Payslip;
