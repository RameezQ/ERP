"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import PayrollDetails from "@/components/hr/payroll/PayrollDetails";
import { ListLayout } from "@/components/layouts";
import { Payroll } from "@/utils/metaData";
import { PrimaryButton, SecButton } from "@/components/ui";
import { RefreshCcw, Download, Filter, X } from "lucide-react";
import { Input, Spinner, Select, SelectItem, Button } from "@heroui/react";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { useDepartments } from "@/hooks/useData";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export default function PayrollDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();

  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [isSendingEmails, setIsSendingEmails] = useState(false);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [currency, setCurrency] = useState("PKR");
  const [currencyFormat, setCurrencyFormat] = useState("symbol");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const { companies } = useCompanyContext();
  const { data: departments = [] } = useDepartments();

  useEffect(() => {
    fetch("/api/general-setting")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.setting) {
          setCurrency(data.setting.currency || "PKR");
          setCurrencyFormat(data.setting.currencyFormat || "symbol");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let abort = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) {
          params.append("search", searchQuery.trim());
        }
        if (statusFilter) {
          params.append("status", statusFilter);
        }
        if (companyFilter) {
          params.append("company", companyFilter);
        }
        if (departmentFilter) {
          params.append("department", departmentFilter);
        }
        const url = `/api/payroll/runs/${id}${
          params.toString() ? `?${params.toString()}` : ""
        }`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to load payrun (${res.status})`);
        const data = await res.json();
        if (!abort) setRun(data?.payrun || null);
      } catch (e) {
        if (!abort) {
          console.error(e);
          setRun(null);
        }
      } finally {
        if (!abort) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      abort = true;
    };
  }, [id, searchQuery, statusFilter, companyFilter, departmentFilter]);

  const handleRefresh = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) {
        params.append("search", searchQuery.trim());
      }
      if (statusFilter) {
        params.append("status", statusFilter);
      }
      if (companyFilter) {
        params.append("company", companyFilter);
      }
      if (departmentFilter) {
        params.append("department", departmentFilter);
      }
      const url = `/api/payroll/runs/${id}${
        params.toString() ? `?${params.toString()}` : ""
      }`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      setRun(data?.payrun || null);
    } catch {}
  };

  /* ... (existing imports and state definitions) ... */

  // ... (existing useEffects and handleRefresh) ...

  const handleExportCSV = () => {
    if (!run || !run.payslips || run.payslips.length === 0) {
      return;
    }

    try {
      // Collect all unique allowance and deduction names
      const allAllowanceNames = new Set();
      const allDeductionNames = new Set();

      run.payslips.forEach((slip) => {
        (slip.allowances || []).forEach((a) => {
          if (a.name) allAllowanceNames.add(a.name);
        });
        (slip.deductions || []).forEach((d) => {
          if (d.name) allDeductionNames.add(d.name);
        });
      });

      const allowanceNames = Array.from(allAllowanceNames).sort();
      const deductionNames = Array.from(allDeductionNames).sort();

      // Prepare data for Excel
      const data = run.payslips.map((slip, index) => {
        // Added index here for Sr. No.
        const firstName =
          slip.employeeRef?.name ||
          slip.employee?.name ||
          slip.employee?.firstName ||
          slip.employeeRef?.firstName ||
          "";
        const lastName =
          slip.employee?.lastName || slip.employeeRef?.lastName || "";
        const fullName = `${firstName} ${lastName}`.trim();
        const employeeId =
          slip.employee?.employeeId || slip.employeeRef?.employeeId || "";
        const department =
          slip.details?.department || slip.employeeRef?.department || "-";

        const baseSalary = Number(slip.baseSalary || 0);
        const allowancesTotal = (slip.allowances || []).reduce(
          (sum, a) => sum + Number(a.amount || 0),
          0
        );
        const gross = baseSalary + allowancesTotal;
        const deductionsTotal = (slip.deductions || []).reduce(
          (sum, d) => sum + Number(d.amount || 0),
          0
        );
        const net = slip.net || 0;

        // 1. Create base row object with new order
        const row = {
          "Sr. No.": index + 1, // New: Serial Number
          "Employee Code": employeeId, // Changed: Employee ID to Employee Code
          "Employee Name": fullName,
          Department: department,
          "Account Number": slip.employeeRef?.bankDetails?.accountNumber || "",
          "Account Holder":
            slip.employeeRef?.bankDetails?.accountHolderName || "",
          "Base Salary": baseSalary,
        };

        // 2. Add individual allowance columns
        allowanceNames.forEach((name) => {
          const allowance = (slip.allowances || []).find(
            (a) => a.name === name
          );
          row[`Allowance: ${name}`] = allowance
            ? Number(allowance.amount || 0)
            : 0;
        });

        // 3. Add total allowances and gross pay (part of the earnings block)
        row["Total Allowances"] = allowancesTotal;
        row["Gross Pay"] = gross;

        // 4. Add individual deduction columns
        deductionNames.forEach((name) => {
          const deduction = (slip.deductions || []).find(
            (d) => d.name === name
          );
          row[`Deduction: ${name}`] = deduction
            ? Number(deduction.amount || 0)
            : 0;
        });

        // 5. Add deductions total, net pay, and status (end block)
        row["Total Deductions"] = deductionsTotal;
        row["Net Pay"] = net;
        row["Status"] = slip.status || "DRAFT";

        return row;
      });

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);

      // Calculate dynamic column widths based on the NEW order
      const infoColumns = [
        { wch: 10 }, // Sr. No.
        { wch: 20 }, // Employee Code
        { wch: 30 }, // Employee Name
        { wch: 20 }, // Department
        { wch: 25 }, // Account Number
        { wch: 25 }, // Account Holder
        { wch: 15 }, // Base Salary
      ];

      const allowanceColumns = allowanceNames.map(() => ({ wch: 20 }));
      const deductionColumns = deductionNames.map(() => ({ wch: 20 }));

      const summaryColumns = [
        { wch: 20 }, // Total Allowances
        { wch: 20 }, // Gross Pay
        { wch: 20 }, // Total Deductions
        { wch: 20 }, // Net Pay
        { wch: 15 }, // Status
      ];

      ws["!cols"] = [
        ...infoColumns,
        ...allowanceColumns,
        ...summaryColumns.slice(0, 2),
        ...deductionColumns,
        ...summaryColumns.slice(2),
      ];

      const header = Object.keys(data[0]);
      ws["!cols"] = header.map((col) => {
        if (col.includes("Allowance:") || col.includes("Deduction:"))
          return { wch: 25 };
        switch (col) {
          case "Sr. No.":
            return { wch: 10 };
          case "Employee Code":
            return { wch: 20 };
          case "Employee Name":
            return { wch: 30 };
          case "Department":
            return { wch: 20 };
          case "Account Number":
            return { wch: 25 };
          case "Account Holder":
            return { wch: 25 };
          case "Base Salary":
          case "Total Allowances":
          case "Gross Pay":
          case "Total Deductions":
          case "Net Pay":
            return { wch: 20 };
          case "Status":
            return { wch: 15 };
          default:
            return { wch: 20 };
        }
      });

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Payroll Data");

      // Generate filename
      const monthYear =
        run.month && run.year
          ? `${run.year}-${String(run.month).padStart(2, "0")}`
          : new Date().toISOString().slice(0, 7);

      const filename = `payroll_${monthYear}_${run._id}.xlsx`;

      // Save file
      XLSX.writeFile(wb, filename);
      toast.success("Payroll data exported successfully!");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export payroll data");
    }
  };
  const handleChangeStatus = async (status) => {
    setIsApproving(true);
    try {
      const res = await fetch(`/api/payroll/runs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          approvedBy: session?.user?.id,
          approverName:
            session?.user?.name ||
            `${session?.user?.firstName || ""} ${
              session?.user?.lastName || ""
            }`.trim() ||
            session?.user?.email,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.payrun) {
          setRun(data.payrun);
          toast.success(`Payroll ${status.toLowerCase()} successfully`);
          return;
        }
      }
    } catch (e) {
      console.error("Failed to update payrun status", e);
      toast.error("Failed to update payroll status");
    } finally {
      setIsApproving(false);
    }
    // Fallback: client-only update
    setRun((r) => (r ? { ...r, status } : r));
  };
  const handleGenerateSlips = async () => {
    setIsSendingEmails(true);
    try {
      const res = await fetch(`/api/payroll/runs/${id}/send-emails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(
          `Emails sent to ${data.sent || 0} employees successfully`
        );
      } else {
        const error = await res.json();
        toast.error(error.message || "Failed to send emails");
      }
    } catch (e) {
      console.error("Failed to send emails", e);
      toast.error("Failed to send emails");
    } finally {
      setIsSendingEmails(false);
    }
  };
  const handleTestEmail = async () => {
    setIsTestingEmail(true);
    try {
      const res = await fetch(`/api/payroll/test-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(
          "Test email sent to rq.codecrafter@gmail.com successfully!"
        );
      } else {
        const error = await res.json();
        toast.error(error.message || "Failed to send test email");
      }
    } catch (e) {
      console.error("Failed to send test email", e);
      toast.error("Failed to send test email");
    } finally {
      setIsTestingEmail(false);
    }
  };
  const handleUpdatePayslip = async (updated) => {
    // Persist to server, then update local state; fall back to client calc on error
    try {
      const res = await fetch(`/api/payroll/payslips/${updated._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseSalary: updated.baseSalary,
          allowances: updated.allowances,
          deductions: updated.deductions,
          updatedBy: updated.updatedBy, // Pass updater info to API
          updaterName: updated.updaterName, // Pass updater name to API
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const newSlip = data?.payslip || updated;
        const newTotals = data?.totals;
        toast.success("Payslip updated successfully");
        setRun((prev) => {
          if (!prev) return prev;
          const slips = (prev.payslips || []).map((s) =>
            s._id === newSlip._id ? newSlip : s
          );
          return {
            ...prev,
            payslips: slips,
            totals: newTotals || prev.totals,
          };
        });
        return true;
      }
    } catch (e) {
      console.error("Failed to persist payslip, applying local update", e);
    }

    // Fallback: local update and totals recompute
    setRun((prev) => {
      if (!prev) return prev;
      const slips = (prev.payslips || []).map((s) =>
        s._id === updated._id ? updated : s
      );
      const toNum = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
      const sumEarn = (s) =>
        (s.allowances || []).reduce((a, e) => a + toNum(e.amount), 0);
      const sumDed = (s) =>
        (s.deductions || []).reduce((a, d) => a + toNum(d.amount), 0);
      const gross = slips.reduce(
        (a, s) => a + toNum(s.baseSalary) + sumEarn(s),
        0
      );
      const deductions = slips.reduce((a, s) => a + sumDed(s), 0);
      const net = gross - deductions;
      return {
        ...prev,
        payslips: slips,
        totals: { employees: slips.length, gross, deductions, net },
      };
    });
  };

  return (
    <ListLayout
      metaData={Payroll}
      isList={true}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-2 items-center">
          <Input
            size="sm"
            placeholder="Search by name or employee ID..."
            value={searchQuery}
            onValueChange={setSearchQuery}
            className="min-w-[300px]"
            classNames={{
              input: "text-sm",
              inputWrapper:
                "h-10 bg-white border-gray-300 hover:border-blue-400 focus-within:border-blue-500",
            }}
            isClearable
            onClear={() => setSearchQuery("")}
          />
          <SecButton
            size="sm"
            startContent={<Filter className="w-4 h-4" />}
            onPress={() => setShowFilters(!showFilters)}
            className={
              statusFilter || companyFilter || departmentFilter
                ? "bg-green-100 text-green-700 border-green-300"
                : showFilters
                ? "bg-blue-100 text-blue-700"
                : ""
            }>
            {(statusFilter || companyFilter || departmentFilter) && (
              <span className="ml-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                {
                  [statusFilter, companyFilter, departmentFilter].filter(
                    Boolean
                  ).length
                }
              </span>
            )}
          </SecButton>
          <PrimaryButton
            size="sm"
            startContent={<Download className="w-4 h-4" />}
            onPress={handleExportCSV}
            isDisabled={
              !run || !run.payslips || run.payslips.length === 0
            }></PrimaryButton>
        </div>
      }>
      {showFilters && (
        <div className="mb-6 p-5 bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Filter className="w-4 h-4 text-blue-600" />
              </div>
              <h3 className="text-base font-semibold text-gray-800">
                Filter Options
              </h3>
            </div>
            <Button
              size="sm"
              variant="flat"
              color="danger"
              startContent={<X className="w-4 h-4" />}
              onPress={() => {
                setStatusFilter("");
                setCompanyFilter("");
                setDepartmentFilter("");
              }}>
              Clear All
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              size="sm"
              label="Status"
              placeholder="Select status"
              selectedKeys={statusFilter ? [statusFilter] : []}
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                setStatusFilter(value || "");
              }}>
              <SelectItem key="DRAFT" value="DRAFT">
                Draft
              </SelectItem>
              <SelectItem key="APPROVED" value="APPROVED">
                Approved
              </SelectItem>
              <SelectItem key="PAID" value="PAID">
                Paid
              </SelectItem>
            </Select>
            <Select
              size="sm"
              label="Company"
              placeholder="Select company"
              selectedKeys={companyFilter ? [companyFilter] : []}
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                setCompanyFilter(value || "");
              }}>
              {companies?.map((company) => (
                <SelectItem key={company._id} value={company._id}>
                  {company.companyName}
                </SelectItem>
              ))}
            </Select>
            <Select
              size="sm"
              label="Department"
              placeholder="Select department"
              selectedKeys={departmentFilter ? [departmentFilter] : []}
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                setDepartmentFilter(value || "");
              }}>
              {departments?.map((dept) => (
                <SelectItem key={dept._id} value={dept._id}>
                  {dept.title || dept.name}
                </SelectItem>
              ))}
            </Select>
          </div>
        </div>
      )}
      {loading ? (
        <div className="p-12 flex flex-col items-center justify-center min-h-[400px]">
          <Spinner size="lg" color="primary" />
          <p className="mt-4 text-gray-600">Loading payroll data...</p>
        </div>
      ) : !run ? (
        <div className="p-12 text-center min-h-[400px] flex flex-col items-center justify-center">
          <div className="bg-red-50 rounded-full p-6 mb-4">
            <svg
              className="w-16 h-16 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Payroll Run Not Found
          </h3>
          <p className="text-gray-600 mb-6">
            The payroll run you're looking for doesn't exist or has been
            removed.
          </p>
          <SecButton onPress={() => router.push("/hr/payroll")}>
            Back to Payroll
          </SecButton>
        </div>
      ) : (
        <PayrollDetails
          payrun={run}
          onChangeStatus={handleChangeStatus}
          onGenerateSlips={handleGenerateSlips}
          onTestEmail={handleTestEmail}
          onUpdatePayslip={handleUpdatePayslip}
          currency={currency}
          currencyFormat={currencyFormat}
          isApproving={isApproving}
          isSendingEmails={isSendingEmails}
          isTestingEmail={isTestingEmail}
        />
      )}
    </ListLayout>
  );
}
