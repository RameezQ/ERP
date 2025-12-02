"use client";
import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Switch,
  Button,
  Chip,
  Select,
  SelectItem,
  CheckboxGroup,
  Checkbox,
} from "@heroui/react";
import { Calendar, Plus, Trash2, Edit, Star, Clock } from "lucide-react";
import { shiftTypes } from "@/utils/Enums";

const ShiftsTab = ({ settings, updateSettings }) => {
  const daysOfWeek = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
  ];

  const addShift = () => {
    const currentShifts = settings.shifts || [];
    const newShift = {
      shiftName: `Shift ${currentShifts.length + 1}`,
      shiftType: "morning",
      startTime: "09:00",
      endTime: "18:00",
      bufferTime: 30,
      isDefault: currentShifts.length === 0,
      workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
    };
    updateSettings("shifts", [...currentShifts, newShift]);
  };

  const removeShift = (index) => {
    const currentShifts = settings.shifts || [];
    const updatedShifts = currentShifts.filter((_, i) => i !== index);

    // If we removed the default shift, make the first remaining shift default
    if (currentShifts[index]?.isDefault && updatedShifts.length > 0) {
      updatedShifts[0].isDefault = true;
    }

    updateSettings("shifts", updatedShifts);
  };

  const updateShift = (index, field, value) => {
    const currentShifts = settings.shifts || [];
    const updatedShifts = [...currentShifts];

    // If setting as default, remove default from all other shifts
    if (field === "isDefault" && value) {
      updatedShifts.forEach((shift, i) => {
        if (i !== index) shift.isDefault = false;
      });
    }

    updatedShifts[index] = { ...updatedShifts[index], [field]: value };
    updateSettings("shifts", updatedShifts);
  };

  const calculateShiftDuration = (startTime, endTime) => {
    if (!startTime || !endTime) return 0;
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    let diff = (end - start) / (1000 * 60 * 60); // hours

    // Handle overnight shifts
    if (diff < 0) diff += 24;

    return diff;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Shift Management</h3>
          <p className="text-sm text-gray-600">
            Configure different work shifts for your organization
          </p>
        </div>
        <Button
          color="primary"
          startContent={<Plus className="h-4 w-4" />}
          onPress={addShift}
        >
          Add Shift
        </Button>
      </div>

      {/* Shifts List */}
      <div className="space-y-4">
        {settings.shifts?.length === 0 && (
          <Card>
            <CardBody className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="font-medium mb-2">No Shifts Configured</h4>
              <p className="text-gray-600 mb-4">
                Create your first shift to get started
              </p>
              <Button color="primary" onPress={addShift}>
                Create First Shift
              </Button>
            </CardBody>
          </Card>
        )}

        {settings.shifts?.map((shift, index) => (
          <Card key={index} className={shift.isDefault ? "border-primary" : ""}>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {shift.isDefault && (
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                )}
                <h4 className="font-semibold">{shift.shiftName}</h4>
                <Chip
                  size="sm"
                  color={
                    shift.shiftType === "morning"
                      ? "success"
                      : shift.shiftType === "evening"
                      ? "warning"
                      : shift.shiftType === "night"
                      ? "secondary"
                      : "primary"
                  }
                  variant="flat"
                >
                  {shift.shiftType}
                </Chip>
                {shift.isDefault && (
                  <Chip size="sm" color="primary" variant="flat">
                    Default
                  </Chip>
                )}
              </div>

              <Button
                size="sm"
                color="danger"
                variant="light"
                isIconOnly
                onPress={() => removeShift(index)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardBody className="space-y-4">
              {/* Basic Shift Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Shift Name"
                  value={shift.shiftName || ""}
                  onChange={(e) =>
                    updateShift(index, "shiftName", e.target.value)
                  }
                />

                <Select
                  label="Shift Type"
                  selectedKeys={[shift.shiftType || "morning"]}
                  onSelectionChange={(keys) =>
                    updateShift(index, "shiftType", Array.from(keys)[0])
                  }
                >
                  {shiftTypes.map((type) => (
                    <SelectItem key={type.key} value={type.key}>
                      {type.label}
                    </SelectItem>
                  ))}
                </Select>
              </div>

              {/* Timing */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label="Start Time"
                  type="time"
                  value={shift.startTime || ""}
                  onChange={(e) =>
                    updateShift(index, "startTime", e.target.value)
                  }
                />

                <Input
                  label="End Time"
                  type="time"
                  value={shift.endTime || ""}
                  onChange={(e) =>
                    updateShift(index, "endTime", e.target.value)
                  }
                />

                <Input
                  label="Buffer Time"
                  type="number"
                  min="0"
                  max="120"
                  value={shift.bufferTime || 30}
                  onChange={(e) =>
                    updateShift(index, "bufferTime", parseInt(e.target.value))
                  }
                  endContent={<span className="text-default-400">min</span>}
                  description="Grace time for check-in/out"
                />
              </div>

              {/* Working Days */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Working Days
                </label>
                <CheckboxGroup
                  orientation="horizontal"
                  value={shift.workingDays || []}
                  onChange={(value) => updateShift(index, "workingDays", value)}
                >
                  {daysOfWeek.map((day) => (
                    <Checkbox key={day.key} value={day.key}>
                      {day.label}
                    </Checkbox>
                  ))}
                </CheckboxGroup>
              </div>

              {/* Shift Controls */}
              <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-4">
                  <Switch
                    size="sm"
                    isSelected={shift.isDefault || false}
                    onValueChange={(value) =>
                      updateShift(index, "isDefault", value)
                    }
                  >
                    Set as Default Shift
                  </Switch>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="text-sm font-medium">
                    {calculateShiftDuration(
                      shift.startTime,
                      shift.endTime
                    ).toFixed(1)}{" "}
                    hours
                  </span>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Shift Summary */}
      {settings.shifts?.length > 0 && (
        <Card>
          <CardHeader>
            <h4 className="font-semibold">Shift Summary</h4>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium">Total Shifts:</span>
                <p className="text-gray-600">{settings.shifts?.length || 0}</p>
              </div>

              <div>
                <span className="font-medium">Default Shift:</span>
                <p className="text-gray-600">
                  {settings.shifts?.find((s) => s.isDefault)?.shiftName ||
                    "None"}
                </p>
              </div>

              <div>
                <span className="font-medium">Shift Types:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {[...new Set(settings.shifts?.map((s) => s.shiftType))].map(
                    (type) => (
                      <Chip key={type} size="sm" variant="flat" color="default">
                        {type}
                      </Chip>
                    )
                  )}
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

export default ShiftsTab;
