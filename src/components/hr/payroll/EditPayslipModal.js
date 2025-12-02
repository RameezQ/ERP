"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Input,
  Button,
  Chip,
  Divider,
  Tabs,
  Tab,
} from "@heroui/react";
import { Plus, Trash2, HandIcon } from "lucide-react";
import PayslipChangelog from "./PayslipChangelog";

function toNumber(v) {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : 0;
}

// ✅ consistent formatting across SSR + CSR
function formatNum(n) {
  return Number(n ?? 0).toLocaleString("en-US");
}

export default function EditPayslipModal({
  isOpen,
  onOpenChange,
  slip,
  onSave,
}) {
  const { data: session } = useSession();
  const [baseSalary, setBaseSalary] = useState(0);
  const [allowances, setEarnings] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Track original values to detect changes
  const [originalBaseSalary, setOriginalBaseSalary] = useState(0);
  const [originalDeductions, setOriginalDeductions] = useState([]);

  useEffect(() => {
    if (!slip) return;
    const baseVal = toNumber(slip.baseSalary);
    setBaseSalary(baseVal);
    setOriginalBaseSalary(baseVal);

    setEarnings(
      Array.isArray(slip.allowances)
        ? slip.allowances.map((e) => ({
            name: e.name || "",
            amount: toNumber(e.amount),
          }))
        : []
    );

    const dedsList = Array.isArray(slip.deductions)
      ? slip.deductions.map((d) => ({
          name: d.name || "",
          amount: toNumber(d.amount),
          type: d.type || null,
          days: d.days != null ? toNumber(d.days) : null,
          rate: d.rate != null ? toNumber(d.rate) : null,
        }))
      : [];

    setDeductions(dedsList);
    setOriginalDeductions(JSON.parse(JSON.stringify(dedsList))); // Deep copy
  }, [slip?._id]); // Only reset when slip ID changes, not on every slip update

  // Check if deductions have been modified
  const hasModifiedDeductions = useMemo(() => {
    return JSON.stringify(deductions) !== JSON.stringify(originalDeductions);
  }, [deductions, originalDeductions]);

  const sums = useMemo(() => {
    const earn = allowances.reduce((a, e) => a + toNumber(e.amount), 0);
    const ded = deductions.reduce((a, d) => a + toNumber(d.amount), 0);
    const gross = toNumber(baseSalary) + earn;
    const net = gross - ded;
    return { earn, ded, gross, net };
  }, [baseSalary, allowances, deductions]);

  function addRow(kind) {
    if (kind === "earn")
      setEarnings((arr) => [...arr, { name: "", amount: 0 }]);
    if (kind === "ded")
      setDeductions((arr) => [...arr, { name: "", amount: 0 }]);
  }
  function updateRow(kind, idx, key, value) {
    const map = (arr) =>
      arr.map((r, i) => {
        if (i !== idx) return r;
        const updated = {
          ...r,
          [key]:
            key === "amount" || key === "days" || key === "rate"
              ? value
              : value,
        };

        // Auto-recalculate amount for deductions with days and rate
        if (kind === "ded" && r.days != null && r.rate != null) {
          if (key === "days") {
            updated.amount = toNumber(value) * toNumber(r.rate);
          } else if (key === "rate") {
            updated.amount = toNumber(r.days) * toNumber(value);
          }
        }

        return updated;
      });
    if (kind === "earn") setEarnings(map);
    if (kind === "ded") setDeductions(map);
  }
  function removeRow(kind, idx) {
    const filt = (arr) => arr.filter((_, i) => i !== idx);
    if (kind === "earn") setEarnings(filt);
    if (kind === "ded") setDeductions(filt);
  }

  async function handleSave() {
    if (!slip) return;
    setLoading(true);

    try {
      // Debug: log session info
      console.log("[EditPayslip] Session:", session);
      console.log("[EditPayslip] User ID:", session?.user?.id);
      console.log("[EditPayslip] User Name:", session?.user?.name);

      const updated = {
        ...slip,
        baseSalary: toNumber(baseSalary),
        allowances: allowances.map((e) => ({
          name: e.name?.trim() || "Custom",
          amount: toNumber(e.amount),
        })),
        deductions: deductions.map((d) => ({
          name: d.name?.trim() || "Custom",
          amount: toNumber(d.amount),
          ...(d.type && { type: d.type }),
          ...(d.days != null && { days: toNumber(d.days) }),
          ...(d.rate != null && { rate: toNumber(d.rate) }),
        })),
        net: sums.net,
        // Include updater info for changelog
        updatedBy: session?.user?.id || session?.user?._id,
        updaterName:
          session?.user?.name ||
          `${session?.user?.firstName || ""} ${
            session?.user?.lastName || ""
          }`.trim() ||
          session?.user?.email,
        updatedAt: new Date().toISOString(),
      };

      console.log(
        "[EditPayslip] Sending update with updatedBy:",
        updated.updatedBy,
        "updaterName:",
        updated.updaterName
      );

      const success = await onSave?.(updated);

      // Close modal only if save was successful
      if (success) {
        onOpenChange?.(false);
      }
    } catch (error) {
      console.error("[EditPayslip] Error saving:", error);
    } finally {
      setLoading(false);
    }
  }

  const employeeName = useMemo(() => {
    const f = slip?.employee?.firstName || "";
    const l = slip?.employee?.lastName || "";
    return `${f} ${l}`.trim();
  }, [slip]);

  if (!slip) return null;

  const currency = slip?.details?.currency || slip?.currency || "PKR";

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="right"
      size="6xl"
    >
      <DrawerContent>
        {(close) => (
          <>
            <DrawerHeader className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">
                Edit Payslip ({currency}) • {employeeName}{" "}
                {slip?.employee?.employeeId
                  ? `(${slip.employee.employeeId})`
                  : ""}
              </h2>
              <p className="text-sm text-gray-500">
                (Base + Allowances) − Deductions = Net (auto-calculated)
              </p>
            </DrawerHeader>

            <DrawerBody>
              <Tabs aria-label="Payslip sections">
                <Tab key="edit" title="Edit Payslip">
                  {/* Base Salary */}
                  <div className="mb-6 mt-4">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Input
                          type="number"
                          label={`Base Salary (${currency})`}
                          placeholder="Enter base salary"
                          value={String(baseSalary)}
                          onValueChange={(value) => setBaseSalary(value)}
                          isDisabled={loading}
                        />
                      </div>
                    </div>
                  </div>

                  <Divider />
                  <h3 className="text-sm font-medium text-gray-500 mt-2">
                    Salary Breakdown
                  </h3>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
                    {/* Allowances */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium">Allowances</h3>
                        <Button
                          size="sm"
                          color="primary"
                          variant="flat"
                          startContent={<Plus className="w-4 h-4" />}
                          onPress={() => addRow("earn")}
                          isDisabled={loading}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {allowances.map((e, idx) => (
                          <div
                            key={`earn-${idx}`}
                            className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-2 rounded-xl"
                          >
                            <div className="col-span-6">
                              <Input
                                size="sm"
                                label="Name"
                                placeholder="Bonus, Allowance..."
                                value={e.name}
                                onValueChange={(value) =>
                                  updateRow("earn", idx, "name", value)
                                }
                                isDisabled={loading}
                              />
                            </div>
                            <div className="col-span-5">
                              <Input
                                size="sm"
                                type="number"
                                label={`Amount (${currency})`}
                                value={String(e.amount)}
                                onValueChange={(value) =>
                                  updateRow("earn", idx, "amount", value)
                                }
                                isDisabled={loading}
                              />
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <Button
                                isIconOnly
                                size="sm"
                                variant="light"
                                color="danger"
                                onPress={() => removeRow("earn", idx)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Deductions */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">Deductions</h3>
                          {hasModifiedDeductions && (
                            <Chip
                              size="sm"
                              color="warning"
                              variant="flat"
                              startContent={<HandIcon className="w-3 h-3" />}
                            >
                              Modified
                            </Chip>
                          )}
                        </div>
                        <Button
                          size="sm"
                          color="danger"
                          variant="flat"
                          startContent={<Plus className="w-4 h-4" />}
                          onPress={() => addRow("ded")}
                          isDisabled={loading}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {deductions.map((d, idx) => (
                          <div
                            key={`ded-${idx}`}
                            className="space-y-2 bg-gray-50 p-3 rounded-xl"
                          >
                            <div className="grid grid-cols-12 gap-2 items-center">
                              <div className="col-span-6">
                                <Input
                                  size="sm"
                                  label="Name"
                                  placeholder="Tax, Advance..."
                                  value={d.name}
                                  onValueChange={(value) =>
                                    updateRow("ded", idx, "name", value)
                                  }
                                  isDisabled={loading}
                                />
                              </div>
                              <div className="col-span-5">
                                <Input
                                  size="sm"
                                  type="number"
                                  label={`Amount (${currency})`}
                                  value={String(d.amount)}
                                  onValueChange={(value) =>
                                    updateRow("ded", idx, "amount", value)
                                  }
                                  isReadOnly={d.days != null && d.rate != null}
                                  isDisabled={loading}
                                />
                              </div>
                              <div className="col-span-1 flex justify-end">
                                <Button
                                  isIconOnly
                                  size="sm"
                                  variant="light"
                                  color="danger"
                                  onPress={() => removeRow("ded", idx)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>

                            {/* Days and Rate inputs for deductions that have them */}
                            {(d.days != null || d.rate != null) && (
                              <div className="grid grid-cols-2 gap-2 mt-2">
                                <Input
                                  size="sm"
                                  type="number"
                                  label="Days"
                                  value={String(d.days ?? 0)}
                                  onValueChange={(value) =>
                                    updateRow("ded", idx, "days", value)
                                  }
                                  isDisabled={loading}
                                />
                                <Input
                                  size="sm"
                                  type="number"
                                  label={`Rate (${currency})`}
                                  value={String(d.rate ?? 0)}
                                  onValueChange={(value) =>
                                    updateRow("ded", idx, "rate", value)
                                  }
                                  isDisabled={loading}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                        {console.log("deductions",deductions)}
                      </div>
                    </div>
                  </div>
                </Tab>
                <Tab key="changelog" title="Change History">
                  <div className="mt-4">
                    <PayslipChangelog changelog={slip?.changelog || []} />
                  </div>
                </Tab>
              </Tabs>
            </DrawerBody>

            <DrawerFooter>
              <div className="flex items-center justify-between w-full">
                <div className="flex flex-wrap gap-3 items-center">
                  <div className="text-sm text-gray-600">Gross:</div>
                  <div className="font-semibold">
                    {formatNum(sums.gross)} {currency}
                  </div>
                  <div className="text-sm text-gray-600 ml-3">Deductions:</div>
                  <div className="font-semibold">
                    {formatNum(sums.ded)} {currency}
                  </div>
                  <div className="text-sm text-gray-600 ml-3">Net:</div>
                  <div className="font-semibold text-green-600">
                    {formatNum(sums.net)} {currency}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="light"
                    onPress={() => onOpenChange?.(false)}
                    isDisabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    onPress={handleSave}
                    isDisabled={loading}
                    isLoading={loading}
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
