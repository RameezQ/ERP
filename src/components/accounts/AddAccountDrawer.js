"use client";
import { useState, useEffect } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Textarea,
  Card,
  CardBody,
  Switch,
} from "@heroui/react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  ChartBarIcon,
  PlusIcon,
  HashtagIcon,
} from "@heroicons/react/24/outline";
import { toast } from "sonner";
import { useCompanyContext } from "@/providers/CompanyProvider";

// Account Types
const accountTypes = [
  { value: "asset", label: "Asset" },
  { value: "liability", label: "Liability" },
  { value: "equity", label: "Equity" },
  { value: "revenue", label: "Revenue" },
  { value: "expense", label: "Expense" },
];

// Detail Types based on Account Type
const detailTypes = {
  asset: [
    { value: "current_asset", label: "Current Asset" },
    { value: "fixed_asset", label: "Fixed Asset" },
    { value: "other_asset", label: "Other Asset" },
    { value: "bank", label: "Bank" },
    { value: "accounts_receivable", label: "Accounts Receivable" },
  ],
  liability: [
    { value: "current_liability", label: "Current Liability" },
    { value: "long_term_liability", label: "Long Term Liability" },
    { value: "accounts_payable", label: "Accounts Payable" },
    { value: "credit_card", label: "Credit Card" },
  ],
  equity: [
    { value: "equity", label: "Equity" },
    { value: "retained_earnings", label: "Retained Earnings" },
    { value: "owner_equity", label: "Owner's Equity" },
  ],
  revenue: [
    { value: "sales", label: "Sales" },
    { value: "service_revenue", label: "Service Revenue" },
    { value: "other_income", label: "Other Income" },
  ],
  expense: [
    { value: "operating_expense", label: "Operating Expense" },
    { value: "cost_of_goods_sold", label: "Cost of Goods Sold" },
    { value: "other_expense", label: "Other Expense" },
  ],
};

// Account Code Ranges - Professional chart of accounts structure
const accountCodeRanges = {
  asset: { start: 1000, end: 1999 },
  liability: { start: 2000, end: 2999 },
  equity: { start: 3000, end: 3999 },
  revenue: { start: 4000, end: 4999 },
  expense: { start: 5000, end: 5999 },
};

export default function AddAccountDrawer({ isOpen, onOpenChange, onSuccess }) {
  const { currentCompanyId } = useCompanyContext();
  const [availableDetailTypes, setAvailableDetailTypes] = useState([]);
  const [parentAccounts, setParentAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [autoGenerateCode, setAutoGenerateCode] = useState(true);
  const [existingCodes, setExistingCodes] = useState([]);

  // Fetch parent accounts from API
  const fetchParentAccounts = async (accountType = null) => {
    if (!currentCompanyId) return;

    try {
      setLoading(true);
      const response = await fetch(
        `/api/accounts/parent?type=${
          accountType || "all"
        }&companyId=${currentCompanyId}`
      );
      const data = await response.json();

      if (data.success) {
        const parentOptions = [
          { value: "none", label: "None (Top Level Account)", code: "" },
          ...data.accounts.map((acc) => ({
            value: acc._id,
            label: `${acc.accountCode} - ${acc.accountName}`,
            code: acc.accountCode,
            type: acc.accountType,
          })),
        ];

        // If no parent accounts available for this type, show appropriate message
        if (
          data.accounts.length === 0 &&
          accountType &&
          accountType !== "all"
        ) {
          parentOptions.push({
            value: "",
            label: `No existing ${accountType} accounts available as parents`,
            code: "",
            disabled: true,
          });
        }

        setParentAccounts(parentOptions);
      }
    } catch (error) {
      console.error("Error fetching parent accounts:", error);
      toast.error("Failed to load parent accounts");
    } finally {
      setLoading(false);
    }
  };

  // Fetch existing account codes
  const fetchExistingCodes = async () => {
    if (!currentCompanyId) return;

    try {
      const response = await fetch(
        `/api/accounts/codes?companyId=${currentCompanyId}`
      );
      const data = await response.json();
      if (data.success) {
        setExistingCodes(data.codes);
      }
    } catch (error) {
      console.error("Error fetching existing codes:", error);
    }
  };

  // Generate next available account code based on parent hierarchy
  const generateAccountCode = (accountType, parentAccountId = null) => {
    if (!accountType || !autoGenerateCode) return "";

    const range = accountCodeRanges[accountType];
    if (!range) return "";

    // Get existing codes in this account type range
    const existingCodesInRange = existingCodes
      .map((code) => parseInt(code))
      .filter((num) => !isNaN(num) && num >= range.start && num <= range.end)
      .sort((a, b) => a - b);

    // If parent account is selected, generate child code based on parent
    if (parentAccountId && parentAccountId !== "none") {
      const parentAccount = parentAccounts.find(
        (p) => p.value === parentAccountId
      );
      if (parentAccount && parentAccount.code) {
        const parentCode = parseInt(parentAccount.code);
        if (
          !isNaN(parentCode) &&
          parentCode >= range.start &&
          parentCode <= range.end
        ) {
          // Generate child codes by adding increments to parent code
          for (let increment = 1; increment <= 9; increment++) {
            const childCode = parentCode + increment;
            if (
              childCode <= range.end &&
              !existingCodesInRange.includes(childCode)
            ) {
              return childCode.toString();
            }
          }

          // If direct increments are taken, try 10s pattern
          for (let increment = 10; increment <= 90; increment += 10) {
            const childCode = parentCode + increment;
            if (
              childCode <= range.end &&
              !existingCodesInRange.includes(childCode)
            ) {
              return childCode.toString();
            }
          }
        }
      }
    }

    // Fallback to standard generation for top-level accounts or when parent-based fails
    // Start from the beginning of the range and find first available
    for (let code = range.start; code <= range.end; code += 10) {
      if (!existingCodesInRange.includes(code)) {
        return code.toString();
      }
    }

    // If no standard codes available, find next increment
    const maxExistingCode =
      existingCodesInRange.length > 0
        ? Math.max(...existingCodesInRange)
        : range.start - 10;

    const nextCode = Math.max(maxExistingCode + 10, range.start);

    // Make sure we don't exceed the range
    if (nextCode <= range.end) {
      return nextCode.toString();
    }

    // If range is full, use a sequential approach
    for (let code = range.start; code <= range.end; code++) {
      if (!existingCodesInRange.includes(code)) {
        return code.toString();
      }
    }

    // Fallback: go beyond range if necessary
    return (range.end + 1).toString();
  };

  // Reset form and data when drawer opens
  useEffect(() => {
    if (isOpen) {
      // Reset parent accounts - will be populated when account type is selected
      setParentAccounts([
        {
          value: "",
          label: "Select account type first to see parent options...",
          code: "",
          disabled: true,
        },
      ]);
      fetchExistingCodes();
      // Reset form to initial state
      formik.resetForm();
      setAvailableDetailTypes([]);
    }
  }, [isOpen]);

  const formik = useFormik({
    initialValues: {
      accountType: "",
      detailType: "",
      accountName: "",
      accountCode: "",
      openingBalance: "0.00",
      asOfDate: new Date().toISOString().split("T")[0],
      parentAccount: "none",
      description: "",
      isActive: true,
      taxReporting: false,
    },
    validationSchema: Yup.object({
      accountType: Yup.string().required("Account type is required"),
      detailType: Yup.string().required("Detail type is required"),
      accountName: Yup.string()
        .required("Account name is required")
        .min(3, "Account name must be at least 3 characters")
        .max(100, "Account name cannot exceed 100 characters"),
      accountCode: Yup.string()
        .required("Account code is required")
        .matches(/^\d+$/, "Account code must contain only numbers")
        .test("unique-code", "Account code already exists", function (value) {
          // Skip validation if no value
          if (!value) return true;

          // If this is an auto-generated code, it should be unique by design
          const accountType = this.parent.accountType;
          if (autoGenerateCode && accountType) {
            const range = accountCodeRanges[accountType];
            if (range) {
              const numValue = parseInt(value);
              // If it's in the correct range and auto-generated, trust it
              if (numValue >= range.start && numValue <= range.end) {
                return true;
              }
            }
          }

          return !existingCodes.includes(value);
        }),
      openingBalance: Yup.number()
        .typeError("Must be a valid number")
        .default(0),
      asOfDate: Yup.date().required("Date is required"),
      parentAccount: Yup.string().required(
        "Parent account selection is required"
      ),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        const response = await fetch("/api/accounts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...values,
            companyId: currentCompanyId,
          }),
        });

        const data = await response.json();

        if (data.success) {
          toast.success("Account created successfully!");
          const currentAccountType = formik.values.accountType;
          formik.resetForm();
          onOpenChange(false);
          // Refresh parent accounts list for the same account type if it was selected
          if (currentAccountType) {
            fetchParentAccounts(currentAccountType);
          }
          // Call success callback to refresh parent component
          if (onSuccess) onSuccess();
        } else {
          toast.error(data.message || "Failed to create account");
        }
      } catch (error) {
        console.error("Error creating account:", error);
        toast.error("An unexpected error occurred");
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Update detail types and generate code when account type changes
  const handleAccountTypeChange = (value) => {
    formik.setFieldValue("accountType", value);
    formik.setFieldValue("detailType", ""); // Reset detail type
    formik.setFieldValue("parentAccount", ""); // Reset parent account selection
    setAvailableDetailTypes(detailTypes[value] || []);

    // Auto-generate account code if enabled
    if (autoGenerateCode) {
      const newCode = generateAccountCode(value, formik.values.parentAccount);
      console.log("Generated code:", newCode, "Existing codes:", existingCodes);
      formik.setFieldValue("accountCode", newCode);
    }

    // Show loading state for parent accounts
    setParentAccounts([
      {
        value: "",
        label: "Loading parent accounts...",
        code: "",
        disabled: true,
      },
    ]);

    // Fetch parent accounts filtered by selected account type
    fetchParentAccounts(value);
  };

  // Handle parent account change and regenerate code if needed
  const handleParentAccountChange = (parentAccountId) => {
    formik.setFieldValue("parentAccount", parentAccountId);

    // Regenerate account code if auto-generation is enabled
    if (autoGenerateCode && formik.values.accountType) {
      const newCode = generateAccountCode(
        formik.values.accountType,
        parentAccountId
      );
      formik.setFieldValue("accountCode", newCode);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="4xl"
      placement="right"
    >
      <DrawerContent className="w-[800px]">
        {(onClose) => (
          <>
            <DrawerHeader className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <ChartBarIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Create New Account
                  </h2>
                  <p className="text-sm text-gray-600">
                    Add a new account to your chart of accounts
                  </p>
                </div>
              </div>
            </DrawerHeader>

            <DrawerBody className="p-6 space-y-6">
              {/* Account Code Generation Settings */}
              <Card className="bg-amber-50 border-amber-200">
                <CardBody className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <HashtagIcon className="w-5 h-5 text-amber-600" />
                      <div>
                        <h4 className="font-medium text-amber-900">
                          Account Code Generation
                        </h4>
                        <p className="text-sm text-amber-700">
                          {autoGenerateCode
                            ? "Account codes will be auto-generated based on account type"
                            : "Enter account codes manually"}
                        </p>
                      </div>
                    </div>
                    <Switch
                      isSelected={autoGenerateCode}
                      onValueChange={(checked) => {
                        setAutoGenerateCode(checked);
                        if (checked && formik.values.accountType) {
                          const newCode = generateAccountCode(
                            formik.values.accountType,
                            formik.values.parentAccount
                          );
                          formik.setFieldValue("accountCode", newCode);
                        }
                      }}
                      color="warning"
                    />
                  </div>
                </CardBody>
              </Card>
              <form
                onSubmit={formik.handleSubmit}
                className="space-y-4"
                id="account-form"
              >
                <div className="space-y-4">
                  {/* Account Type */}
                  <div className="flex  gap-2">
                    <div className="w-full">
                      <Select
                        label="Account Type"
                        placeholder="Select account type"
                        labelPlacement="outside"
                        className="w-full"
                        variant="bordered"
                        selectedKeys={
                          formik.values.accountType
                            ? [formik.values.accountType]
                            : []
                        }
                        onChange={(e) =>
                          handleAccountTypeChange(e.target.value)
                        }
                        isInvalid={
                          formik.touched.accountType &&
                          !!formik.errors.accountType
                        }
                        errorMessage={
                          formik.touched.accountType &&
                          formik.errors.accountType
                        }
                        isRequired
                        classNames={{
                          label: "!text-gray-700 font-medium",
                          trigger: "h-12 border-gray-300",
                        }}
                      >
                        {accountTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>
                    {/* Detail Type */}
                    <div className=" w-full">
                      <Select
                        label="Detail Type"
                        variant="bordered"
                        className="w-full"
                        placeholder="Select detail type"
                        labelPlacement="outside"
                        selectedKeys={
                          formik.values.detailType
                            ? [formik.values.detailType]
                            : []
                        }
                        onChange={(e) =>
                          formik.setFieldValue("detailType", e.target.value)
                        }
                        isInvalid={
                          formik.touched.detailType &&
                          !!formik.errors.detailType
                        }
                        errorMessage={
                          formik.touched.detailType && formik.errors.detailType
                        }
                        isRequired
                        isDisabled={!formik.values.accountType}
                        classNames={{
                          label: "!text-gray-700 font-medium",
                          trigger: "h-12 border-gray-300",
                        }}
                      >
                        {availableDetailTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </Select>
                      {!formik.values.accountType && (
                        <p className="text-xs text-gray-500 mt-1">
                          Select an account type first
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Account Name */}
                  <div className="pt-2">
                    <Input
                      label="Account Name"
                      variant="bordered"
                      placeholder="e.g., Cash on Hand, Accounts Receivable"
                      labelPlacement="outside"
                      name="accountName"
                      value={formik.values.accountName}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      isInvalid={
                        formik.touched.accountName &&
                        !!formik.errors.accountName
                      }
                      errorMessage={
                        formik.touched.accountName && formik.errors.accountName
                      }
                      isRequired
                      classNames={{
                        label: "!text-gray-700 font-medium",
                        input: "h-12",
                        inputWrapper: "h-12 border-gray-300",
                      }}
                    />
                  </div>

                  {/* Account Code */}
                  <div className="pt-2">
                    <Input
                      label="Account Code"
                      placeholder={
                        autoGenerateCode ? "Auto-generated" : "e.g., 1010, 5000"
                      }
                      labelPlacement="outside"
                      variant="bordered"
                      name="accountCode"
                      value={formik.values.accountCode}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      isInvalid={
                        formik.touched.accountCode &&
                        !!formik.errors.accountCode
                      }
                      errorMessage={
                        formik.touched.accountCode && formik.errors.accountCode
                      }
                      isRequired
                      isReadOnly={autoGenerateCode}
                      description={
                        autoGenerateCode
                          ? `Range: ${
                              formik.values.accountType
                                ? `${
                                    accountCodeRanges[formik.values.accountType]
                                      ?.start
                                  }-${
                                    accountCodeRanges[formik.values.accountType]
                                      ?.end
                                  }`
                                : "Select account type first"
                            }`
                          : "Enter a unique numeric code"
                      }
                      startContent={
                        autoGenerateCode && (
                          <HashtagIcon className="w-4 h-4 text-gray-500" />
                        )
                      }
                      classNames={{
                        label: "!text-gray-700 font-medium",
                        input: "h-12",
                        inputWrapper: `h-12 border-gray-300 ${
                          autoGenerateCode ? "bg-gray-50" : ""
                        }`,
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    {/* Opening Balance */}
                    <div className="w-full">
                      <Input
                        label="Opening Balance"
                        placeholder="0.00"
                        labelPlacement="outside"
                        name="openingBalance"
                        variant="bordered"
                        type="number"
                        step="0.01"
                        value={formik.values.openingBalance}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        isInvalid={
                          formik.touched.openingBalance &&
                          !!formik.errors.openingBalance
                        }
                        errorMessage={
                          formik.touched.openingBalance &&
                          formik.errors.openingBalance
                        }
                        isRequired
                        startContent={
                          <div className="pointer-events-none flex items-center">
                            <span className="text-gray-500 text-sm">PKR</span>
                          </div>
                        }
                        classNames={{
                          label: "!text-gray-700 font-medium",
                          input: "h-12",
                          inputWrapper: "h-12 border-gray-300",
                        }}
                      />
                    </div>
                    {/* As Of Date */}
                    <div className="w-full">
                      <Input
                        label="As of Date"
                        labelPlacement="outside"
                        name="asOfDate"
                        variant="bordered"
                        type="date"
                        value={formik.values.asOfDate}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        isInvalid={
                          formik.touched.asOfDate && !!formik.errors.asOfDate
                        }
                        errorMessage={
                          formik.touched.asOfDate && formik.errors.asOfDate
                        }
                        isRequired
                        classNames={{
                          label: "!text-gray-700 font-medium",
                          input: "h-12",
                          inputWrapper: "h-12 border-gray-300",
                        }}
                      />
                    </div>
                  </div>

                  {/* Parent Account */}
                  <div className="pt-2">
                    <Select
                      label="Parent Account"
                      placeholder={
                        loading
                          ? "Loading accounts..."
                          : "Select parent account"
                      }
                      labelPlacement="outside"
                      variant="bordered"
                      selectedKeys={
                        formik.values.parentAccount
                          ? [formik.values.parentAccount]
                          : []
                      }
                      onSelectionChange={(keys) => {
                        const value = Array.from(keys)[0];
                        handleParentAccountChange(value);
                      }}
                      isInvalid={
                        formik.touched.parentAccount &&
                        !!formik.errors.parentAccount
                      }
                      errorMessage={
                        formik.touched.parentAccount &&
                        formik.errors.parentAccount
                      }
                      isRequired
                      isLoading={loading}
                      description="Select a parent account to organize your chart of accounts hierarchy"
                      classNames={{
                        label: "!text-gray-700 font-medium",
                        trigger: "h-12 border-gray-300",
                      }}
                    >
                      {parentAccounts.map((account) => (
                        <SelectItem key={account.value} value={account.value}>
                          {account.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  {/* Additional Settings */}
                  <div className="flex gap-4 pt-2">
                    <div className="flex items-center space-x-2">
                      <Switch
                        isSelected={formik.values.isActive}
                        onValueChange={(checked) =>
                          formik.setFieldValue("isActive", checked)
                        }
                        size="sm"
                        color="success"
                      />
                      <span className="text-sm text-gray-700">
                        Active Account
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        isSelected={formik.values.taxReporting}
                        onValueChange={(checked) =>
                          formik.setFieldValue("taxReporting", checked)
                        }
                        size="sm"
                        color="primary"
                      />
                      <span className="text-sm text-gray-700">
                        Tax Reporting
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="pt-2">
                    <Textarea
                      label="Description"
                      placeholder="Enter account description (optional)"
                      labelPlacement="outside"
                      variant="bordered"
                      name="description"
                      value={formik.values.description}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      minRows={3}
                      classNames={{
                        label: "!text-gray-700 font-medium",
                        inputWrapper: "border-gray-300",
                      }}
                    />
                  </div>
                </div>
              </form>
            </DrawerBody>

            <DrawerFooter className="border-t border-gray-200 p-6 bg-gray-50">
              <div className="flex justify-between items-center w-full">
                <div className="text-sm text-gray-500">
                  {formik.values.accountCode && (
                    <span>
                      Account Code: <strong>{formik.values.accountCode}</strong>
                    </span>
                  )}
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="bordered"
                    onPress={() => {
                      formik.resetForm();
                      onClose();
                    }}
                    disabled={formik.isSubmitting}
                    size="lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    type="submit"
                    form="account-form"
                    isLoading={formik.isSubmitting}
                    size="lg"
                    startContent={
                      !formik.isSubmitting && <PlusIcon className="w-4 h-4" />
                    }
                  >
                    {formik.isSubmitting ? "Creating..." : "Create Account"}
                  </Button>
                </div>
              </div>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
