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
  Textarea,
} from "@heroui/react";
import {
  Bell,
  Mail,
  AlertTriangle,
  Clock,
  Users,
  Plus,
  Trash2,
} from "lucide-react";

const NotificationsTab = ({ settings, updateSettings }) => {
  const addEmailRecipient = (type) => {
    const email = prompt("Enter email address:");
    if (email && email.includes("@")) {
      const currentRecipients =
        settings.notifications?.[type]?.recipients || [];
      updateSettings(`notifications.${type}.recipients`, [
        ...currentRecipients,
        email,
      ]);
    }
  };

  const removeEmailRecipient = (type, index) => {
    const currentRecipients = settings.notifications?.[type]?.recipients || [];
    const updatedRecipients = currentRecipients.filter((_, i) => i !== index);
    updateSettings(`notifications.${type}.recipients`, updatedRecipients);
  };

  return (
    <div className="space-y-6">
      {/* Late Arrival Alerts */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-orange-500" />
          <h3 className="text-lg font-semibold">Late Arrival Alerts</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Late Arrival Notifications</h4>
              <p className="text-sm text-gray-600">
                Send alerts when employees arrive late
              </p>
            </div>
            <Switch
              isSelected={
                settings.notifications?.lateArrivalAlert?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("notifications.lateArrivalAlert.enabled", value)
              }
            />
          </div>

          {settings.notifications?.lateArrivalAlert?.enabled && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Email Recipients</h4>
                <Button
                  size="sm"
                  variant="flat"
                  startContent={<Plus className="h-4 w-4" />}
                  onPress={() => addEmailRecipient("lateArrivalAlert")}
                >
                  Add Email
                </Button>
              </div>

              <div className="space-y-2">
                {settings.notifications?.lateArrivalAlert?.recipients?.map(
                  (email, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded"
                    >
                      <span className="text-sm">{email}</span>
                      <Button
                        size="sm"
                        color="danger"
                        variant="light"
                        isIconOnly
                        onPress={() =>
                          removeEmailRecipient("lateArrivalAlert", index)
                        }
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Absentee Alerts */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Users className="h-5 w-5 text-red-500" />
          <h3 className="text-lg font-semibold">Absentee Alerts</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Absentee Notifications</h4>
              <p className="text-sm text-gray-600">
                Send alerts when employees are absent
              </p>
            </div>
            <Switch
              isSelected={
                settings.notifications?.absenteeAlert?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("notifications.absenteeAlert.enabled", value)
              }
            />
          </div>

          {settings.notifications?.absenteeAlert?.enabled && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Email Recipients</h4>
                <Button
                  size="sm"
                  variant="flat"
                  startContent={<Plus className="h-4 w-4" />}
                  onPress={() => addEmailRecipient("absenteeAlert")}
                >
                  Add Email
                </Button>
              </div>

              <div className="space-y-2">
                {settings.notifications?.absenteeAlert?.recipients?.map(
                  (email, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded"
                    >
                      <span className="text-sm">{email}</span>
                      <Button
                        size="sm"
                        color="danger"
                        variant="light"
                        isIconOnly
                        onPress={() =>
                          removeEmailRecipient("absenteeAlert", index)
                        }
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Overtime Alerts */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-yellow-500" />
          <h3 className="text-lg font-semibold">Overtime Alerts</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Overtime Notifications</h4>
              <p className="text-sm text-gray-600">
                Send alerts when employees work overtime
              </p>
            </div>
            <Switch
              isSelected={
                settings.notifications?.overtimeAlert?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("notifications.overtimeAlert.enabled", value)
              }
            />
          </div>

          {settings.notifications?.overtimeAlert?.enabled && (
            <div className="space-y-4">
              <Input
                label="Overtime Threshold (hours)"
                type="number"
                min="0.5"
                max="8"
                step="0.5"
                value={
                  settings.notifications?.overtimeAlert?.thresholdHours || 2
                }
                onChange={(e) =>
                  updateSettings(
                    "notifications.overtimeAlert.thresholdHours",
                    parseFloat(e.target.value)
                  )
                }
                description="Send alert when overtime exceeds this threshold"
              />

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">Email Recipients</h4>
                  <Button
                    size="sm"
                    variant="flat"
                    startContent={<Plus className="h-4 w-4" />}
                    onPress={() => addEmailRecipient("overtimeAlert")}
                  >
                    Add Email
                  </Button>
                </div>

                <div className="space-y-2">
                  {settings.notifications?.overtimeAlert?.recipients?.map(
                    (email, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-gray-50 rounded"
                      >
                        <span className="text-sm">{email}</span>
                        <Button
                          size="sm"
                          color="danger"
                          variant="light"
                          isIconOnly
                          onPress={() =>
                            removeEmailRecipient("overtimeAlert", index)
                          }
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Notification Summary */}
      <Card>
        <CardHeader>
          <h4 className="font-semibold">Notification Summary</h4>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium">Active Alerts:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {settings.notifications?.lateArrivalAlert?.enabled && (
                  <Chip size="sm" color="warning" variant="flat">
                    Late Arrival
                  </Chip>
                )}
                {settings.notifications?.absenteeAlert?.enabled && (
                  <Chip size="sm" color="danger" variant="flat">
                    Absentee
                  </Chip>
                )}
                {settings.notifications?.overtimeAlert?.enabled && (
                  <Chip size="sm" color="primary" variant="flat">
                    Overtime
                  </Chip>
                )}
              </div>
            </div>

            <div>
              <span className="font-medium">Total Recipients:</span>
              <p className="text-gray-600">
                {
                  [
                    ...(settings.notifications?.lateArrivalAlert?.recipients ||
                      []),
                    ...(settings.notifications?.absenteeAlert?.recipients ||
                      []),
                    ...(settings.notifications?.overtimeAlert?.recipients ||
                      []),
                  ].filter((email, index, arr) => arr.indexOf(email) === index)
                    .length
                }
              </p>
            </div>

            <div>
              <span className="font-medium">Overtime Threshold:</span>
              <p className="text-gray-600">
                {settings.notifications?.overtimeAlert?.thresholdHours || 2}{" "}
                hours
              </p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default NotificationsTab;
