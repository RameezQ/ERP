"use client";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { Banknote, Eye, Filter, RefreshCcw } from "lucide-react";
import PayrollTable from "@/components/hr/payroll/PayrollTable";
import { PrimaryButton, SecButton } from "@/components/ui";
import { Button, Input, Select, SelectItem, Tooltip } from "@heroui/react";
import { useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { Payroll } from "@/utils/metaData";
import { useCompanyContext } from "@/providers/CompanyProvider";
import InputField from "@/components/reports/InputFiled";
import { useAuth } from "@/lib/useAuth";

export default function PayrollPage() {
  const router = useRouter();
  const { currentCompanyId } = useCompanyContext();
  const [showFilters, setShowFilters] = useState(false);

  const [runs, setRuns] = useState([]);
  const [tableLoading, setTableLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");

  // selection for running a new payroll
  const now = typeof window !== "undefined" ? new Date() : new Date();
  const [runYear, setRunYear] = useState(now.getFullYear());
  const [runMonth, setRunMonth] = useState(now.getMonth() + 1);
  const { permissions } = useAuth();
  const canViewPayroll = permissions?.hasPermission?.("payroll.view");
  // keep a ref for AbortController
  const controllerRef = useRef();

  const fetchRuns = useCallback(async () => {
    // cancel any previous request
    if (controllerRef.current) controllerRef.current.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setTableLoading(true);
    try {
      if (!currentCompanyId) {
        setRuns([]);
        return;
      }
      const params = new URLSearchParams({
        // companyId: String(currentCompanyId),
      });
      const res = await fetch(`/api/payroll/runs?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Failed to load runs (${res.status})`);
      const data = await res.json();
      if (controller.signal.aborted) return;
      setRuns(Array.isArray(data?.runs) ? data.runs : []);
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Fetch failed:", err);
      }
    } finally {
      setTableLoading(false);
    }
  }, [currentCompanyId]);

  useEffect(() => {
    fetchRuns();
    return () => controllerRef.current?.abort();
  }, [fetchRuns]);

  const monthName = (m) =>
    typeof m === "number"
      ? new Date(2000, Math.max(0, Math.min(11, m - 1)), 1).toLocaleString(
          undefined,
          { month: "long" }
        )
      : String(m ?? "");

  const years = useMemo(
    () => Array.from(new Set(runs.map((r) => r.year))).sort((a, b) => b - a),
    [runs]
  );

  const renderActions = useCallback(
    (pr) => (
      <Button
        size="sm"
        variant="flat"
        className="bg-blue-50 text-blue-600"
        startContent={<Eye className="w-4 h-4" />}
        onPress={() => router.push(`/hr/payroll/${pr._id}`)}
      ></Button>
    ),
    [router]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      const matchSearch = !q
        ? true
        : [`${monthName(r.month)} ${r.year}`, r.note, r.status]
            .filter(Boolean)
            .some((s) => String(s).toLowerCase().includes(q));

      const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
      const matchYear = yearFilter === "ALL" || r.year === Number(yearFilter);
      const matchMonth =
        monthFilter === "ALL" || r.month === Number(monthFilter);

      return matchSearch && matchStatus && matchYear && matchMonth;
    });
  }, [runs, search, statusFilter, yearFilter, monthFilter]);

  // Check if current month payroll already exists
  const currentMonthPayrollExists = useMemo(() => {
    return runs.some(
      (run) => run.year === runYear && run.month === runMonth && !run.removed
    );
  }, [runs, runYear, runMonth]);

  const handleRunPayroll = useCallback(async () => {
    if (!currentCompanyId) {
      console.warn("No currentCompanyId selected; cannot run payroll");
      return;
    }
    const year = Number(runYear);
    const month = Number(runMonth);
    if (
      !Number.isFinite(year) ||
      !Number.isFinite(month) ||
      month < 1 ||
      month > 12
    ) {
      console.warn("Invalid month/year selection for payroll run");
      return;
    }
    setRunning(true);
    try {
      const res = await fetch("/api/payroll/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: currentCompanyId, year, month }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Failed to run payroll (${res.status})`);
      }
      const data = await res.json();
      const payrun = data?.payrun;
      if (payrun) {
        setRuns((prev) => {
          const id = String(payrun._id);
          const without = prev.filter((r) => String(r._id) !== id);
          return [payrun, ...without];
        });
      }
    } catch (e) {
      console.error("Run payroll failed:", e);
    } finally {
      setRunning(false);
    }
  }, [currentCompanyId, runYear, runMonth]);

  return (
    <ListLayout
      metaData={Payroll}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={
        <div className="flex gap-2 items-center ">
          <InputField
            size="sm"
            radius="lg"
            className="min-w-full"
            placeholder="Search month, status, note..."
            inputClass="w-full h-[32px]"
            containerClass="w-full"
            value={search}
            onValueChange={setSearch}
          />
          {/* <SecButton
            size="sm"
            startContent={<RefreshCcw className="w-4 h-4" />}
            onPress={fetchRuns}
            isLoading={tableLoading}>
            Refresh
          </SecButton> */}
          <SecButton size="sm" onPress={() => setShowFilters((prev) => !prev)}>
            <Filter className="w-4 h-4" />
          </SecButton>
          <Tooltip
            content={
              !currentCompanyId
                ? "Please select a company first"
                : currentMonthPayrollExists
                ? `Payroll for ${monthName(
                    runMonth
                  )} ${runYear} has already been run`
                : "Run payroll for the selected month"
            }
            placement="bottom"
            isDisabled={!currentMonthPayrollExists && currentCompanyId}
          >
            <PrimaryButton
              size="sm"
              className="w-[200px]"
              startContent={<Banknote className="w-4 h-4" />}
              isLoading={running}
              onPress={handleRunPayroll}
              isDisabled={
                !currentCompanyId || currentMonthPayrollExists || running
              }
            >
              {currentMonthPayrollExists
                ? "Payroll Already Run"
                : "Run Payroll"}
            </PrimaryButton>
          </Tooltip>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Filters Row (shown when toggle is true) */}
        {showFilters && (
          <div className=" gap-3 p-3 bg-white rounded-2xl shadow-sm">
            <div className="flex items-center gap-3">
              <Select
                size="sm"
                radius="lg"
                selectedKeys={[statusFilter]}
                aria-label="Filter by status"
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-[32px] text-sm w-full"
                classNames={{
                  trigger:
                    "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                  value: "text-sm font-medium text-gray-700",
                  listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
                  item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
                }}
              >
                <SelectItem key="ALL" value="ALL">
                  All Statuses
                </SelectItem>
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
              <div className="flex items-center gap-2">
                <InputField
                  size="sm"
                  type="month"
                  aria-label="Select payroll month"
                  inputClass={`w-full h-[32px] ${
                    currentMonthPayrollExists ? "border-red-300 bg-red-50" : ""
                  }`}
                  containerClass="w-full"
                  value={`${runYear}-${String(runMonth).padStart(2, "0")}`}
                  onChange={(e) => {
                    const val = e.target.value; // YYYY-MM
                    const [y, m] = val.split("-");
                    const yy = Number(y);
                    const mm = Number(m);
                    if (Number.isFinite(yy)) setRunYear(yy);
                    if (Number.isFinite(mm) && mm >= 1 && mm <= 12)
                      setRunMonth(mm);
                  }}
                />
                {currentMonthPayrollExists && (
                  <div className="flex items-center gap-1 text-red-600 text-xs font-medium whitespace-nowrap">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    Already Run
                  </div>
                )}
              </div>
              <Select
                size="sm"
                radius="lg"
                selectedKeys={[yearFilter]}
                aria-label="Filter by year"
                onChange={(e) => setYearFilter(e.target.value)}
                className="h-[32px] text-sm w-full"
                classNames={{
                  trigger:
                    "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                  value: "text-sm font-medium text-gray-700",
                  listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
                  item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
                }}
              >
                <SelectItem key="ALL" value="ALL">
                  All Years
                </SelectItem>
                {years.map((y) => (
                  <SelectItem key={String(y)} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </Select>

              <Select
                size="sm"
                radius="lg"
                selectedKeys={[monthFilter]}
                aria-label="Filter by month"
                onChange={(e) => setMonthFilter(e.target.value)}
                className="h-[32px] text-sm w-full"
                classNames={{
                  trigger:
                    "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                  value: "text-sm font-medium text-gray-700",
                  listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
                  item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
                }}
              >
                <SelectItem key="ALL" value="ALL">
                  All Months
                </SelectItem>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <SelectItem key={String(m)} value={String(m)}>
                    {monthName(m)}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <div className="flex justify-end mt-3">
              <Button
                size="sm"
                radius="lg"
                variant="flat"
                color="danger"
                onPress={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  setYearFilter("ALL");
                  setMonthFilter("ALL");
                }}
              >
                Clear Filters
              </Button>
            </div>
          </div>
        )}
        {/* Payroll Table */}
        <PayrollTable
          items={filtered}
          loading={tableLoading}
          renderActions={renderActions}
        />
      </div>
    </ListLayout>
  );
}
