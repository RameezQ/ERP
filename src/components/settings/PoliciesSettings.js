"use client";
import React from "react";
import {
  Select,
  SelectItem,
  Input,
  Switch,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Chip,
  Button,
  Textarea,
} from "@heroui/react";
import {
  DollarSign,
  Calendar,
  Clock,
  Plus,
  Trash2,
  GripVertical,
} from "lucide-react";

const PoliciesSettings = ({ formData, updateFormData }) => {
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

  const returnTypeOptions = [
    { value: "installment", label: "Installment" },
    { value: "lumpsum", label: "Lump Sum" },
  ];

  return (
    <div className="space-y-6">
      {/* Loan Policy Settings */}
      <Card>
        <CardHeader className="flex flex-col gap-2">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-blue-600" />
              <div>
                <h3 className="text-xl font-bold text-gray-800">Loan Policy</h3>
                <p className="text-sm text-gray-600">
                  Configure loan application settings
                </p>
              </div>
            </div>
            <Switch
              isSelected={formData.loanPolicy?.enabled ?? true}
              onValueChange={(value) =>
                updateFormData("loanPolicy.enabled", value)
              }
              color="success"
            >
              <span className="text-sm font-medium">
                {formData.loanPolicy?.enabled ? "Enabled" : "Disabled"}
              </span>
            </Switch>
          </div>
        </CardHeader>
        <CardBody className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Max Lines */}
            <div>
              <Input
                type="number"
                label="Maximum Loan Lines"
                placeholder="Enter max lines"
                value={formData.loanPolicy?.maxLines?.toString() || "3"}
                onChange={(e) =>
                  updateFormData(
                    "loanPolicy.maxLines",
                    parseInt(e.target.value) || 3
                  )
                }
                min={1}
                max={10}
                description="Maximum number of active loans per employee"
                endContent={
                  <Chip size="sm" variant="flat" color="primary">
                    Lines
                  </Chip>
                }
              />
            </div>

            {/* Next Loan Waiting Days */}
            <div>
              <Input
                type="number"
                label="Next Loan Waiting Period"
                placeholder="Enter days"
                value={
                  formData.loanPolicy?.nextLoanWaitingDays?.toString() || "30"
                }
                onChange={(e) =>
                  updateFormData(
                    "loanPolicy.nextLoanWaitingDays",
                    parseInt(e.target.value) || 30
                  )
                }
                min={0}
                description="Days before employee can apply for next loan"
                startContent={<Clock className="w-4 h-4 text-gray-400" />}
                endContent={
                  <Chip size="sm" variant="flat" color="warning">
                    Days
                  </Chip>
                }
              />
            </div>

            {/* Application Start Day */}
            <Select
              label="Application Window Start"
              placeholder="Select start day"
              selectedKeys={[
                formData.loanPolicy?.applicationStartDay?.toString() || "1",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "loanPolicy.applicationStartDay",
                  parseInt(Array.from(keys)[0])
                )
              }
              description="First day of month when applications open"
              startContent={<Calendar className="w-4 h-4 text-gray-400" />}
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

            {/* Application End Day */}
            <Select
              label="Application Window End"
              placeholder="Select end day"
              selectedKeys={[
                formData.loanPolicy?.applicationEndDay?.toString() || "31",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "loanPolicy.applicationEndDay",
                  parseInt(Array.from(keys)[0])
                )
              }
              description="Last day of month when applications close"
              startContent={<Calendar className="w-4 h-4 text-gray-400" />}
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

            {/* Max Amount Percentage */}
            <div>
              <Input
                type="number"
                label="Maximum Amount (% of Salary)"
                placeholder="Enter percentage"
                value={
                  formData.loanPolicy?.maxAmountPercentage?.toString() || "100"
                }
                onChange={(e) =>
                  updateFormData(
                    "loanPolicy.maxAmountPercentage",
                    parseInt(e.target.value) || 100
                  )
                }
                min={1}
                max={100}
                description="Max loan amount as percentage of salary"
                endContent={
                  <Chip size="sm" variant="flat" color="success">
                    %
                  </Chip>
                }
              />
            </div>

            {/* Default Return Type */}
            <Select
              label="Default Return Type"
              placeholder="Select return type"
              selectedKeys={[
                formData.loanPolicy?.defaultReturnType || "installment",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "loanPolicy.defaultReturnType",
                  Array.from(keys)[0]
                )
              }
              description="Default payment return method"
            >
              {returnTypeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <Divider />

          {/* Available Return Types */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-700">
              Available Return Types (shown in form)
            </label>
            <div className="flex gap-4">
              {returnTypeOptions.map((option) => (
                <div
                  key={option.value}
                  className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    const current =
                      formData.loanPolicy?.returnTypes ||
                      returnTypeOptions.map((o) => o.value);
                    const updated = current.includes(option.value)
                      ? current.filter((v) => v !== option.value)
                      : [...current, option.value];
                    updateFormData("loanPolicy.returnTypes", updated);
                  }}
                >
                  <input
                    type="checkbox"
                    checked={
                      formData.loanPolicy?.returnTypes?.includes(
                        option.value
                      ) ?? true
                    }
                    onChange={() => {}}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-medium">{option.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              Select which return types employees can choose from
            </p>
          </div>

          <Divider />

          {/* Confirmation Statements */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Confirmation Statements
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Checkboxes shown when employees submit loan requests
                </p>
              </div>
              <Button
                size="sm"
                color="primary"
                variant="flat"
                startContent={<Plus className="w-4 h-4" />}
                onPress={() => {
                  const current =
                    formData.loanPolicy?.confirmationStatements || [];
                  updateFormData("loanPolicy.confirmationStatements", [
                    ...current,
                    {
                      text: "",
                      required: true,
                      order: current.length + 1,
                    },
                  ]);
                }}
              >
                Add Statement
              </Button>
            </div>
            <div className="space-y-3">
              {(
                formData.loanPolicy?.confirmationStatements || [
                  {
                    text: "I confirm that my requested loan does not exceed one month's gross salary.",
                    required: true,
                    order: 1,
                  },
                ]
              ).map((statement, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 border rounded-lg bg-gray-50"
                >
                  <GripVertical className="w-5 h-5 text-gray-400 mt-2 cursor-move" />
                  <div className="flex-1 space-y-2">
                    <Textarea
                      value={statement.text}
                      onChange={(e) => {
                        const current =
                          formData.loanPolicy?.confirmationStatements || [];
                        const updated = [...current];
                        updated[index] = {
                          ...updated[index],
                          text: e.target.value,
                        };
                        updateFormData(
                          "loanPolicy.confirmationStatements",
                          updated
                        );
                      }}
                      placeholder="Enter confirmation statement..."
                      minRows={2}
                      size="sm"
                    />
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        isSelected={statement.required ?? true}
                        onValueChange={(value) => {
                          const current =
                            formData.loanPolicy?.confirmationStatements || [];
                          const updated = [...current];
                          updated[index] = {
                            ...updated[index],
                            required: value,
                          };
                          updateFormData(
                            "loanPolicy.confirmationStatements",
                            updated
                          );
                        }}
                      >
                        <span className="text-xs">Required</span>
                      </Switch>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    color="danger"
                    variant="light"
                    isIconOnly
                    onPress={() => {
                      const current =
                        formData.loanPolicy?.confirmationStatements || [];
                      const updated = current.filter((_, i) => i !== index);
                      updateFormData(
                        "loanPolicy.confirmationStatements",
                        updated
                      );
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Advance Policy Settings */}
      <Card>
        <CardHeader className="flex flex-col gap-2">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  Advance Policy
                </h3>
                <p className="text-sm text-gray-600">
                  Configure advance application settings
                </p>
              </div>
            </div>
            <Switch
              isSelected={formData.advancePolicy?.enabled ?? true}
              onValueChange={(value) =>
                updateFormData("advancePolicy.enabled", value)
              }
              color="success"
            >
              <span className="text-sm font-medium">
                {formData.advancePolicy?.enabled ? "Enabled" : "Disabled"}
              </span>
            </Switch>
          </div>
        </CardHeader>
        <CardBody className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Max Lines */}
            <div>
              <Input
                type="number"
                label="Maximum Advance Lines"
                placeholder="Enter max lines"
                value={formData.advancePolicy?.maxLines?.toString() || "2"}
                onChange={(e) =>
                  updateFormData(
                    "advancePolicy.maxLines",
                    parseInt(e.target.value) || 2
                  )
                }
                min={1}
                max={10}
                description="Maximum number of active advances per employee"
                endContent={
                  <Chip size="sm" variant="flat" color="primary">
                    Lines
                  </Chip>
                }
              />
            </div>

            {/* Next Advance Waiting Days */}
            <div>
              <Input
                type="number"
                label="Next Advance Waiting Period"
                placeholder="Enter days"
                value={
                  formData.advancePolicy?.nextAdvanceWaitingDays?.toString() ||
                  "30"
                }
                onChange={(e) =>
                  updateFormData(
                    "advancePolicy.nextAdvanceWaitingDays",
                    parseInt(e.target.value) || 30
                  )
                }
                min={0}
                description="Days before employee can apply for next advance"
                startContent={<Clock className="w-4 h-4 text-gray-400" />}
                endContent={
                  <Chip size="sm" variant="flat" color="warning">
                    Days
                  </Chip>
                }
              />
            </div>

            {/* Application Start Day */}
            <Select
              label="Application Window Start"
              placeholder="Select start day"
              selectedKeys={[
                formData.advancePolicy?.applicationStartDay?.toString() || "1",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "advancePolicy.applicationStartDay",
                  parseInt(Array.from(keys)[0])
                )
              }
              description="First day of month when applications open"
              startContent={<Calendar className="w-4 h-4 text-gray-400" />}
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

            {/* Application End Day */}
            <Select
              label="Application Window End"
              placeholder="Select end day"
              selectedKeys={[
                formData.advancePolicy?.applicationEndDay?.toString() || "31",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "advancePolicy.applicationEndDay",
                  parseInt(Array.from(keys)[0])
                )
              }
              description="Last day of month when applications close"
              startContent={<Calendar className="w-4 h-4 text-gray-400" />}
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

            {/* Max Amount Percentage */}
            <div>
              <Input
                type="number"
                label="Maximum Amount (% of Salary)"
                placeholder="Enter percentage"
                value={
                  formData.advancePolicy?.maxAmountPercentage?.toString() ||
                  "50"
                }
                onChange={(e) =>
                  updateFormData(
                    "advancePolicy.maxAmountPercentage",
                    parseInt(e.target.value) || 50
                  )
                }
                min={1}
                max={100}
                description="Max advance amount as percentage of salary"
                endContent={
                  <Chip size="sm" variant="flat" color="success">
                    %
                  </Chip>
                }
              />
            </div>

            {/* Default Return Type */}
            <Select
              label="Default Return Type"
              placeholder="Select return type"
              selectedKeys={[
                formData.advancePolicy?.defaultReturnType || "lumpsum",
              ]}
              onSelectionChange={(keys) =>
                updateFormData(
                  "advancePolicy.defaultReturnType",
                  Array.from(keys)[0]
                )
              }
              description="Default payment return method"
            >
              {returnTypeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <Divider />

          {/* Available Return Types */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-gray-700">
              Available Return Types (shown in form)
            </label>
            <div className="flex gap-4">
              {returnTypeOptions.map((option) => (
                <div
                  key={option.value}
                  className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                  onClick={() => {
                    const current =
                      formData.advancePolicy?.returnTypes ||
                      returnTypeOptions.map((o) => o.value);
                    const updated = current.includes(option.value)
                      ? current.filter((v) => v !== option.value)
                      : [...current, option.value];
                    updateFormData("advancePolicy.returnTypes", updated);
                  }}
                >
                  <input
                    type="checkbox"
                    checked={
                      formData.advancePolicy?.returnTypes?.includes(
                        option.value
                      ) ?? true
                    }
                    onChange={() => {}}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-medium">{option.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              Select which return types employees can choose from
            </p>
          </div>

          <Divider />

          {/* Confirmation Statements */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Confirmation Statements
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Checkboxes shown when employees submit advance requests
                </p>
              </div>
              <Button
                size="sm"
                color="primary"
                variant="flat"
                startContent={<Plus className="w-4 h-4" />}
                onPress={() => {
                  const current =
                    formData.advancePolicy?.confirmationStatements || [];
                  updateFormData("advancePolicy.confirmationStatements", [
                    ...current,
                    {
                      text: "",
                      required: true,
                      order: current.length + 1,
                    },
                  ]);
                }}
              >
                Add Statement
              </Button>
            </div>
            <div className="space-y-3">
              {(
                formData.advancePolicy?.confirmationStatements || [
                  {
                    text: "I confirm that my requested advance does not exceed 50% of my gross salary.",
                    required: true,
                    order: 1,
                  },
                ]
              ).map((statement, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 border rounded-lg bg-gray-50"
                >
                  <GripVertical className="w-5 h-5 text-gray-400 mt-2 cursor-move" />
                  <div className="flex-1 space-y-2">
                    <Textarea
                      value={statement.text}
                      onChange={(e) => {
                        const current =
                          formData.advancePolicy?.confirmationStatements || [];
                        const updated = [...current];
                        updated[index] = {
                          ...updated[index],
                          text: e.target.value,
                        };
                        updateFormData(
                          "advancePolicy.confirmationStatements",
                          updated
                        );
                      }}
                      placeholder="Enter confirmation statement..."
                      minRows={2}
                      size="sm"
                    />
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        isSelected={statement.required ?? true}
                        onValueChange={(value) => {
                          const current =
                            formData.advancePolicy?.confirmationStatements ||
                            [];
                          const updated = [...current];
                          updated[index] = {
                            ...updated[index],
                            required: value,
                          };
                          updateFormData(
                            "advancePolicy.confirmationStatements",
                            updated
                          );
                        }}
                      >
                        <span className="text-xs">Required</span>
                      </Switch>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    color="danger"
                    variant="light"
                    isIconOnly
                    onPress={() => {
                      const current =
                        formData.advancePolicy?.confirmationStatements || [];
                      const updated = current.filter((_, i) => i !== index);
                      updateFormData(
                        "advancePolicy.confirmationStatements",
                        updated
                      );
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default PoliciesSettings;
