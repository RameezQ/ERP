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
  Divider,
} from "@heroui/react";
import { Coffee, Plus, Trash2, Clock, Utensils } from "lucide-react";

const BreakPolicyTab = ({ settings, updateSettings }) => {
  const addTeaBreak = () => {
    const currentBreaks = settings.breakPolicy?.teaBreaks || [];
    const newBreak = {
      name: `Break ${currentBreaks.length + 1}`,
      startTime: "15:00",
      endTime: "15:15",
      duration: 15,
    };
    updateSettings("breakPolicy.teaBreaks", [...currentBreaks, newBreak]);
  };

  const removeTeaBreak = (index) => {
    const currentBreaks = settings.breakPolicy?.teaBreaks || [];
    const updatedBreaks = currentBreaks.filter((_, i) => i !== index);
    updateSettings("breakPolicy.teaBreaks", updatedBreaks);
  };

  const updateTeaBreak = (index, field, value) => {
    const currentBreaks = settings.breakPolicy?.teaBreaks || [];
    const updatedBreaks = [...currentBreaks];
    updatedBreaks[index] = { ...updatedBreaks[index], [field]: value };
    updateSettings("breakPolicy.teaBreaks", updatedBreaks);
  };

  return (
    <div className="space-y-6">
      {/* Lunch Break */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Utensils className="h-5 w-5 text-orange-500" />
          <h3 className="text-lg font-semibold">Lunch Break</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Mandatory Lunch Break</h4>
              <p className="text-sm text-gray-600">
                Require employees to take lunch break
              </p>
            </div>
            <Switch
              isSelected={settings.breakPolicy?.lunchBreak?.mandatory || false}
              onValueChange={(value) =>
                updateSettings("breakPolicy.lunchBreak.mandatory", value)
              }
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Start Time"
              type="time"
              value={settings.breakPolicy?.lunchBreak?.startTime || "13:00"}
              onChange={(e) =>
                updateSettings(
                  "breakPolicy.lunchBreak.startTime",
                  e.target.value
                )
              }
            />

            <Input
              label="End Time"
              type="time"
              value={settings.breakPolicy?.lunchBreak?.endTime || "14:00"}
              onChange={(e) =>
                updateSettings("breakPolicy.lunchBreak.endTime", e.target.value)
              }
            />

            <Input
              label="Duration"
              type="number"
              min="15"
              max="120"
              value={settings.breakPolicy?.lunchBreak?.duration || 60}
              onChange={(e) =>
                updateSettings(
                  "breakPolicy.lunchBreak.duration",
                  parseInt(e.target.value)
                )
              }
              endContent={<span className="text-default-400">min</span>}
            />
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">Lunch Break Summary:</span>
              <Chip color="primary" variant="flat">
                {settings.breakPolicy?.lunchBreak?.duration || 60} minutes
              </Chip>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {settings.breakPolicy?.lunchBreak?.startTime || "13:00"} -{" "}
              {settings.breakPolicy?.lunchBreak?.endTime || "14:00"}
            </p>
          </div>
        </CardBody>
      </Card>

      {/* Tea Breaks */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee className="h-5 w-5 text-brown-500" />
            <h3 className="text-lg font-semibold">Tea Breaks</h3>
          </div>
          <Button
            size="sm"
            color="primary"
            variant="flat"
            startContent={<Plus className="h-4 w-4" />}
            onPress={addTeaBreak}
          >
            Add Break
          </Button>
        </CardHeader>
        <CardBody className="space-y-4">
          {settings.breakPolicy?.teaBreaks?.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Coffee className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No tea breaks configured</p>
              <p className="text-sm">Click Add Break to create one</p>
            </div>
          )}

          {settings.breakPolicy?.teaBreaks?.map((breakItem, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium">Break {index + 1}</h4>
                <Button
                  size="sm"
                  color="danger"
                  variant="light"
                  isIconOnly
                  onPress={() => removeTeaBreak(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Input
                  label="Break Name"
                  value={breakItem.name || ""}
                  onChange={(e) =>
                    updateTeaBreak(index, "name", e.target.value)
                  }
                />

                <Input
                  label="Start Time"
                  type="time"
                  value={breakItem.startTime || ""}
                  onChange={(e) =>
                    updateTeaBreak(index, "startTime", e.target.value)
                  }
                />

                <Input
                  label="End Time"
                  type="time"
                  value={breakItem.endTime || ""}
                  onChange={(e) =>
                    updateTeaBreak(index, "endTime", e.target.value)
                  }
                />

                <Input
                  label="Duration"
                  type="number"
                  min="5"
                  max="60"
                  value={breakItem.duration || 15}
                  onChange={(e) =>
                    updateTeaBreak(index, "duration", parseInt(e.target.value))
                  }
                  endContent={<span className="text-default-400">min</span>}
                />
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Break Summary */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-blue-500" />
          <h3 className="text-lg font-semibold">Break Summary</h3>
        </CardHeader>
        <CardBody>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span>Total Break Time:</span>
              <Chip color="primary" variant="flat">
                {(settings.breakPolicy?.lunchBreak?.duration || 0) +
                  (settings.breakPolicy?.teaBreaks?.reduce(
                    (sum, b) => sum + (b.duration || 0),
                    0
                  ) || 0)}{" "}
                minutes
              </Chip>
            </div>

            <Divider />

            <div className="text-sm text-gray-600 space-y-1">
              <p>
                • Lunch: {settings.breakPolicy?.lunchBreak?.duration || 0}{" "}
                minutes
              </p>
              <p>
                • Tea breaks:{" "}
                {settings.breakPolicy?.teaBreaks?.reduce(
                  (sum, b) => sum + (b.duration || 0),
                  0
                ) || 0}{" "}
                minutes
              </p>
              <p>
                • Number of breaks:{" "}
                {(settings.breakPolicy?.teaBreaks?.length || 0) + 1}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default BreakPolicyTab;
