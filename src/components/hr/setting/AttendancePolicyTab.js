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
} from "@heroui/react";
import { Users, Clock, AlertTriangle, CheckCircle } from "lucide-react";

const AttendancePolicyTab = ({ settings, updateSettings }) => {
  const penaltyOptions = [
    { key: "warning", label: "Warning Only" },
    { key: "halfDay", label: "Half Day" },
    { key: "absent", label: "Mark as Absent" },
    { key: "deduction", label: "Salary Deduction" },
  ];

  return (
    <div className="space-y-6">
      {/* Grace Time */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-green-500" />
          <h3 className="text-lg font-semibold">Grace Time Policy</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Grace Time</h4>
              <p className="text-sm text-gray-600">
                Allow employees to arrive late without penalty
              </p>
            </div>
            <Switch
              isSelected={
                settings.attendancePolicy?.graceTime?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("attendancePolicy.graceTime.enabled", value)
              }
            />
          </div>

          {settings.attendancePolicy?.graceTime?.enabled && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <Input
                label="Grace Period (minutes)"
                type="number"
                min="0"
                max="60"
                value={settings.attendancePolicy?.graceTime?.minutes || 15}
                onChange={(e) =>
                  updateSettings(
                    "attendancePolicy.graceTime.minutes",
                    parseInt(e.target.value)
                  )
                }
                description="Employees can arrive up to this many minutes late without penalty"
              />
            </div>
          )}
        </CardBody>
      </Card>

      {/* Late Arrival Policy */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-500" />
          <h3 className="text-lg font-semibold">Late Arrival Policy</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <Select
            label="Action After Grace Period"
            selectedKeys={[
              settings.attendancePolicy?.lateArrival?.afterGracePeriod ||
                "warning",
            ]}
            onSelectionChange={(keys) =>
              updateSettings(
                "attendancePolicy.lateArrival.afterGracePeriod",
                Array.from(keys)[0]
              )
            }
          >
            {penaltyOptions.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.label}
              </SelectItem>
            ))}
          </Select>

          {settings.attendancePolicy?.lateArrival?.afterGracePeriod ===
            "deduction" && (
            <>
              <Select
                label="Deduction Type"
                selectedKeys={[
                  settings.attendancePolicy?.lateArrival?.deductionType ||
                    "perMinute",
                ]}
                onSelectionChange={(keys) =>
                  updateSettings(
                    "attendancePolicy.lateArrival.deductionType",
                    Array.from(keys)[0]
                  )
                }
              >
                <SelectItem key="perMinute" value="perMinute">
                  Per Minute
                </SelectItem>
                <SelectItem key="halfDay" value="halfDay">
                  Half Day Deduction
                </SelectItem>
                <SelectItem key="fullDay" value="fullDay">
                  Full Day Deduction
                </SelectItem>
              </Select>
              {(!settings.attendancePolicy?.lateArrival?.deductionType ||
                settings.attendancePolicy?.lateArrival?.deductionType ===
                  "perMinute") && (
                <Input
                  label="Deduction Per Minute (amount)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={
                    settings.attendancePolicy?.lateArrival
                      ?.deductionPerMinute || 0
                  }
                  onChange={(e) =>
                    updateSettings(
                      "attendancePolicy.lateArrival.deductionPerMinute",
                      parseFloat(e.target.value)
                    )
                  }
                  startContent={<span className="text-default-400">$</span>}
                />
              )}
              <Input
                label="Days Late Before Deduction"
                type="number"
                min="0"
                step="1"
                value={
                  settings.attendancePolicy?.lateArrival
                    ?.daysLateForDeduction || 0
                }
                onChange={(e) =>
                  updateSettings(
                    "attendancePolicy.lateArrival.daysLateForDeduction",
                    parseInt(e.target.value)
                  )
                }
                description="Number of late arrivals before deduction applies"
              />
            </>
          )}
        </CardBody>
      </Card>

      {/* Early Departure Policy */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-500" />
          <h3 className="text-lg font-semibold">Early Departure Policy</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <Input
            label="Allowed Early Departure (minutes)"
            type="number"
            min="0"
            value={
              settings.attendancePolicy?.earlyDeparture?.allowedMinutes || 10
            }
            onChange={(e) =>
              updateSettings(
                "attendancePolicy.earlyDeparture.allowedMinutes",
                parseInt(e.target.value)
              )
            }
            description="Minutes employees can leave early without penalty"
          />

          <Select
            label="Penalty After Allowed Time"
            selectedKeys={[
              settings.attendancePolicy?.earlyDeparture?.penaltyAfterAllowed ||
                "warning",
            ]}
            onSelectionChange={(keys) =>
              updateSettings(
                "attendancePolicy.earlyDeparture.penaltyAfterAllowed",
                Array.from(keys)[0]
              )
            }
          >
            <SelectItem key="warning" value="warning">
              Warning Only
            </SelectItem>
            <SelectItem key="halfDay" value="halfDay">
              Half Day
            </SelectItem>
            <SelectItem key="deduction" value="deduction">
              Salary Deduction
            </SelectItem>
          </Select>
        </CardBody>
      </Card>

      {/* Working Hours Requirements */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <h3 className="text-lg font-semibold">Working Hours Requirements</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <Input
            label="Minimum Working Hours Per Day"
            type="number"
            min="1"
            max="24"
            step="0.5"
            value={settings.attendancePolicy?.minimumWorkingHours || 7.5}
            onChange={(e) =>
              updateSettings(
                "attendancePolicy.minimumWorkingHours",
                parseFloat(e.target.value)
              )
            }
            endContent={<span className="text-default-400">hours</span>}
          />

          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="font-medium text-blue-800">Auto Checkout</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-blue-700">
                Automatically checkout employees at specified time
              </span>
              <Switch
                size="sm"
                isSelected={
                  settings.attendancePolicy?.autoCheckout?.enabled || false
                }
                onValueChange={(value) =>
                  updateSettings("attendancePolicy.autoCheckout.enabled", value)
                }
              />
            </div>
            {settings.attendancePolicy?.autoCheckout?.enabled && (
              <Input
                label="Auto Checkout Time"
                type="time"
                size="sm"
                value={settings.attendancePolicy?.autoCheckout?.time || "20:00"}
                onChange={(e) =>
                  updateSettings(
                    "attendancePolicy.autoCheckout.time",
                    e.target.value
                  )
                }
              />
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default AttendancePolicyTab;
