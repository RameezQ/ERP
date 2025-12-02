// app/components/hr/payroll/PayrollTable.jsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Skeleton,
} from "@heroui/react";
import { Filter } from "lucide-react";

function fmt(n, currency, currencyFormat) {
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

function monthName(m) {
  const num = Number(m);
  if (Number.isFinite(num)) {
    const mm = Math.max(1, Math.min(12, num));
    return new Date(2000, mm - 1, 1).toLocaleString(undefined, {
      month: "long",
    });
  }
  return String(m ?? "");
}

const statusColor = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "draft" || s.includes("draft")) return "default";
  if (s.includes("approve") || s.includes("approved")) return "success";
  if (s.includes("paid") || s.includes("completed")) return "success";
  if (s.includes("pending") || s.includes("processing")) return "warning";
  if (s.includes("fail") || s.includes("rejected")) return "danger";
  return "default";
};

function LoadingSkeletonRows({ rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <TableRow key={i} className="hover:bg-transparent">
      <TableCell colSpan={8}>
        <div className="flex gap-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-20" />
        </div>
      </TableCell>
    </TableRow>
  ));
}

export default function PayrollTable({
  items = [],
  renderActions,
  loading = false, // default false
  emptyTitle = "No payruns found",
  emptySubtitle = "Try adjusting your filters or clearing the search.",
}) {
  const [currency, setCurrency] = useState("PKR");
  const [currencyFormat, setCurrencyFormat] = useState("symbol"); // or "code"
  const router = useRouter();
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

  const emptyContent = (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
        <Filter className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-sm font-medium text-gray-900">{emptyTitle}</h3>
      <p className="text-sm text-gray-500 mt-1">{emptySubtitle}</p>
    </div>
  );

  return (
    <div className="overflow-x-auto bg-white rounded-2xl border border-gray-100 shadow-sm">
      <Table
        aria-label="Payroll runs"
        removeWrapper
        shadow={false}
        classNames={{
          table: "min-w-full",
          th: "bg-gray-50 text-xs font-semibold text-gray-700 uppercase tracking-wider text-left",
          td: "text-sm align-middle",
        }}
      >
        <TableHeader>
          <TableColumn key="status">Status</TableColumn>
          <TableColumn key="period">Period</TableColumn>
          <TableColumn key="employees">Employees</TableColumn>
          <TableColumn key="gross">
            Gross ({currencyFormat === "code" ? currency : ""})
          </TableColumn>
          <TableColumn key="deductions">Deductions</TableColumn>
          <TableColumn key="net">Net</TableColumn>
          <TableColumn key="approved">Approved</TableColumn>
          <TableColumn key="actions">Actions</TableColumn>
        </TableHeader>

        <TableBody
          items={items}
          isLoading={loading}
          loadingContent={<LoadingSkeletonRows rows={5} />}
          emptyContent={emptyContent}
        >
          {(pr) => (
            <TableRow
              key={pr._id}
              className="hover:bg-gray-50 transition-colors"
              onClick={(e) => {
                if (e.target.closest("button, a, [role=button]")) return;
                router.push(`/hr/payroll/${pr._id}`);
              }}
              style={{ cursor: "pointer" }}
            >
              <TableCell className="py-3">
                <div className="font-medium">
                  <Chip
                    size="sm"
                    color={statusColor(pr.status)}
                    variant="flat"
                    className="capitalize"
                  >
                    {String(pr.status || "").toLowerCase()}
                  </Chip>
                </div>
              </TableCell>

              <TableCell>
                <div className="font-medium">
                  {monthName(pr.month)} {pr.year}
                </div>
                <div className="text-xs text-gray-500">
                  {pr.periodStart
                    ? new Date(pr.periodStart).toLocaleDateString()
                    : "-"}{" "}
                  to{" "}
                  {pr.periodEnd
                    ? new Date(pr.periodEnd).toLocaleDateString()
                    : "-"}
                </div>
              </TableCell>

              <TableCell>{pr?.totals?.employees ?? 0}</TableCell>

              <TableCell className="py-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-700">
                    {fmt(pr?.totals?.gross, currency, currencyFormat)}
                  </span>
                </div>
              </TableCell>

              <TableCell className="py-3">
                <span className="text-sm text-rose-600">
                  {fmt(pr?.totals?.deductions, currency, currencyFormat)}
                </span>
              </TableCell>

              <TableCell className="py-3">
                <span className="font-semibold text-gray-800">
                  {fmt(pr?.totals?.net, currency, currencyFormat)}
                </span>
              </TableCell>

              <TableCell className="py-3">
                <div className="text-sm">
                  <div className="font-medium text-gray-700">
                    {pr?.approverName || pr?.approvedBy || "-"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {pr?.approvedAt
                      ? new Date(pr.approvedAt).toLocaleString()
                      : ""}
                  </div>
                </div>
              </TableCell>

              <TableCell  className="py-3">
                <div className="flex items-center justify-end">
                  {renderActions?.(pr)}
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
