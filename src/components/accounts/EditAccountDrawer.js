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
  Switch,
} from "@heroui/react";
import { useFormik } from "formik";
import * as Yup from "yup";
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
    { value: "owners_equity", label: "Owner's Equity" },
    { value: "retained_earnings", label: "Retained Earnings" },
    { value: "common_stock", label: "Common Stock" },
  ],
  revenue: [
    { value: "sales_revenue", label: "Sales Revenue" },
    { value: "service_revenue", label: "Service Revenue" },
    { value: "other_revenue", label: "Other Revenue" },
  ],
  expense: [
    { value: "operating_expense", label: "Operating Expense" },
    { value: "cost_of_goods_sold", label: "Cost of Goods Sold" },
    { value: "other_expense", label: "Other Expense" },
  ],
};

export default function EditAccountDrawer({
  isOpen,
  onOpenChange,
  onSuccess,
  account,
}) {
  const { currentCompanyId } = useCompanyContext();
  const [availableDetailTypes, setAvailableDetailTypes] = useState([]);
  const [parentAccounts, setParentAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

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
        // Filter out the current account being edited and its descendants
        const filteredAccounts = data.accounts.filter(
          (acc) =>
            acc._id !== account?._id &&
            !isDescendantOf(acc._id, account?._id, data.accounts)
        );

        const parentOptions = [
          { value: "none", label: "None (Top Level Account)", code: "" },
          ...filteredAccounts.map((acc) => ({
            value: acc._id,
            label: `${acc.accountCode} - ${acc.accountName}`,
            code: acc.accountCode,
            type: acc.accountType,
          })),
        ];

        setParentAccounts(parentOptions);
      }
    } catch (error) {
      console.error("Error fetching parent accounts:", error);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to check if an account is a descendant
  const isDescendantOf = (accountId, potentialAncestorId, allAccounts) => {
    const acc = allAccounts.find((a) => a._id === accountId);
    if (!acc || !acc.parentAccount) return false;
    if (acc.parentAccount === potentialAncestorId) return true;
    return isDescendantOf(acc.parentAccount, potentialAncestorId, allAccounts);
  };

  // Update detail types when account type changes
  const handleAccountTypeChange = (value) => {
    formik.setFieldValue("accountType", value);
    formik.setFieldValue("detailType", ""); // Reset detail type
    formik.setFieldValue("parentAccount", ""); // Reset parent account selection
    setAvailableDetailTypes(detailTypes[value] || []);

    setParentAccounts([
      {
        value: "",
        label: "Loading parent accounts...",
        code: "",
        disabled: true,
      },
    ]);

    fetchParentAccounts(value);
  };

  // Initialize form when account changes
  useEffect(() => {
    if (account && isOpen) {
      setAvailableDetailTypes(detailTypes[account.accountType] || []);
      fetchParentAccounts(account.accountType);
    }
  }, [account, isOpen]);

  const formik = useFormik({
    initialValues: {
      accountType: account?.accountType || "",
      detailType: account?.detailType || "",
      accountName: account?.accountName || "",
      accountCode: account?.accountCode || "",
      parentAccount: account?.parentAccount || "none",
      description: account?.description || "",
      isActive: account?.isActive !== false,
      taxReporting: account?.taxReporting === true,
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      accountType: Yup.string().required("Account type is required"),
      detailType: Yup.string().required("Detail type is required"),
      accountName: Yup.string().required("Account name is required"),
      accountCode: Yup.string().required("Account code is required"),
      parentAccount: Yup.string().required(
        "Parent account selection is required"
      ),
    }),
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        const response = await fetch(`/api/accounts/${account._id}`, {
          method: "PUT",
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
          toast.success("Account updated successfully!");
          formik.resetForm();
          onOpenChange(false);
          if (onSuccess) onSuccess();
        } else {
          toast.error(data.error || "Failed to update account");
        }
      } catch (error) {
        console.error("Error updating account:", error);
        toast.error("An unexpected error occurred");
      } finally {
        setSubmitting(false);
      }
    },
  });

  if (!account) return null;

  return (
    <Drawer isOpen={isOpen} onOpenChange={onOpenChange} size="lg">
      <DrawerContent>
        <DrawerHeader className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold">Edit Account</h2>
          <p className="text-sm text-gray-600">
            Update account information for {account.accountName}
          </p>
        </DrawerHeader>

        <DrawerBody>
          <form onSubmit={formik.handleSubmit} className="space-y-6">
            {/* Account Type */}
            <Select
              label="Account Type"
              placeholder="Select account type"
              selectedKeys={
                formik.values.accountType ? [formik.values.accountType] : []
              }
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                handleAccountTypeChange(value);
              }}
              isInvalid={
                formik.touched.accountType && formik.errors.accountType
              }
              errorMessage={
                formik.touched.accountType && formik.errors.accountType
              }
            >
              {accountTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </Select>

            {/* Detail Type */}
            <Select
              label="Detail Type"
              placeholder="Select detail type"
              selectedKeys={
                formik.values.detailType ? [formik.values.detailType] : []
              }
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                formik.setFieldValue("detailType", value);
              }}
              isDisabled={!formik.values.accountType}
              isInvalid={formik.touched.detailType && formik.errors.detailType}
              errorMessage={
                formik.touched.detailType && formik.errors.detailType
              }
            >
              {availableDetailTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </Select>

            {/* Account Name */}
            <Input
              label="Account Name"
              placeholder="Enter account name"
              name="accountName"
              value={formik.values.accountName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              isInvalid={
                formik.touched.accountName && formik.errors.accountName
              }
              errorMessage={
                formik.touched.accountName && formik.errors.accountName
              }
            />

            {/* Account Code */}
            <Input
              label="Account Code"
              placeholder="Enter account code"
              name="accountCode"
              value={formik.values.accountCode}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              readOnly
              isInvalid={
                formik.touched.accountCode && formik.errors.accountCode
              }
              errorMessage={
                formik.touched.accountCode && formik.errors.accountCode
              }
            />

            {/* Parent Account */}
            <Select
              label="Parent Account"
              placeholder="Select parent account"
              selectedKeys={
                formik.values.parentAccount ? [formik.values.parentAccount] : []
              }
              onSelectionChange={(keys) => {
                const value = Array.from(keys)[0];
                formik.setFieldValue("parentAccount", value);
              }}
              isLoading={loading}
              isInvalid={
                formik.touched.parentAccount && formik.errors.parentAccount
              }
              errorMessage={
                formik.touched.parentAccount && formik.errors.parentAccount
              }
            >
              {parentAccounts.map((parent) => (
                <SelectItem
                  key={parent.value}
                  value={parent.value}
                  isDisabled={parent.disabled}
                >
                  {parent.label}
                </SelectItem>
              ))}
            </Select>

            {/* Description */}
            <Textarea
              label="Description (Optional)"
              placeholder="Enter account description"
              name="description"
              value={formik.values.description}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
            />

            {/* Switches */}
            <div className="flex gap-6">
              <Switch
                isSelected={formik.values.isActive}
                onValueChange={(value) =>
                  formik.setFieldValue("isActive", value)
                }
              >
                Active Account
              </Switch>
              <Switch
                isSelected={formik.values.taxReporting}
                onValueChange={(value) =>
                  formik.setFieldValue("taxReporting", value)
                }
              >
                Tax Reporting
              </Switch>
            </div>
          </form>
        </DrawerBody>

        <DrawerFooter>
          <Button variant="bordered" onPress={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            color="primary"
            onPress={formik.handleSubmit}
            isLoading={formik.isSubmitting}
            isDisabled={!formik.isValid}
          >
            Update Account
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
