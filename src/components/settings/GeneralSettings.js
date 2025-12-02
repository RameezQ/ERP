"use client";
import React, { useState, useEffect } from "react";
import {
  Select,
  SelectItem,
  Button,
  Card,
  CardBody,
  CardHeader,
  DatePicker,
  Divider,
  Tabs,
  Tab,
  Input,
} from "@heroui/react";
import { CalendarDate } from "@internationalized/date";
import { Settings, FileText, Save } from "lucide-react";
import PoliciesSettings from "./PoliciesSettings";

const currencyOptions = [
  { code: "USD", label: "US Dollar ($)" },
  { code: "PKR", label: "Pakistani Rupee (₨)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "SAR", label: "Saudi Riyal (ر.س)" },
  { code: "AED", label: "UAE Dirham (د.إ)" },
  { code: "CNY", label: "Chinese Yuan (¥)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
  // Add more as needed
];

const GeneralSettings = () => {
  const [formData, setFormData] = useState({
    currency: "PKR",
    taxYearStart: null,
    taxYearEnd: null,
    payrollCycle: "Monthly",
    payrollMonthStart: 1,
    payrollMonthEnd: 31,
    providentFundPercentage: 7.5,
    loanPolicy: {
      enabled: true,
      maxLines: 3,
      nextLoanWaitingDays: 30,
      applicationStartDay: 1,
      applicationEndDay: 31,
      returnTypes: ["installment", "lumpsum"],
      defaultReturnType: "installment",
      maxAmountPercentage: 100,
      confirmationStatements: [
        {
          text: "I confirm that my requested loan does not exceed one month's gross salary.",
          required: true,
          order: 1,
        },
      ],
    },
    advancePolicy: {
      enabled: true,
      maxLines: 2,
      nextAdvanceWaitingDays: 30,
      applicationStartDay: 1,
      applicationEndDay: 31,
      returnTypes: ["installment", "lumpsum"],
      defaultReturnType: "lumpsum",
      maxAmountPercentage: 50,
      confirmationStatements: [
        {
          text: "I confirm that my requested advance does not exceed 50% of my gross salary.",
          required: true,
          order: 1,
        },
      ],
    },
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [selectedTab, setSelectedTab] = useState("general");

  // Helper function to get ordinal suffix
  const getOrdinalSuffix = (day) => {
    if (day > 3 && day < 21) return "th";
    switch (day % 10) {
      case 1:
        return "st";
      case 2:
        return "nd";
      case 3:
        return "rd";
      default:
        return "th";
    }
  };

  // Generate day options (1-31)
  const dayOptions = Array.from({ length: 31 }, (_, i) => ({
    value: i + 1,
    label: `${i + 1}${getOrdinalSuffix(i + 1)}`,
  }));

  // Helper function to convert Date to CalendarDate
  const dateToCalendarDate = (date) => {
    if (!date) return null;
    // Use UTC to avoid timezone shifts
    return new CalendarDate(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate()
    );
  };

  // Helper function to convert CalendarDate to Date
  const calendarDateToDate = (calendarDate) => {
    if (!calendarDate) return null;
    // Create date in UTC to avoid timezone shifts
    return new Date(
      Date.UTC(calendarDate.year, calendarDate.month - 1, calendarDate.day)
    );
  };

  // Load initial values from API
  useEffect(() => {
    setLoading(true);
    fetch("/api/general-setting")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.setting) {
          const setting = data.setting;
          setFormData({
            currency: setting.currency || "PKR",
            taxYearStart: setting.taxYearStart
              ? new Date(setting.taxYearStart)
              : null,
            taxYearEnd: setting.taxYearEnd
              ? new Date(setting.taxYearEnd)
              : null,
            payrollCycle: setting.payrollCycle || "Monthly",
            payrollMonthStart: setting.payrollMonthStart || 1,
            payrollMonthEnd: setting.payrollMonthEnd || 31,
            providentFundPercentage: setting.providentFundPercentage || 7.5,
            loanPolicy: setting.loanPolicy || {
              enabled: true,
              maxLines: 3,
              nextLoanWaitingDays: 30,
              applicationStartDay: 1,
              applicationEndDay: 31,
              returnTypes: ["installment", "lumpsum"],
              defaultReturnType: "installment",
              maxAmountPercentage: 100,
            },
            advancePolicy: setting.advancePolicy || {
              enabled: true,
              maxLines: 2,
              nextAdvanceWaitingDays: 30,
              applicationStartDay: 1,
              applicationEndDay: 31,
              returnTypes: ["installment", "lumpsum"],
              defaultReturnType: "lumpsum",
              maxAmountPercentage: 50,
            },
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSuccess(false);
    setError("");
    try {
      const res = await fetch("/api/general-setting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok || !data.success)
        throw new Error(data.message || "Failed to save");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      setError(e.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const updateFormData = (field, value) => {
    const keys = field.split(".");
    if (keys.length === 1) {
      setFormData((prev) => ({ ...prev, [field]: value }));
    } else {
      setFormData((prev) => {
        const newData = { ...prev };
        let current = newData;
        for (let i = 0; i < keys.length - 1; i++) {
          current[keys[i]] = { ...current[keys[i]] };
          current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
        return newData;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-pulse text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto mt-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
          <p className="text-gray-600 mt-1">
            Configure global system preferences and policies
          </p>
        </div>
        <Button
          color="primary"
          size="lg"
          onClick={handleSave}
          isLoading={saving}
          startContent={<Save className="w-5 h-5" />}
        >
          Save All Settings
        </Button>
      </div>

      {/* Status Messages */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800 font-medium">
            ✓ Settings saved successfully!
          </p>
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-medium">✗ {error}</p>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        selectedKey={selectedTab}
        onSelectionChange={setSelectedTab}
        size="lg"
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
              <Settings className="w-5 h-5" />
              <span className="font-semibold">General Settings</span>
            </div>
          }
        >
          <Card className="mt-6">
            <CardBody className="space-y-6 p-6">
              {/* Currency Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">
                  Currency Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Default Currency"
                    placeholder="Select currency"
                    selectedKeys={[formData.currency]}
                    onSelectionChange={(keys) =>
                      updateFormData("currency", Array.from(keys)[0])
                    }
                    className="w-full"
                  >
                    {currencyOptions.map((opt) => (
                      <SelectItem key={opt.code} value={opt.code}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>

              <Divider />

              {/* Tax Year Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">
                  Tax Year Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DatePicker
                    label="Tax Year Start"
                    value={dateToCalendarDate(formData.taxYearStart)}
                    onChange={(date) =>
                      updateFormData("taxYearStart", calendarDateToDate(date))
                    }
                    className="w-full"
                  />
                  <DatePicker
                    label="Tax Year End"
                    value={dateToCalendarDate(formData.taxYearEnd)}
                    onChange={(date) =>
                      updateFormData("taxYearEnd", calendarDateToDate(date))
                    }
                    className="w-full"
                  />
                </div>
              </div>

              <Divider />

              {/* Payroll Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">
                  Payroll Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Payroll Cycle"
                    placeholder="Select payroll cycle"
                    selectedKeys={[formData.payrollCycle]}
                    onSelectionChange={(keys) =>
                      updateFormData("payrollCycle", Array.from(keys)[0])
                    }
                    className="w-full"
                  >
                    <SelectItem key="Monthly">Monthly</SelectItem>
                    <SelectItem key="Bi-Monthly">Bi-Monthly</SelectItem>
                    <SelectItem key="Weekly">Weekly</SelectItem>
                  </Select>
                  <Input
                    label="Provident Fund Percentage"
                    placeholder="Enter PF percentage"
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    value={formData.providentFundPercentage.toString()}
                    onChange={(e) =>
                      updateFormData(
                        "providentFundPercentage",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="w-full"
                    endContent={<span className="text-gray-500">%</span>}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Payroll Month Start"
                    placeholder="Select start day"
                    selectedKeys={[formData.payrollMonthStart.toString()]}
                    onSelectionChange={(keys) =>
                      updateFormData(
                        "payrollMonthStart",
                        parseInt(Array.from(keys)[0])
                      )
                    }
                    className="w-full"
                  >
                    {dayOptions.map((day) => (
                      <SelectItem
                        key={day.value.toString()}
                        value={day.value.toString()}
                      >
                        {day.label}
                      </SelectItem>
                    ))}
                  </Select>
                  <Select
                    label="Payroll Month End"
                    placeholder="Select end day"
                    selectedKeys={[formData.payrollMonthEnd.toString()]}
                    onSelectionChange={(keys) =>
                      updateFormData(
                        "payrollMonthEnd",
                        parseInt(Array.from(keys)[0])
                      )
                    }
                    className="w-full"
                  >
                    {dayOptions.map((day) => (
                      <SelectItem
                        key={day.value.toString()}
                        value={day.value.toString()}
                      >
                        {day.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>
            </CardBody>
          </Card>
        </Tab>

        <Tab
          key="policies"
          title={
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              <span className="font-semibold">Policies (Loan & Advance)</span>
            </div>
          }
        >
          <div className="mt-6">
            <PoliciesSettings
              formData={formData}
              updateFormData={updateFormData}
            />
          </div>
        </Tab>
      </Tabs>
    </div>
  );
};

export default GeneralSettings;
