"use client";
import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Switch,
  Select,
  SelectItem,
} from "@heroui/react";
import { Landmark, AlertCircle } from "lucide-react";

const clampDay = (n) => {
  const x = parseInt(n || 0, 10);
  if (Number.isNaN(x)) return 1;
  return Math.max(1, Math.min(31, x));
};

export default function AdvancePolicyTab({ settings, updateSettings }) {
  const policy = settings.advancePolicy || {};
  const start = policy.startDay ?? 15;
  const end = policy.endDay ?? 25;
  const enabled = policy.enabled ?? true;
  const capType =
    policy.capType ?? (policy.maxAmount != null ? "fixed" : "percent");
  const capValue = policy.capValue ?? policy.maxAmount ?? 0;
  const waitMonths = policy.minMonthsBetweenAdvances ?? 2;

  const invalidRange = start > end;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Advance / Advance Policy</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Policy</h4>
              <p className="text-sm text-gray-600">
                Control request window and maximum amount for advance
              </p>
            </div>
            <Switch
              isSelected={enabled}
              onValueChange={(v) => updateSettings("advancePolicy.enabled", v)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Input
              label="Start Day"
              type="number"
              min={1}
              max={31}
              value={String(start)}
              onChange={(e) =>
                updateSettings(
                  "advancePolicy.startDay",
                  clampDay(e.target.value)
                )
              }
              isDisabled={!enabled}
            />
            <Input
              label="End Day"
              type="number"
              min={1}
              max={31}
              value={String(end)}
              onChange={(e) =>
                updateSettings("advancePolicy.endDay", clampDay(e.target.value))
              }
              isDisabled={!enabled}
              isInvalid={invalidRange}
              errorMessage={
                invalidRange ? "End day must be >= start day" : undefined
              }
            />
            <Select
              label="Cap Type"
              selectedKeys={[capType]}
              onSelectionChange={(keys) =>
                updateSettings("advancePolicy.capType", Array.from(keys)[0])
              }
              isDisabled={!enabled}>
              <SelectItem key="percent" value="percent">
                Percentage of Gross Salary
              </SelectItem>
              <SelectItem key="fixed" value="fixed">
                Fixed Amount
              </SelectItem>
            </Select>
            <Input
              label={
                capType === "percent" ? "Cap Value (%)" : "Cap Value (Rs.)"
              }
              type="number"
              min={0}
              max={capType === "percent" ? 100 : undefined}
              value={String(capValue)}
              onChange={(e) =>
                updateSettings(
                  capType === "percent"
                    ? "advancePolicy.capValue"
                    : "advancePolicy.maxAmount",
                  Math.max(0, Number(e.target.value || 0))
                )
              }
              isDisabled={!enabled}
            />
            <Input
              label="Months Between Advances"
              type="number"
              min={0}
              value={String(waitMonths)}
              onChange={(e) =>
                updateSettings(
                  "advancePolicy.minMonthsBetweenAdvances",
                  Math.max(0, parseInt(e.target.value || 0, 10))
                )
              }
              isDisabled={!enabled}
            />
          </div>

          {enabled && (
            <div className="bg-blue-50 rounded-md p-3 text-sm text-blue-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <div>
                Requests allowed from day {start} to {end} of the month. Cap:{" "}
                {capType === "percent"
                  ? `${capValue || 0}% of gross salary`
                  : capValue > 0
                  ? `Rs. ${capValue}`
                  : "no cap"}
                . {waitMonths > 0 ? `Waiting period: ${waitMonths} month${waitMonths > 1 ? "s" : ""} between advances.` : ""}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
