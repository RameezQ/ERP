"use client";
import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Switch,
  Divider,
  Chip,
} from "@heroui/react";
import { Clock, Calendar } from "lucide-react";

const WorkingHoursTab = ({ settings, updateSettings }) => {
  const daysOfWeek = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
  ];

  return (
    <div className="space-y-6">
      {/* Standard Work Day */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Standard Work Day</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Check In Start"
              type="time"
              value={
                settings.workingHours?.standardWorkDay?.checkInStart || "09:00"
              }
              onChange={(e) =>
                updateSettings(
                  "workingHours.standardWorkDay.checkInStart",
                  e.target.value
                )
              }
            />
            <Input
              label="Start Time"
              type="time"
              value={
                settings.workingHours?.standardWorkDay?.startTime || "09:00"
              }
              onChange={(e) =>
                updateSettings(
                  "workingHours.standardWorkDay.startTime",
                  e.target.value
                )
              }
            />
            <Input
              label="End Time"
              type="time"
              value={settings.workingHours?.standardWorkDay?.endTime || "18:00"}
              onChange={(e) =>
                updateSettings(
                  "workingHours.standardWorkDay.endTime",
                  e.target.value
                )
              }
            />
            <Input
              label="Break Time (minutes)"
              type="number"
              value={settings.workingHours?.standardWorkDay?.breakTime || 60}
              onChange={(e) =>
                updateSettings(
                  "workingHours.standardWorkDay.breakTime",
                  parseInt(e.target.value)
                )
              }
            />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">Total Working Hours:</span>
              <Chip color="primary" variant="flat">
                {settings.workingHours?.standardWorkDay?.totalHours || 8} hours
              </Chip>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Flexible Hours */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">Flexible Hours</h3>
            </div>
            <Switch
              isSelected={
                settings.workingHours?.flexibleHours?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("workingHours.flexibleHours.enabled", value)
              }
            />
          </div>
        </CardHeader>
        {settings.workingHours?.flexibleHours?.enabled && (
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="font-medium">Core Hours</h4>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Start"
                    type="time"
                    size="sm"
                    value={
                      settings.workingHours?.flexibleHours?.coreHours
                        ?.startTime || "10:00"
                    }
                    onChange={(e) =>
                      updateSettings(
                        "workingHours.flexibleHours.coreHours.startTime",
                        e.target.value
                      )
                    }
                  />
                  <Input
                    label="End"
                    type="time"
                    size="sm"
                    value={
                      settings.workingHours?.flexibleHours?.coreHours
                        ?.endTime || "16:00"
                    }
                    onChange={(e) =>
                      updateSettings(
                        "workingHours.flexibleHours.coreHours.endTime",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium">Flexible Range</h4>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Earliest Start"
                    type="time"
                    size="sm"
                    value={
                      settings.workingHours?.flexibleHours?.earliestStartTime ||
                      "07:00"
                    }
                    onChange={(e) =>
                      updateSettings(
                        "workingHours.flexibleHours.earliestStartTime",
                        e.target.value
                      )
                    }
                  />
                  <Input
                    label="Latest End"
                    type="time"
                    size="sm"
                    value={
                      settings.workingHours?.flexibleHours?.latestEndTime ||
                      "20:00"
                    }
                    onChange={(e) =>
                      updateSettings(
                        "workingHours.flexibleHours.latestEndTime",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>
            </div>
          </CardBody>
        )}
      </Card>

      {/* Weekly Schedule */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold">Weekly Schedule</h3>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            {daysOfWeek.map((day) => (
              <div
                key={day.key}
                className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg"
              >
                <div className="w-24">
                  <span className="font-medium">{day.label}</span>
                </div>

                <Switch
                  size="sm"
                  isSelected={
                    settings.workingHours?.weeklySchedule?.[day.key]
                      ?.isWorkingDay || false
                  }
                  onValueChange={(value) =>
                    updateSettings(
                      `workingHours.weeklySchedule.${day.key}.isWorkingDay`,
                      value
                    )
                  }
                />

                {settings.workingHours?.weeklySchedule?.[day.key]
                  ?.isWorkingDay && (
                  <div className="flex gap-2 flex-1">
                    <Input
                      label="Start"
                      type="time"
                      size="sm"
                      className="w-32"
                      value={
                        settings.workingHours?.weeklySchedule?.[day.key]
                          ?.startTime || "09:00"
                      }
                      onChange={(e) =>
                        updateSettings(
                          `workingHours.weeklySchedule.${day.key}.startTime`,
                          e.target.value
                        )
                      }
                    />
                    <Input
                      label="End"
                      type="time"
                      size="sm"
                      className="w-32"
                      value={
                        settings.workingHours?.weeklySchedule?.[day.key]
                          ?.endTime || "18:00"
                      }
                      onChange={(e) =>
                        updateSettings(
                          `workingHours.weeklySchedule.${day.key}.endTime`,
                          e.target.value
                        )
                      }
                    />
                  </div>
                )}

                {!settings.workingHours?.weeklySchedule?.[day.key]
                  ?.isWorkingDay && (
                  <Chip color="default" variant="flat" size="sm">
                    Non-working day
                  </Chip>
                )}
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default WorkingHoursTab;
