"use client";
import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Select,
  SelectItem,
  Switch,
  Chip,
  Divider,
} from "@heroui/react";
import { Settings, Globe, Calendar, Clock, Monitor } from "lucide-react";

const SystemTab = ({ settings, updateSettings }) => {
  const timezones = [
    { key: "Asia/Karachi", label: "Asia/Karachi (PKT)" },
    { key: "Asia/Dubai", label: "Asia/Dubai (GST)" },
    { key: "America/New_York", label: "America/New_York (EST)" },
    { key: "Europe/London", label: "Europe/London (GMT)" },
    { key: "Asia/Tokyo", label: "Asia/Tokyo (JST)" },
    { key: "Australia/Sydney", label: "Australia/Sydney (AEDT)" },
    { key: "UTC", label: "UTC (Coordinated Universal Time)" },
  ];

  const dateFormats = [
    { key: "DD/MM/YYYY", label: "DD/MM/YYYY (31/12/2025)" },
    { key: "MM/DD/YYYY", label: "MM/DD/YYYY (12/31/2025)" },
    { key: "YYYY-MM-DD", label: "YYYY-MM-DD (2025-12-31)" },
  ];

  const timeFormats = [
    { key: "12", label: "12 Hour (3:30 PM)" },
    { key: "24", label: "24 Hour (15:30)" },
  ];

  const weekStartOptions = [
    { key: "monday", label: "Monday" },
    { key: "sunday", label: "Sunday" },
  ];

  return (
    <div className="space-y-6">
      {/* Regional Settings */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Regional Settings</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Timezone"
              selectedKeys={[
                settings.systemSettings?.timezone || "Asia/Karachi",
              ]}
              onSelectionChange={(keys) =>
                updateSettings("systemSettings.timezone", Array.from(keys)[0])
              }
              description="Select your company's timezone"
            >
              {timezones.map((timezone) => (
                <SelectItem key={timezone.key} value={timezone.key}>
                  {timezone.label}
                </SelectItem>
              ))}
            </Select>

            <Select
              label="Week Starts On"
              selectedKeys={[settings.systemSettings?.weekStartsOn || "monday"]}
              onSelectionChange={(keys) =>
                updateSettings(
                  "systemSettings.weekStartsOn",
                  Array.from(keys)[0]
                )
              }
              description="First day of the week"
            >
              {weekStartOptions.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-blue-500" />
              <span className="font-medium text-blue-800">Current Time</span>
            </div>
            <p className="text-sm text-blue-700">
              {new Date().toLocaleString("en-US", {
                timeZone: settings.systemSettings?.timezone || "Asia/Karachi",
                dateStyle: "full",
                timeStyle: "medium",
              })}
            </p>
          </div>
        </CardBody>
      </Card>

      {/* Date & Time Format */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Date & Time Format</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Date Format"
              selectedKeys={[
                settings.systemSettings?.dateFormat || "DD/MM/YYYY",
              ]}
              onSelectionChange={(keys) =>
                updateSettings("systemSettings.dateFormat", Array.from(keys)[0])
              }
              description="How dates will be displayed"
            >
              {dateFormats.map((format) => (
                <SelectItem key={format.key} value={format.key}>
                  {format.label}
                </SelectItem>
              ))}
            </Select>

            <Select
              label="Time Format"
              selectedKeys={[settings.systemSettings?.timeFormat || "24"]}
              onSelectionChange={(keys) =>
                updateSettings("systemSettings.timeFormat", Array.from(keys)[0])
              }
              description="How time will be displayed"
            >
              {timeFormats.map((format) => (
                <SelectItem key={format.key} value={format.key}>
                  {format.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          {/* Preview */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Format Preview</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Date:</span>
                <span className="ml-2 font-mono">
                  {formatDatePreview(settings.systemSettings?.dateFormat)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Time:</span>
                <span className="ml-2 font-mono">
                  {formatTimePreview(settings.systemSettings?.timeFormat)}
                </span>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* System Preferences */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Monitor className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">System Preferences</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="space-y-4">
            {/* Auto Sync */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">Auto Sync with SmartIn</h4>
                <p className="text-sm text-gray-600">
                  Automatically sync attendance data every hour
                </p>
              </div>
              <Switch
                isSelected={settings.systemSettings?.autoSync?.enabled || false}
                onValueChange={(value) =>
                  updateSettings("systemSettings.autoSync.enabled", value)
                }
              />
            </div>

            {/* Email Notifications */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">Email Notifications</h4>
                <p className="text-sm text-gray-600">
                  Send system notifications via email
                </p>
              </div>
              <Switch
                isSelected={
                  settings.systemSettings?.emailNotifications?.enabled || true
                }
                onValueChange={(value) =>
                  updateSettings(
                    "systemSettings.emailNotifications.enabled",
                    value
                  )
                }
              />
            </div>

            {/* Data Retention */}
            <div className="space-y-2">
              <h4 className="font-medium">Data Retention Period</h4>
              <Select
                label="Keep attendance data for"
                selectedKeys={[
                  settings.systemSettings?.dataRetention?.months?.toString() ||
                    "12",
                ]}
                onSelectionChange={(keys) =>
                  updateSettings(
                    "systemSettings.dataRetention.months",
                    parseInt(Array.from(keys)[0])
                  )
                }
                description="How long to keep attendance records"
              >
                <SelectItem key="3" value="3">
                  3 Months
                </SelectItem>
                <SelectItem key="6" value="6">
                  6 Months
                </SelectItem>
                <SelectItem key="12" value="12">
                  1 Year
                </SelectItem>
                <SelectItem key="24" value="24">
                  2 Years
                </SelectItem>
                <SelectItem key="36" value="36">
                  3 Years
                </SelectItem>
                <SelectItem key="60" value="60">
                  5 Years
                </SelectItem>
                <SelectItem key="-1" value="-1">
                  Keep Forever
                </SelectItem>
              </Select>
            </div>

            {/* Backup Settings */}
            <div className="space-y-2">
              <h4 className="font-medium">Automatic Backup</h4>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm">Enable automatic daily backups</span>
                <Switch
                  size="sm"
                  isSelected={settings.systemSettings?.backup?.enabled || false}
                  onValueChange={(value) =>
                    updateSettings("systemSettings.backup.enabled", value)
                  }
                />
              </div>

              {settings.systemSettings?.backup?.enabled && (
                <Input
                  label="Backup Time"
                  type="time"
                  value={settings.systemSettings?.backup?.time || "02:00"}
                  onChange={(e) =>
                    updateSettings("systemSettings.backup.time", e.target.value)
                  }
                  description="Daily backup time"
                />
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Security Settings</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="space-y-4">
            {/* Session Timeout */}
            <div className="space-y-2">
              <h4 className="font-medium">Session Timeout</h4>
              <Select
                label="Automatic logout after"
                selectedKeys={[
                  settings.systemSettings?.security?.sessionTimeout?.toString() ||
                    "480",
                ]}
                onSelectionChange={(keys) =>
                  updateSettings(
                    "systemSettings.security.sessionTimeout",
                    parseInt(Array.from(keys)[0])
                  )
                }
                description="Minutes of inactivity before auto logout"
              >
                <SelectItem key="60" value="60">
                  1 Hour
                </SelectItem>
                <SelectItem key="120" value="120">
                  2 Hours
                </SelectItem>
                <SelectItem key="240" value="240">
                  4 Hours
                </SelectItem>
                <SelectItem key="480" value="480">
                  8 Hours
                </SelectItem>
                <SelectItem key="720" value="720">
                  12 Hours
                </SelectItem>
                <SelectItem key="-1" value="-1">
                  Never
                </SelectItem>
              </Select>
            </div>

            {/* Two Factor Authentication */}
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
              <div>
                <h4 className="font-medium">Two-Factor Authentication</h4>
                <p className="text-sm text-yellow-700">
                  Require 2FA for admin users (Recommended)
                </p>
              </div>
              <Switch
                isSelected={
                  settings.systemSettings?.security?.twoFactorAuth || false
                }
                onValueChange={(value) =>
                  updateSettings("systemSettings.security.twoFactorAuth", value)
                }
              />
            </div>

            {/* IP Restrictions */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium">IP Address Restrictions</h4>
                <p className="text-sm text-gray-600">
                  Restrict access to specific IP addresses
                </p>
              </div>
              <Switch
                isSelected={
                  settings.systemSettings?.security?.ipRestrictions?.enabled ||
                  false
                }
                onValueChange={(value) =>
                  updateSettings(
                    "systemSettings.security.ipRestrictions.enabled",
                    value
                  )
                }
              />
            </div>
          </div>
        </CardBody>
      </Card>

      {/* System Information */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold">System Information</h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">System Version:</span>
                <Chip size="sm" variant="flat">
                  v2.1.0
                </Chip>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Last Updated:</span>
                <span className="text-sm">
                  {settings.updatedAt
                    ? new Date(settings.updatedAt).toLocaleDateString()
                    : "Never"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Database Status:</span>
                <Chip size="sm" color="success" variant="flat">
                  Connected
                </Chip>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">SmartIn Integration:</span>
                <Chip size="sm" color="success" variant="flat">
                  Active
                </Chip>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Employees:</span>
                <span className="text-sm">245</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Settings:</span>
                <Chip size="sm" color="primary" variant="flat">
                  {settings.isActive ? "Enabled" : "Disabled"}
                </Chip>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

// Helper functions for format preview
const formatDatePreview = (format) => {
  const now = new Date();
  switch (format) {
    case "DD/MM/YYYY":
      return now.toLocaleDateString("en-GB");
    case "MM/DD/YYYY":
      return now.toLocaleDateString("en-US");
    case "YYYY-MM-DD":
      return now.toISOString().split("T")[0];
    default:
      return now.toLocaleDateString("en-GB");
  }
};

const formatTimePreview = (format) => {
  const now = new Date();
  if (format === "12") {
    return now.toLocaleTimeString("en-US", {
      hour12: true,
      hour: "numeric",
      minute: "2-digit",
    });
  } else {
    return now.toLocaleTimeString("en-GB", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });
  }
};

export default SystemTab;
