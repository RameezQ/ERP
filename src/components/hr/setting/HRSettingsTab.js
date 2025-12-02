// src/components/hr/HRSettingsTab.js
"use client";
import React, { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Tabs,
  Tab,
  Switch,
  Select,
  SelectItem,
  Input,
} from "@heroui/react";
import { Settings, Mail, Users, Bell, Calendar } from "lucide-react";
import ShiftsTab from "./ShiftsTab";
import EmailServiceManager from "../settings/EmailServiceManager";

const HRSettingsTab = ({ settings, updateSettings }) => {
  const [activeTab, setActiveTab] = useState("shifts");

  const tabs = [
    {
      key: "shifts",
      title: "Shifts",
      icon: <Calendar className="h-4 w-4" />,
      description: "Configure work shifts and schedules",
    },
    {
      key: "email-services",
      title: "Email Services",
      icon: <Mail className="h-4 w-4" />,
      description: "Configure email service providers",
    },
    {
      key: "notifications",
      title: "Notifications",
      icon: <Bell className="h-4 w-4" />,
      description: "Configure notification settings",
    },
    {
      key: "general",
      title: "General",
      icon: <Settings className="h-4 w-4" />,
      description: "General HR settings",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold mb-2">HR Settings</h2>
        <p className="text-gray-600">
          Configure HR settings, email services, and notifications for your
          organization
        </p>
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {tabs.map((tab) => (
          <Card
            key={tab.key}
            className={`cursor-pointer transition-all hover:shadow-md ${
              activeTab === tab.key ? "border-primary bg-primary-50" : ""
            }`}
            onPress={() => setActiveTab(tab.key)}
            isPressable
          >
            <CardBody className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    activeTab === tab.key
                      ? "bg-primary text-white"
                      : "bg-gray-100"
                  }`}
                >
                  {tab.icon}
                </div>
                <div>
                  <h3 className="font-medium">{tab.title}</h3>
                  <p className="text-sm text-gray-600">{tab.description}</p>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Content */}
      <Card>
        <CardBody className="p-6">
          {activeTab === "shifts" && (
            <ShiftsTab settings={settings} updateSettings={updateSettings} />
          )}

          {activeTab === "email-services" && (
            <EmailServiceManager
              settings={settings}
              updateSettings={updateSettings}
            />
          )}

          {activeTab === "notifications" && (
            <NotificationSettings
              settings={settings}
              updateSettings={updateSettings}
            />
          )}

          {activeTab === "general" && (
            <GeneralSettings
              settings={settings}
              updateSettings={updateSettings}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
};

// Notification Settings Component
const NotificationSettings = ({ settings, updateSettings }) => {
  const updateNotificationSetting = (type, field, value) => {
    const currentNotifications = settings.notifications || {};
    const updatedNotifications = {
      ...currentNotifications,
      [type]: {
        ...currentNotifications[type],
        [field]: value,
      },
    };
    updateSettings("notifications", updatedNotifications);
  };

  const notificationTypes = [
    {
      key: "lateArrivalAlert",
      label: "Late Arrival Alerts",
      description: "Send alerts when employees arrive late",
      icon: "⏰",
    },
    {
      key: "absenteeAlert",
      label: "Absentee Alerts",
      description: "Send alerts for employee absences",
      icon: "❌",
    },
    {
      key: "overtimeAlert",
      label: "Overtime Alerts",
      description: "Send alerts when employees work overtime",
      icon: "⏳",
    },
    {
      key: "leaveRequest",
      label: "Leave Request Notifications",
      description: "Notify managers of leave requests",
      icon: "📝",
    },
    {
      key: "employeeCreated",
      label: "New Employee Notifications",
      description: "Notify HR when new employees are added",
      icon: "👤",
    },
  ];

  const availableEmailServices = settings.emailServices || [];
  const defaultService = availableEmailServices.find((s) => s.isDefault);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Notification Settings</h3>
        <p className="text-gray-600">
          Configure when and how to send notifications
        </p>
      </div>

      <div className="space-y-6">
        {notificationTypes.map((type) => {
          const currentSetting = settings.notifications?.[type.key] || {};

          return (
            <Card key={type.key}>
              <CardHeader className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{type.icon}</span>
                  <div>
                    <h4 className="font-medium">{type.label}</h4>
                    <p className="text-sm text-gray-600">{type.description}</p>
                  </div>
                </div>

                <Switch
                  isSelected={currentSetting.enabled !== false}
                  onValueChange={(value) =>
                    updateNotificationSetting(type.key, "enabled", value)
                  }
                />
              </CardHeader>

              {currentSetting.enabled !== false && (
                <CardBody className="pt-0 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select
                      label="Email Service"
                      selectedKeys={[
                        currentSetting.emailServiceId ||
                          defaultService?.id ||
                          "",
                      ]}
                      onSelectionChange={(keys) =>
                        updateNotificationSetting(
                          type.key,
                          "emailServiceId",
                          Array.from(keys)[0]
                        )
                      }
                      placeholder="Select email service"
                    >
                      {availableEmailServices.map((service) => (
                        <SelectItem key={service.id} value={service.id}>
                          {service.serviceName}{" "}
                          {service.isDefault ? "(Default)" : ""}
                        </SelectItem>
                      ))}
                    </Select>

                    <Input
                      label="Recipients"
                      value={(currentSetting.recipients || []).join(", ")}
                      onChange={(e) =>
                        updateNotificationSetting(
                          type.key,
                          "recipients",
                          e.target.value
                            .split(",")
                            .map((email) => email.trim())
                            .filter(Boolean)
                        )
                      }
                      placeholder="admin@company.com, hr@company.com"
                      description="Comma-separated email addresses"
                    />
                  </div>

                  {type.key === "overtimeAlert" && (
                    <Input
                      label="Threshold Hours"
                      type="number"
                      min="1"
                      max="12"
                      value={currentSetting.thresholdHours || 2}
                      onChange={(e) =>
                        updateNotificationSetting(
                          type.key,
                          "thresholdHours",
                          parseInt(e.target.value)
                        )
                      }
                      endContent={
                        <span className="text-default-400">hours</span>
                      }
                    />
                  )}
                </CardBody>
              )}
            </Card>
          );
        })}
      </div>

      {availableEmailServices.length === 0 && (
        <Card className="border-warning">
          <CardBody className="text-center py-6">
            <Mail className="h-12 w-12 text-warning mx-auto mb-4" />
            <h4 className="font-medium text-warning mb-2">
              No Email Services Configured
            </h4>
            <p className="text-gray-600">
              Configure at least one email service to enable notifications
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

// General Settings Component
const GeneralSettings = ({ settings, updateSettings }) => {
  const updateGeneralSetting = (field, value) => {
    const currentGeneral = settings.general || {};
    updateSettings("general", { ...currentGeneral, [field]: value });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">General Settings</h3>
        <p className="text-gray-600">Configure general HR system settings</p>
      </div>

      <div className="space-y-6">
        {/* System Settings */}
        <Card>
          <CardHeader>
            <h4 className="font-medium">System Settings</h4>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Timezone"
                selectedKeys={[settings.general?.timezone || "Asia/Karachi"]}
                onSelectionChange={(keys) =>
                  updateGeneralSetting("timezone", Array.from(keys)[0])
                }
              >
                <SelectItem key="Asia/Karachi" value="Asia/Karachi">
                  Asia/Karachi (PKT)
                </SelectItem>
                <SelectItem key="UTC" value="UTC">
                  UTC
                </SelectItem>
                <SelectItem key="America/New_York" value="America/New_York">
                  America/New_York (EST)
                </SelectItem>
                <SelectItem key="Europe/London" value="Europe/London">
                  Europe/London (GMT)
                </SelectItem>
              </Select>

              <Select
                label="Date Format"
                selectedKeys={[settings.general?.dateFormat || "DD/MM/YYYY"]}
                onSelectionChange={(keys) =>
                  updateGeneralSetting("dateFormat", Array.from(keys)[0])
                }
              >
                <SelectItem key="DD/MM/YYYY" value="DD/MM/YYYY">
                  DD/MM/YYYY
                </SelectItem>
                <SelectItem key="MM/DD/YYYY" value="MM/DD/YYYY">
                  MM/DD/YYYY
                </SelectItem>
                <SelectItem key="YYYY-MM-DD" value="YYYY-MM-DD">
                  YYYY-MM-DD
                </SelectItem>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Time Format"
                selectedKeys={[settings.general?.timeFormat || "24"]}
                onSelectionChange={(keys) =>
                  updateGeneralSetting("timeFormat", Array.from(keys)[0])
                }
              >
                <SelectItem key="12" value="12">
                  12 Hour (AM/PM)
                </SelectItem>
                <SelectItem key="24" value="24">
                  24 Hour
                </SelectItem>
              </Select>

              <Select
                label="Week Starts On"
                selectedKeys={[settings.general?.weekStartsOn || "monday"]}
                onSelectionChange={(keys) =>
                  updateGeneralSetting("weekStartsOn", Array.from(keys)[0])
                }
              >
                <SelectItem key="monday" value="monday">
                  Monday
                </SelectItem>
                <SelectItem key="sunday" value="sunday">
                  Sunday
                </SelectItem>
              </Select>
            </div>
          </CardBody>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <h4 className="font-medium">Security & Privacy</h4>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Data Retention</p>
                <p className="text-sm text-gray-600">
                  Automatically delete old records after specified period
                </p>
              </div>
              <Switch
                isSelected={settings.general?.dataRetention?.enabled || false}
                onValueChange={(value) =>
                  updateGeneralSetting("dataRetention", {
                    ...settings.general?.dataRetention,
                    enabled: value,
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Audit Logging</p>
                <p className="text-sm text-gray-600">
                  Log all system activities for compliance
                </p>
              </div>
              <Switch
                isSelected={settings.general?.auditLogging !== false}
                onValueChange={(value) =>
                  updateGeneralSetting("auditLogging", value)
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Two-Factor Authentication</p>
                <p className="text-sm text-gray-600">
                  Require 2FA for admin users
                </p>
              </div>
              <Switch
                isSelected={settings.general?.requireTwoFactor || false}
                onValueChange={(value) =>
                  updateGeneralSetting("requireTwoFactor", value)
                }
              />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default HRSettingsTab;
