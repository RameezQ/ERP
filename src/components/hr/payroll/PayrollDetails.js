"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button, Card, CardBody, Chip, Spinner } from "@heroui/react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
} from "@heroui/react"; 
import { PrimaryButton } from "@/components/ui";
import {
  BadgeDollarSign,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Users,
  HandIcon,
  Mail,
  TestTube,
  Banknote,
  DollarSign, 
} from "lucide-react";
import EditPayslipModal from "@/components/hr/payroll/EditPayslipModal";
import Payslip from "@/components/hr/payroll/PaySlip";
import IconButton from "@/components/ui/IconButton";

const statusColor = (s = "") =>
  ({
    DRAFT: "warning", 
    APPROVED: "success",
    PAID: "primary", 
    CANCELLED: "danger", 
  }[s] || "default");
// ---


function StatCard({ title, value, highlight }) {
  const Icon = title === "Net" ? DollarSign : BadgeDollarSign; 

  return (
    <Card
      shadow="md"
      className={`border ${
        highlight ? "border-green-300 bg-green-50" : "border-gray-200"
      }`}>
      <CardBody className="p-4 flex  ">
       <div className="flex items-center gap-4">
        <Icon
          className={`w-8 h-8 ${
            highlight ? "text-green-500" : "text-gray-400"
          }`}
        />
        <div className="flex flex-col">
          {/* Smaller, slightly bolder title */}
          <div className="text-sm font-medium text-gray-500 uppercase tracking-wider">
            {title}
          </div>
          <div
            className={`text-2xl font-bold mt-1 ${
              highlight ? "text-green-700" : "text-gray-900"
            }`}>
            {value}
          </div>
        </div>
        </div>
      </CardBody>
    </Card>
  );
}
// ---

export default function PayrollDetails({
  payrun,
  onChangeStatus,
  onGenerateSlips,
  onUpdatePayslip,
  onTestEmail,
  currency = "PKR",
  currencyFormat = "symbol",
  isApproving = false,
  isSendingEmails = false,
  isTestingEmail = false,
}) {
  const slips = useMemo(() => payrun?.payslips ?? [], [payrun]);
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [showSlipDrawer, setShowSlipDrawer] = useState(false);

  // Memoization logic remains the same
  const monthName = useMemo(() => {
    if (!payrun) return "";
    if (payrun.month != null && payrun.year != null) {
      const m = Number(payrun.month);
      const y = Number(payrun.year);
      if (!Number.isNaN(m) && m >= 1 && m <= 12) {
        return new Date(y, m - 1, 1).toLocaleString(undefined, {
          month: "long",
        });
      }
    }
    const d = payrun.periodStart ? new Date(payrun.periodStart) : null;
    return d ? d.toLocaleString(undefined, { month: "long" }) : "";
  }, [payrun]);

  const displayYear = useMemo(() => {
    if (!payrun) return "";
    if (payrun.year != null) return payrun.year;
    if (payrun.periodStart) return new Date(payrun.periodStart).getFullYear();
    return "";
  }, [payrun]);

  function fmt(n) {
    const num = Number(n ?? 0);
    if (!Number.isFinite(num)) return "0";
    if (currencyFormat === "code") {
      return `${currency} ${num.toLocaleString()}`;
    } else if (currencyFormat === "symbol") {
      try {
        return num.toLocaleString(undefined, { style: "currency", currency });
      } catch {
        return `${currency} ${num.toLocaleString()}`;
      }
    }
    return num.toLocaleString();
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <div className="p-6 bg-white shadow-sm border-b border-gray-200 ">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-3xl font-extrabold text-gray-900">
              Payroll For {monthName || payrun?.month} {displayYear}
            </h3>
          
            <div className="mt-3 flex items-center gap-6 text-sm text-gray-600">
              <span className="inline-flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-500" />
                <span className="font-medium">Period:</span>
                {payrun &&
                  `${new Date(
                    payrun.periodStart
                  ).toLocaleDateString()} – ${new Date(
                    payrun.periodEnd
                  ).toLocaleDateString()}`}
              </span>

              <span className="inline-flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-500" />
                <span className="font-medium">Employees:</span>{" "}
                {payrun?.totals?.employees ?? 0}
              </span>

              <span className="inline-flex items-center gap-2">
                <Banknote className="w-5 h-5 text-indigo-500" />
                <span className="font-medium">Currency:</span>{" "}
                <Chip size="sm" variant="flat" color="default">
                  {currency}
                </Chip>
              </span>
            </div>
          </div>

          {/* ACTIONS & STATUS */}
          <div className="flex flex-col items-end gap-3">
            <Chip
              size="lg"
              color={statusColor(payrun?.status)}
              variant="solid"
              className="font-bold">
              {payrun?.status}
            </Chip>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="flat"
                color="secondary"
                startContent={<TestTube className="w-4 h-4" />}
                onPress={() => onTestEmail?.()}
                isDisabled={isTestingEmail}
                isLoading={isTestingEmail}>
                {isTestingEmail ? "Sending..." : "Test Email"}
              </Button>

              {payrun?.status === "DRAFT" && (
                <PrimaryButton
                  size="sm"
                  startContent={<CheckCircle2 className="w-4 h-4" />}
                  onPress={() => onChangeStatus?.("APPROVED")}
                  isDisabled={!onChangeStatus || isApproving}
                  isLoading={isApproving}>
                  {isApproving ? "Approving..." : "Approve Payroll"}
                </PrimaryButton>
              )}

              {payrun?.status === "APPROVED" && (
                <PrimaryButton
                  size="sm"
                  startContent={<Mail className="w-4 h-4" />}
                  onPress={() => onGenerateSlips?.()}
                  isDisabled={isSendingEmails}
                  isLoading={isSendingEmails}>
                  {isSendingEmails ? "Sending..." : "Send Payslips"}{" "}
              
                </PrimaryButton>
              )}
            </div>
          </div>
        </div>

   
        {payrun?.approvedBy && payrun?.status === "APPROVED" && (
          <div className="mt-4 p-4 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <p className="text-sm text-indigo-800">
              <span className="font-semibold">Approved Successfully:</span> This
              payroll was approved by{" "}
              <span className="font-bold">
                {payrun.approverName || "Unknown"}
              </span>
              {payrun.approvedAt && (
                <span className="ml-2 text-xs text-indigo-700">
                  on {new Date(payrun.approvedAt).toLocaleString()}
                </span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="py-6 space-y-6">
    
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {" "}
 
          <StatCard
            title="Total Gross"
            value={fmt(payrun?.totals?.gross ?? 0)}
          />
          <StatCard
            title="Total Deductions"
            value={fmt(payrun?.totals?.deductions ?? 0)}
          />
          <StatCard
            title="Net Payout"
            value={fmt(payrun?.totals?.net ?? 0)}
            highlight
          />
        </div>

        <Card shadow="lg" className="border border-gray-200">
          {" "}
          {/* Stronger shadow and border */}
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                {" "}
                {/* Added divider */}
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Employee",
                      "Base Salary", 
                      "Allowances",
                      "Gross Total", 
                      "Deductions",
                      "Net Payable", 
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                        {" "}
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {slips.map((s) => {
                    const base = Number(s.baseSalary || 0);
                    const allowancesTotal = (s.allowances || []).reduce(
                      (a, e) => a + Number(e?.amount || 0),
                      0
                    );
                    const gross = base + allowancesTotal;
                    const deductionsTotal = (s.deductions || []).reduce(
                      (a, d) => a + Number(d?.amount || 0),
                      0
                    );
                    return (
                      <tr
                        key={s._id}
                        className="hover:bg-indigo-50 transition duration-150 ease-in-out"
                        onClick={() => {
                          setEditing(s);
                          setShowSlipDrawer(true);
                        }}>
                        {/* Employee Details */}
                        <td className="px-4 py-4 whitespace-nowrap">
          
                          <div className="font-semibold text-sm text-gray-800">
                            {s.employee?.firstName} {s.employee?.lastName}
                            {console.log(s,"payslip empoyee")}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            ID: {s.employee?.employeeId}
                          </div>
                        </td>

                        {/* Base Salary */}
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                          {fmt(s.baseSalary)}
                        </td>

                        {/* Allowances */}
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                          {fmt(allowancesTotal)}
                        </td>

                        {/* Gross Total */}
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-800 font-medium">
                          {fmt(s.employeeGrossSalary ?? gross)}
                        </td>

                        {/* Deductions */}
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-red-700">
                          {" "}
                          {/* Highlight deductions in red */}
                          <div className="flex items-center gap-1">
                            {fmt(deductionsTotal)}
                            {s.isManuallyModified && (
                              <HandIcon
                                className="w-4 h-4 text-amber-500"
                                title="Manually modified"
                              />
                            )}
                          </div>
                        </td>

                       
                        <td className="px-4 py-4 whitespace-nowrap text-md font-extrabold text-green-700">
                          {" "}
            
                          {fmt(s.net)}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-4 whitespace-nowrap">
                          <Chip
                            size="sm"
                            color={statusColor(s.status)}
                            variant="flat"
                            className="font-semibold">
                            {s.status}
                          </Chip>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-4 whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="flat"
                              className="bg-blue-50 text-blue-600"
                              isDisabled={payrun?.status !== "DRAFT"}
                              startContent={<Edit3 className="w-4 h-4" />}
                              onPress={() => {
                                setEditing(s);
                                setOpen(true);
                              }}></Button>

                            <Button
                              size="sm"
                              variant="flat"
                              className="bg-green-50 text-green-700"
                              startContent={<Eye className="w-4 h-4" />}
                              onPress={(e) => {
                                // e.stopPropagation();
                                setEditing(s);
                                setShowSlipDrawer(true);
                              }}></Button>
                        </td>
                      </tr>
                    );
                  })}
                  {slips.length === 0 && (
                    <tr>
                      <td
                        className="px-4 py-12 text-center text-lg text-gray-500" // Larger, more centered empty state
                        colSpan={8}>
                        <FileText className="w-6 h-6 mx-auto mb-2 text-gray-400" />
                        No payslips yet for this run.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>

      <Drawer
        isOpen={showSlipDrawer}
        onOpenChange={setShowSlipDrawer}
        size="3xl" // Adjusted size for better Payslip view
      >
        <DrawerContent>
          {(onClose) => (
            <>
              <DrawerHeader className="flex flex-col gap-1 text-gray-600 border-b">
                <h2 className="text-xl font-bold text-gray-900">
                  Payslip Details
                </h2>
                <p className="text-sm text-gray-500">
                  Review and verify the employee's pay breakdown.
                </p>
              </DrawerHeader>
              <DrawerBody className="p-6">
                {" "}

                <Payslip
                  slip={editing}
                  currency={currency}
                  currencyFormat={currencyFormat}
                />
              </DrawerBody>
            </>
          )}
        </DrawerContent>
      </Drawer>

      {open && (
        <EditPayslipModal
          isOpen={open}
          onOpenChange={setOpen}
          slip={editing}
          onSave={(updated) => {
            onUpdatePayslip?.(updated);
          }}
        />
      )}
    </div>
  );
}
