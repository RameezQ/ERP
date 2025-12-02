"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { Button, Card, CardBody, Chip } from "@heroui/react";
import { Download, Printer, ArrowLeft } from "lucide-react";
import { SecButton, PrimaryButton } from "@/components/ui";
import { Payroll } from "@/utils/metaData";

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

const statusColor = (s = "") =>
  ({
    DRAFT: "warning",
    APPROVED: "primary",
    PAID: "success",
    CANCELLED: "danger",
  }[s] || "default");

export default function PayslipsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [payrun, setPayrun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("PKR");
  const [currencyFormat, setCurrencyFormat] = useState("symbol");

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
        const res = await fetch(`/api/payroll/runs/${id}`);
        if (!res.ok) throw new Error(`Failed to load payrun (${res.status})`);
        const data = await res.json();
        if (!abort) setPayrun(data?.payrun || null);
      } catch (e) {
        if (!abort) {
          console.error(e);
          setPayrun(null);
        }
      } finally {
        if (!abort) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      abort = true;
    };
  }, [id]);

  if (loading) return <div className="p-6">Loading...</div>;
  if (!payrun) return <div className="p-6 text-red-500">Payrun not found</div>;

  const slips = payrun.payslips ?? [];

  const downloadAllCsv = () => {
    console.log("Clicked download");
  };

  const handlePrint = (s) => {
    <h1>Payslip of {s.firstName}</h1>;
    console.log("clicked print");
  };

  // Helper to format currency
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
    <ListLayout
      metaData={Payroll}
      showBack={true}
      showHome={true}
      actions={
        <div className="flex gap-2">
          <PrimaryButton
            size="sm"
            startContent={<Download className="w-4 h-4" />}
            onPress={downloadAllCsv}
          >
            Download All PDF
          </PrimaryButton>
        </div>
      }
    >
      {/* Currency info at the top */}
      <div className="mb-2 text-sm text-gray-500">
        Currency: <span className="font-semibold">{currency}</span> (
        {currencyFormat})
      </div>
      <div className="space-y-4">
        <Card shadow="sm">
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "Employee",
                      "Allowances",
                      "Deductions",
                      "Net",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {slips.map((s) => {
                    const earningsTotal = (s.allowances || []).reduce(
                      (a, e) => a + (e.amount || 0),
                      0
                    );
                    const deductionsTotal = (s.deductions || []).reduce(
                      (a, d) => a + (d.amount || 0),
                      0
                    );
                    return (
                      <tr key={s._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm">
                          <div className="font-medium">
                            {s.employee?.firstName} {s.employee?.lastName}
                          </div>
                          <div className="text-xs text-gray-500">
                            ID: {s.employee?.employeeId}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {fmt(earningsTotal)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {fmt(deductionsTotal)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold">
                          {fmt(s.net)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Chip
                            size="sm"
                            color={statusColor(s.status)}
                            variant="flat"
                          >
                            {s.status}
                          </Chip>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="flat"
                              className="bg-gray-50"
                              startContent={<Printer className="w-4 h-4" />}
                              onPress={() => handlePrint(s)}
                            >
                              Print
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {slips.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-sm text-gray-500"
                      >
                        No payslips to show
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </div>
    </ListLayout>
  );
}
