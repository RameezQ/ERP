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
  Chip,
  Divider,
} from "@heroui/react";
import { DollarSign, Clock, TrendingUp, AlertCircle } from "lucide-react";

const OvertimeTab = ({ settings, updateSettings }) => {
  const calculationMethods = [
    { key: "afterStandardHours", label: "After Standard Hours" },
    { key: "afterMinimumHours", label: "After Minimum Hours" },
    { key: "dailyBasis", label: "Daily Basis" },
  ];

  return (
    <div className="space-y-6">
      {/* Overtime Policy */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-green-500" />
          <h3 className="text-lg font-semibold">Overtime Policy</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Overtime</h4>
              <p className="text-sm text-gray-600">
                Allow employees to work overtime hours
              </p>
            </div>
            <Switch
              isSelected={settings.overtimePolicy?.enabled || false}
              onValueChange={(value) =>
                updateSettings("overtimePolicy.enabled", value)
              }
            />
          </div>

          {settings.overtimePolicy?.enabled && (
            <div className="space-y-4">
              <Select
                label="Calculation Method"
                selectedKeys={[
                  settings.overtimePolicy?.calculation || "afterStandardHours",
                ]}
                onSelectionChange={(keys) =>
                  updateSettings(
                    "overtimePolicy.calculation",
                    Array.from(keys)[0]
                  )
                }
              >
                {calculationMethods.map((method) => (
                  <SelectItem key={method.key} value={method.key}>
                    {method.label}
                  </SelectItem>
                ))}
              </Select>

              <Input
                label="Maximum Overtime Per Day"
                type="number"
                min="0"
                max="12"
                value={settings.overtimePolicy?.maximumOvertimePerDay || 4}
                onChange={(e) =>
                  updateSettings(
                    "overtimePolicy.maximumOvertimePerDay",
                    parseInt(e.target.value)
                  )
                }
                endContent={<span className="text-default-400">hours</span>}
              />
            </div>
          )}
        </CardBody>
      </Card>

      {/* Overtime Rates */}
      {settings.overtimePolicy?.enabled && (
        <Card>
          <CardHeader className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            <h3 className="text-lg font-semibold">Overtime Rates</h3>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Normal Rate"
                type="number"
                min="0"
                step="0.1"
                value={settings.overtimePolicy?.rates?.normalRate || 1.0}
                onChange={(e) =>
                  updateSettings(
                    "overtimePolicy.rates.normalRate",
                    parseFloat(e.target.value)
                  )
                }
                startContent={<span className="text-default-400">×</span>}
                description="Normal hourly rate multiplier"
              />

              <Input
                label="Overtime Rate"
                type="number"
                min="0"
                step="0.1"
                value={settings.overtimePolicy?.rates?.overtimeRate || 1.5}
                onChange={(e) =>
                  updateSettings(
                    "overtimePolicy.rates.overtimeRate",
                    parseFloat(e.target.value)
                  )
                }
                startContent={<span className="text-default-400">×</span>}
                description="Overtime hourly rate multiplier"
              />

              <Input
                label="Holiday Rate"
                type="number"
                min="0"
                step="0.1"
                value={settings.overtimePolicy?.rates?.holidayRate || 2.0}
                onChange={(e) =>
                  updateSettings(
                    "overtimePolicy.rates.holidayRate",
                    parseFloat(e.target.value)
                  )
                }
                startContent={<span className="text-default-400">×</span>}
                description="Holiday hourly rate multiplier"
              />
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-blue-500" />
                <span className="font-medium text-blue-800">Rate Examples</span>
              </div>
              <div className="space-y-1 text-sm text-blue-700">
                <p>
                  • Normal hours: Base rate ×{" "}
                  {settings.overtimePolicy?.rates?.normalRate || 1.0}
                </p>
                <p>
                  • Overtime hours: Base rate ×{" "}
                  {settings.overtimePolicy?.rates?.overtimeRate || 1.5}
                </p>
                <p>
                  • Holiday hours: Base rate ×{" "}
                  {settings.overtimePolicy?.rates?.holidayRate || 2.0}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

export default OvertimeTab;
