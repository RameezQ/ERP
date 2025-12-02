"use client";

/**
 * Notification Preferences Settings Page
 *
 * This page allows administrators to configure system-wide notification preferences
 * including category-specific settings, quiet hours, email/SMS settings, and delivery methods.
 *
 * Features:
 * - Category-based notification control (tasks, reports, leave, attendance, general)
 * - Quiet hours configuration to suppress notifications during specified times
 * - Email and SMS global enable/disable controls
 * - Frequency settings for digest notifications
 * - Real-time validation and error handling
 */

import React, { useState, useEffect } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import {
  Card,
  CardHeader,
  CardBody,
  Button,
  Switch,
  Select,
  SelectItem,
  Input,
  Divider,
  Chip,
  Spinner,
  Tabs,
  Tab,
} from "@heroui/react";
import {
  Bell,
  Mail,
  MessageSquare,
  Clock,
  Save,
  Settings2,
  AlertCircle,
  CheckCircle2,
  Zap,
  Users,
  FileText,
  Calendar,
  UserCheck,
  Info,
  MessageCircle,
  BadgeDollarSign,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";
import { useApi } from "@/hooks/useApi";

// Notification method options with icons and descriptions
const NOTIFICATION_METHODS = [
  {
    value: "in_app",
    label: "In-App",
    icon: Bell,
    description: "Receive notifications within the application",
    color: "primary",
  },
  {
    value: "email",
    label: "Email",
    icon: Mail,
    description: "Get notified via email",
    color: "success",
  },
  {
    value: "sms",
    label: "SMS",
    icon: MessageSquare,
    description: "Receive text messages",
    color: "warning",
  },
  {
    value: "none",
    label: "None",
    icon: AlertCircle,
    description: "Disable notifications",
    color: "danger",
  },
];

// Categories with icons and descriptions
const CATEGORIES = [
  {
    key: "tasks",
    label: "Tasks",
    icon: CheckCircle2,
    description: "Task assignments, updates, and completions",
    color: "bg-blue-500",
  },
  {
    key: "requests",
    label: "Requests",
    icon: Users,
    description: "Requests and approvals",
    color: "bg-indigo-500",
  },
  {
    key: "comments",
    label: "Comments",
    icon: MessageCircle,
    description: "Comments on tasks and discussions",
    color: "bg-indigo-500",
  },
  {
    key: "reports",
    label: "Reports",
    icon: FileText,
    description: "Report submissions and responses",
    color: "bg-purple-500",
  },
  {
    key: "leave",
    label: "Leave",
    icon: Calendar,
    description: "Leave requests and approvals",
    color: "bg-green-500",
  },
  {
    key: "attendance",
    label: "Attendance",
    icon: UserCheck,
    description: "Attendance tracking and alerts",
    color: "bg-orange-500",
  },
  {
    key: "payroll",
    label: "Payroll",
    icon: BadgeDollarSign,
    description: "Payroll processing and payslip notifications",
    color: "bg-emerald-500",
  },
  {
    key: "salary",
    label: "Salary",
    icon: Banknote,
    description: "Salary updates and payment confirmations",
    color: "bg-teal-500",
  },
  {
    key: "general",
    label: "General",
    icon: Info,
    description: "System announcements and updates",
    color: "bg-gray-500",
  },
];

// Frequency options
const FREQUENCY_OPTIONS = [
  {
    value: "immediate",
    label: "Immediate",
    description: "Get notified instantly",
  },
  {
    value: "hourly",
    label: "Hourly Digest",
    description: "Summary every hour",
  },
  { value: "daily", label: "Daily Digest", description: "Once a day summary" },
  { value: "weekly", label: "Weekly Digest", description: "Weekly roundup" },
];

// Digest frequency options
const DIGEST_FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

// Time zones
const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Paris", label: "Paris (CET)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
];

// Validation schema
const NotificationSchema = Yup.object().shape({
  defaultMethods: Yup.array()
    .of(Yup.string())
    .min(1, "Select at least one method"),
  categories: Yup.object(),
  quietHours: Yup.object(),
  emailSettings: Yup.object(),
  smsSettings: Yup.object(),
});

const NotificationPreferences = () => {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTab, setSelectedTab] = useState("general");
  const [testLoading, setTestLoading] = useState(false);

  const { get, post } = useApi();

  // Test notification function
  const handleTestNotification = async () => {
    setTestLoading(true);
    try {
      // Use the current form values for testing
      const testValues = {
        ...preferences,
        configName: "default",
      };

      const response = await post(
        testValues,
        `/api/notification-preferences/test`
      );
      if (response.success) {
        toast.success("Test notification sent! Check your notifications.");
      } else {
        toast.error(response.error || "Failed to send test notification");
      }
    } catch (error) {
      console.error("Test notification failed:", error);
      toast.error("Failed to send test notification");
    } finally {
      setTestLoading(false);
    }
  };

  // Load system preferences
  useEffect(() => {
    const loadPreferences = async () => {
      if (!get) {
        console.log("get function not available yet");
        setLoading(false);
        return;
      }

      try {
        const response = await get(
          `/api/notification-preferences?configName=default`
        );
        console.log("Preferences response:", response);

        if (response && response.success && response.preferences) {
          setPreferences(response.preferences);
        } else {
          // If no preferences exist in DB, use defaults
          const defaults = {
            defaultMethods: ["in_app"],
            categories: {
              tasks: { enabled: true, methods: ["in_app"] },
              comments: { enabled: true, methods: ["in_app"] },
              requests: { enabled: true, methods: ["in_app"] },
              reports: { enabled: true, methods: ["in_app"] },
              leave: { enabled: true, methods: ["in_app"] },
              attendance: { enabled: true, methods: ["in_app"] },
              payroll: { enabled: true, methods: ["in_app", "email"] },
              salary: { enabled: true, methods: ["in_app", "email"] },
              general: { enabled: true, methods: ["in_app"] },
            },
            quietHours: {
              enabled: false,
              startTime: "22:00",
              endTime: "08:00",
              timezone: "UTC",
            },
            frequency: "immediate",
            emailSettings: {
              digestEnabled: false,
              digestFrequency: "daily",
            },
            smsSettings: {
              enabled: false,
              phoneNumber: "",
            },
          };
          setPreferences(defaults);
        }
      } catch (error) {
        console.error("Failed to load preferences:", error);
        toast.error("Failed to load notification preferences");

        // Set defaults on error
        const defaults = {
          defaultMethods: ["in_app"],
          categories: {
            tasks: { enabled: true, methods: ["in_app"] },
            comments: { enabled: true, methods: ["in_app"] },
            requests: { enabled: true, methods: ["in_app"] },
            reports: { enabled: true, methods: ["in_app"] },
            leave: { enabled: true, methods: ["in_app"] },
            attendance: { enabled: true, methods: ["in_app"] },
            payroll: { enabled: true, methods: ["in_app", "email"] },
            salary: { enabled: true, methods: ["in_app", "email"] },
            general: { enabled: true, methods: ["in_app"] },
          },
          quietHours: {
            enabled: false,
            startTime: "22:00",
            endTime: "08:00",
            timezone: "UTC",
          },
          frequency: "immediate",
          emailSettings: {
            digestEnabled: false,
            digestFrequency: "daily",
          },
          smsSettings: {
            enabled: false,
            phoneNumber: "",
          },
        };
        setPreferences(defaults);
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, []); // Save preferences
  const handleSave = async (values) => {
    setSaving(true);
    try {
      const response = await post(
        { ...values, configName: "default" },
        `/api/notification-preferences`
      );
      if (response.success) {
        setPreferences(response.preferences);
        toast.success("Notification preferences saved successfully!");
      } else {
        toast.error(response.error || "Failed to save preferences");
      }
    } catch (error) {
      console.error("Failed to save preferences:", error);
      toast.error("Failed to save notification preferences");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" color="primary" />
          <p className="mt-4 text-gray-600">Loading preferences...</p>
        </div>
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="mx-auto h-16 w-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No preferences found
        </h3>
        <p className="text-gray-500 mb-6">
          Unable to load notification preferences.
        </p>
        <Button color="primary" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg">
            <Bell className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Notification Preferences
            </h1>
            <p className="text-gray-600">
              Manage system-wide notification settings
            </p>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <Card className="mb-6 border-l-4 border-l-blue-500 bg-blue-50">
        <CardBody>
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">How it works:</p>
              <ul className="space-y-1 text-blue-700">
                <li>
                  • Configure notification methods for each category (tasks,
                  reports, etc.)
                </li>
                <li>
                  • Set quiet hours to suppress email/SMS notifications during
                  specified times
                </li>
                <li>
                  • Use "Test Notification" to verify your settings work
                  correctly
                </li>
                <li>• Changes apply system-wide and affect all users</li>
              </ul>
            </div>
          </div>
        </CardBody>
      </Card>

      <Formik
        initialValues={preferences}
        validationSchema={NotificationSchema}
        onSubmit={handleSave}
        enableReinitialize
      >
        {({ values, setFieldValue, errors, touched }) => (
          <Form className="space-y-6">
            <Tabs
              selectedKey={selectedTab}
              onSelectionChange={setSelectedTab}
              color="primary"
              variant="underlined"
              classNames={{
                tabList:
                  "gap-6 w-full relative rounded-none p-0 border-b border-divider",
                cursor: "w-full bg-primary",
                tab: "max-w-fit px-0 h-12",
                tabContent: "group-data-[selected=true]:text-primary",
              }}
            >
              <Tab
                key="general"
                title={
                  <div className="flex items-center gap-2">
                    <Settings2 className="h-4 w-4" />
                    <span>General</span>
                  </div>
                }
              >
                <div className="py-6 space-y-6">
                  {/* Default Settings Card */}
                  <Card className="shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-3">
                        <Zap className="h-5 w-5 text-primary" />
                        <div>
                          <h2 className="text-xl font-semibold">
                            Default Settings
                          </h2>
                          <p className="text-sm text-gray-500">
                            Configure default notification behavior
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <Divider />
                    <CardBody className="gap-6 p-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Default Notification Methods
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {NOTIFICATION_METHODS.map((method) => {
                            const Icon = method.icon;
                            const isSelected = values.defaultMethods?.includes(
                              method.value
                            );
                            return (
                              <button
                                key={method.value}
                                type="button"
                                onClick={() => {
                                  const current = values.defaultMethods || [];
                                  const updated = current.includes(method.value)
                                    ? current.filter((m) => m !== method.value)
                                    : [...current, method.value];
                                  setFieldValue("defaultMethods", updated);
                                }}
                                className={`
                                  relative p-4 rounded-xl border-2 transition-all duration-200
                                  ${
                                    isSelected
                                      ? "border-primary bg-primary/10 shadow-md"
                                      : "border-gray-200 hover:border-gray-300 bg-white"
                                  }
                                `}
                              >
                                <div className="flex flex-col items-center gap-2">
                                  <Icon
                                    className={`h-6 w-6 ${
                                      isSelected
                                        ? "text-primary"
                                        : "text-gray-400"
                                    }`}
                                  />
                                  <span
                                    className={`text-sm font-medium ${
                                      isSelected
                                        ? "text-primary"
                                        : "text-gray-700"
                                    }`}
                                  >
                                    {method.label}
                                  </span>
                                  {isSelected && (
                                    <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-primary" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {touched.defaultMethods && errors.defaultMethods && (
                          <p className="mt-2 text-sm text-danger">
                            {errors.defaultMethods}
                          </p>
                        )}
                      </div>
                    </CardBody>
                  </Card>
                </div>
              </Tab>

              <Tab
                key="categories"
                title={
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Categories</span>
                  </div>
                }
              >
                <div className="py-6 space-y-4">
                  {CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    const settings = values.categories?.[category.key] || {};

                    return (
                      <Card
                        key={category.key}
                        className="shadow-md hover:shadow-lg transition-shadow"
                      >
                        <CardBody className="p-6">
                          <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div
                                className={`p-2.5 ${category.color} rounded-lg shadow-sm`}
                              >
                                <Icon className="h-5 w-5 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-900">
                                  {category.label}
                                </h3>
                                <p className="text-sm text-gray-500 mt-0.5">
                                  {category.description}
                                </p>
                              </div>
                            </div>
                            <Switch
                              isSelected={settings.enabled !== false}
                              onValueChange={(checked) =>
                                setFieldValue(
                                  `categories.${category.key}.enabled`,
                                  checked
                                )
                              }
                              color="primary"
                            />
                          </div>

                          {settings.enabled !== false && (
                            <div className="mt-4 pt-4 border-t">
                              <label className="block text-sm font-medium text-gray-700 mb-3">
                                Notification Methods
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {NOTIFICATION_METHODS.map((method) => {
                                  const MethodIcon = method.icon;
                                  const isSelected = settings.methods?.includes(
                                    method.value
                                  );
                                  return (
                                    <Chip
                                      key={method.value}
                                      startContent={
                                        <MethodIcon className="h-4 w-4" />
                                      }
                                      variant={
                                        isSelected ? "solid" : "bordered"
                                      }
                                      color={isSelected ? "primary" : "default"}
                                      className="cursor-pointer"
                                      onClick={() => {
                                        const current = settings.methods || [];
                                        const updated = current.includes(
                                          method.value
                                        )
                                          ? current.filter(
                                              (m) => m !== method.value
                                            )
                                          : [...current, method.value];
                                        setFieldValue(
                                          `categories.${category.key}.methods`,
                                          updated
                                        );
                                      }}
                                    >
                                      {method.label}
                                    </Chip>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </CardBody>
                      </Card>
                    );
                  })}
                </div>
              </Tab>

              <Tab
                key="advanced"
                title={
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>Advanced</span>
                  </div>
                }
              >
                <div className="py-6 space-y-6">
                  {/* Quiet Hours */}
                  <Card className="shadow-md">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <Clock className="h-5 w-5 text-primary" />
                        <div>
                          <h2 className="text-xl font-semibold">Quiet Hours</h2>
                          <p className="text-sm text-gray-500">
                            Suppress email and SMS notifications during
                            specified hours to avoid disturbing users
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <Divider />
                    <CardBody className="gap-4 p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-700">
                            Enable Quiet Hours
                          </h3>
                          <p className="text-sm text-gray-500">
                            When enabled, email and SMS notifications will be
                            suppressed during the specified time range. In-app
                            notifications will still be delivered.
                          </p>
                        </div>
                        <Switch
                          isSelected={values.quietHours?.enabled}
                          onValueChange={(checked) =>
                            setFieldValue("quietHours.enabled", checked)
                          }
                          color="primary"
                        />
                      </div>

                      {values.quietHours?.enabled && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Start Time
                            </label>
                            <Input
                              type="time"
                              value={values.quietHours?.startTime || "22:00"}
                              onChange={(e) =>
                                setFieldValue(
                                  "quietHours.startTime",
                                  e.target.value
                                )
                              }
                              classNames={{ input: "text-base" }}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              End Time
                            </label>
                            <Input
                              type="time"
                              value={values.quietHours?.endTime || "08:00"}
                              onChange={(e) =>
                                setFieldValue(
                                  "quietHours.endTime",
                                  e.target.value
                                )
                              }
                              classNames={{ input: "text-base" }}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Timezone
                            </label>
                            <Select
                              selectedKeys={[
                                values.quietHours?.timezone || "UTC",
                              ]}
                              onChange={(e) =>
                                setFieldValue(
                                  "quietHours.timezone",
                                  e.target.value
                                )
                              }
                            >
                              {TIMEZONES.map((tz) => (
                                <SelectItem key={tz.value} value={tz.value}>
                                  {tz.label}
                                </SelectItem>
                              ))}
                            </Select>
                          </div>
                        </div>
                      )}
                    </CardBody>
                  </Card>

                  {/* Email Settings */}
                  <Card className="shadow-md">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <Mail className="h-5 w-5 text-primary" />
                        <div>
                          <h2 className="text-xl font-semibold">
                            Email Settings
                          </h2>
                          <p className="text-sm text-gray-500">
                            Configure email notification preferences
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <Divider />
                    <CardBody className="gap-4 p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-700">
                            Email Digest
                          </h3>
                          <p className="text-sm text-gray-500">
                            Receive a summary of notifications via email
                          </p>
                        </div>
                        <Switch
                          isSelected={values.emailSettings?.digestEnabled}
                          onValueChange={(checked) =>
                            setFieldValue(
                              "emailSettings.digestEnabled",
                              checked
                            )
                          }
                          color="primary"
                        />
                      </div>

                      {values.emailSettings?.digestEnabled && (
                        <div className="mt-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Digest Frequency
                          </label>
                          <Select
                            selectedKeys={[
                              values.emailSettings?.digestFrequency || "daily",
                            ]}
                            onChange={(e) =>
                              setFieldValue(
                                "emailSettings.digestFrequency",
                                e.target.value
                              )
                            }
                          >
                            {DIGEST_FREQUENCIES.map((freq) => (
                              <SelectItem key={freq.value} value={freq.value}>
                                {freq.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </div>
                      )}
                    </CardBody>
                  </Card>

                  {/* SMS Settings */}
                  <Card className="shadow-md">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        <div>
                          <h2 className="text-xl font-semibold">
                            SMS Settings
                          </h2>
                          <p className="text-sm text-gray-500">
                            Configure SMS notification preferences
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <Divider />
                    <CardBody className="gap-4 p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-700">
                            Enable SMS Notifications
                          </h3>
                          <p className="text-sm text-gray-500">
                            Receive notifications via SMS
                          </p>
                        </div>
                        <Switch
                          isSelected={values.smsSettings?.enabled}
                          onValueChange={(checked) =>
                            setFieldValue("smsSettings.enabled", checked)
                          }
                          color="primary"
                        />
                      </div>

                      {values.smsSettings?.enabled && (
                        <div className="mt-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Default Phone Number (Optional)
                          </label>
                          <Input
                            type="tel"
                            placeholder="+1234567890"
                            value={values.smsSettings?.phoneNumber || ""}
                            onChange={(e) =>
                              setFieldValue(
                                "smsSettings.phoneNumber",
                                e.target.value
                              )
                            }
                            startContent={
                              <MessageSquare className="h-4 w-4 text-gray-400" />
                            }
                          />
                          <p className="mt-1 text-xs text-gray-500">
                            Individual users can override this with their own
                            number
                          </p>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </div>
              </Tab>
            </Tabs>

            {/* Save Button - Fixed at bottom */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 -mx-4 -mb-4 sm:-mx-6 lg:-mx-8 shadow-lg">
              <div className="max-w-7xl mx-auto flex justify-end gap-3">
                <Button
                  type="button"
                  variant="bordered"
                  onClick={() => window.location.reload()}
                  disabled={saving}
                >
                  Reset
                </Button>
                <Button
                  type="button"
                  variant="bordered"
                  color="secondary"
                  onClick={handleTestNotification}
                  isLoading={testLoading}
                  startContent={!testLoading && <Bell className="h-4 w-4" />}
                  disabled={saving || testLoading}
                  size="lg"
                  className="px-6"
                >
                  {testLoading ? "Testing..." : "Test Notification"}
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  isLoading={saving}
                  startContent={!saving && <Save className="h-4 w-4" />}
                  size="lg"
                  className="px-8"
                >
                  {saving ? "Saving..." : "Save Preferences"}
                </Button>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default NotificationPreferences;
