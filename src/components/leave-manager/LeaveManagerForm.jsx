"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pencil,
  RefreshCcw,
  Trash2,
  Plus,
  Building2,
  Save,
  X,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Input,
  Spinner,
  Select,
  SelectItem,
  Tooltip,
  useCalendarContext,
} from "@heroui/react";

// Components
import ListLayout from "@/components/layouts/ListLayout";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import InputField from "@/components/reports/InputFiled";
import { useCompanyContext } from "@/providers/CompanyProvider";
// CRUD Hooks
import { useCompanies } from "@/hooks/useCrud";
import { useAuth } from "@/lib/useAuth";
import apiClient from "@/lib/api/apiClient";
import { toast } from "sonner";
import { LeavesMetaData } from "@/utils/metaData";

const LeaveManagerForm = () => {
  // Form states
  const [inputValue, setInputValue] = useState("");
  const [totalDays, setTotalDays] = useState("");
  const [description, setDescription] = useState("");
  const { currentCompany } = useCompanyContext();
  const [selectedCompany, setSelectedCompany] = useState("");
  const [isPaid, setIsPaid] = useState(true);
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [carryForward, setCarryForward] = useState(false);
  const [maxCarryForwardDays, setMaxCarryForwardDays] = useState("");

  // UI states
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { useGetAll: useGetAllCompanies } = useCompanies();
  const { data: companiesData, isLoading: companiesLoading } =
    useGetAllCompanies();
  const { permissions } = useAuth();

  const companies = companiesData?.companies || [];
  const canEdit = permissions?.hasPermission?.("leaves-type.edit");
  const canDelete = permissions?.hasPermission?.("leaves-type.delete");
  const canCreate = permissions?.hasPermission?.("leaves-type.create");
  console.log(canEdit);
  // Fetch leave types
  const fetchLeaveTypes = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/leave-types", {
        params: { pageSize: 100, company: currentCompany?._id || "" },
      });
      if (response.data?.success) {
        setLeaveTypes(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching leave types:", error);
      toast.error("Failed to fetch leave types");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
  }, [currentCompany]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!inputValue.trim()) {
      toast.error("Leave type title is required");
      return;
    }

    if (!selectedCompany) {
      toast.error("Please select a company");
      return;
    }

    if (!totalDays || totalDays <= 0) {
      toast.error("Total days must be greater than 0");
      return;
    }

    if (carryForward && (!maxCarryForwardDays || maxCarryForwardDays <= 0)) {
      toast.error("Max carry forward days must be greater than 0 if enabled");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        title: inputValue.trim(),
        description: description.trim(),
        totalDays: parseInt(totalDays),
        company: selectedCompany,
        isPaid,
        requiresApproval,
        carryForward,
        maxCarryForwardDays: carryForward ? parseInt(maxCarryForwardDays) : 0,
      };

      if (editingId) {
        await apiClient.put(`/leave-types?id=${editingId}`, payload);
        toast.success("Leave type updated successfully");
      } else {
        await apiClient.post("/leave-types", payload);
        toast.success("Leave type created successfully");
      }

      resetForm();
      await fetchLeaveTypes();
    } catch (error) {
      console.error("Error:", error);
      const errorMessage =
        error.response?.data?.error || "Operation failed. Please try again.";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setInputValue(item.title);
    setDescription(item.description || "");
    setTotalDays(item.totalDays);
    setIsPaid(item.isPaid !== false);
    setRequiresApproval(item.requiresApproval !== false);
    setCarryForward(item.carryForward === true);
    setMaxCarryForwardDays(item.maxCarryForwardDays || "");

    const company =
      typeof item.company === "string" ? item.company : item.company?._id ?? "";
    setSelectedCompany(company);
    setEditingId(item._id);
  };

  const handleDelete = async (id) => {
    try {
      setDeletingId(id);
      await apiClient.delete(`/leave-types?id=${id}`);
      toast.success("Leave type deleted successfully");
      await fetchLeaveTypes();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete leave type");
    } finally {
      setDeletingId(null);
    }
  };

  const resetForm = () => {
    setInputValue("");
    setDescription("");
    setTotalDays("");
    setIsPaid(true);
    setRequiresApproval(true);
    setCarryForward(false);
    setMaxCarryForwardDays("");
    setEditingId(null);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLeaveTypes();
    setRefreshing(false);
  };

  return (
    <ListLayout
      metaData={LeavesMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={<div className="flex gap-3"></div>}
    >
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col xl:flex-row gap-8">
            {/* Left List */}
            <div className="flex-1 space-y-6">
              {/* ... existing list rendering ... */}
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        Leave Types
                      </h2>
                      <p className="text-blue-100 text-sm">
                        Manage leave types for your organization
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {loading || refreshing ? (
                    <div className="flex justify-center items-center py-12">
                      <Spinner size="lg" />
                    </div>
                  ) : leaveTypes.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <AlertCircle className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 text-lg">
                        No leave types added yet.
                      </p>
                      <p className="text-gray-400 text-sm">
                        Create your first leave type to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-hidden border border-gray-200 rounded-xl">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Leave Type
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Total Days
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Company
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Type
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Carry Forward
                            </th>
                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          <AnimatePresence>
                            {leaveTypes?.map((item, index) => (
                              <motion.tr
                                key={item._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ delay: index * 0.1 }}
                                className="hover:bg-gray-50 transition-colors duration-200"
                              >
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                      <Building2 className="h-4 w-4 text-blue-600" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-gray-900">
                                        {item.title}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-gray-600">
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                    {item.totalDays} days
                                  </span>
                                </td>
                                <td className="px-4 py-4 text-gray-600 text-sm">
                                  {typeof item.company === "object" &&
                                  item.company?.companyName
                                    ? item.company.companyName
                                    : typeof item.company === "string"
                                    ? companies.find(
                                        (c) => c._id === item.company
                                      )?.companyName || "Unknown"
                                    : "N/A"}
                                </td>
                                <td className="px-4 py-4 text-gray-600">
                                  <span
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                                      item.isPaid
                                        ? "bg-green-100 text-green-700"
                                        : "bg-orange-100 text-orange-700"
                                    }`}
                                  >
                                    {item.isPaid ? "Paid" : "Unpaid"}
                                  </span>
                                </td>
                                <td className="px-4 py-4 text-gray-600">
                                  {item.carryForward ? (
                                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                                      Yes ({item.maxCarryForwardDays} days)
                                    </span>
                                  ) : (
                                    <span className="text-gray-500">No</span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex justify-center gap-2">
                                    {canEdit && (
                                      <button
                                        onClick={() => handleEdit(item)}
                                        disabled={deletingId === item._id}
                                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                        title="Edit leave type"
                                      >
                                        <Pencil size={16} />
                                      </button>
                                    )}
                                    {canDelete && (
                                      <button
                                        onClick={() => handleDelete(item._id)}
                                        disabled={deletingId === item._id}
                                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                        title="Delete leave type"
                                      >
                                        {deletingId === item._id ? (
                                          <Loader2
                                            size={16}
                                            className="animate-spin"
                                          />
                                        ) : (
                                          <Trash2 size={16} />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </motion.tr>
                            ))}
                          </AnimatePresence>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Form */}
            <div className="w-full xl:w-96">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden sticky top-6">
                <div className="bg-gradient-to-r from-green-600 to-green-700 p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      {editingId ? (
                        <Pencil className="h-6 w-6 text-white" />
                      ) : (
                        <Plus className="h-6 w-6 text-white" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {editingId
                          ? "Edit Leave Type"
                          : "Create New Leave Type"}
                      </h2>
                      <p className="text-green-100 text-sm">
                        {editingId
                          ? "Update leave type details"
                          : "Add a new leave type"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Company Selection */}
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        Select Company *
                      </label>
                      <Select
                        placeholder="Choose company"
                        selectedKeys={selectedCompany ? [selectedCompany] : []}
                        onSelectionChange={(keys) => {
                          const selectedKey = Array.from(keys)[0];
                          setSelectedCompany(selectedKey || "");
                        }}
                        isLoading={companiesLoading}
                        className="w-full"
                      >
                        {companies.map((company) => (
                          <SelectItem key={company._id} value={company._id}>
                            {company.companyName}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>

                    {/* Leave Type Title */}
                    <InputField
                      placeholder="e.g., Annual Leave, Sick Leave"
                      label="Leave Type Title *"
                      required
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      className="w-full"
                    />

                    {/* Total Days */}
                    <InputField
                      placeholder="e.g., 20"
                      label="Total Days *"
                      type="number"
                      min="1"
                      required
                      value={totalDays}
                      onChange={(e) => setTotalDays(e.target.value)}
                      className="w-full"
                    />

                    {/* Is Paid */}
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        Leave Type
                      </label>
                      <Select
                        selectedKeys={[isPaid ? "paid" : "unpaid"]}
                        onSelectionChange={(keys) => {
                          const value = Array.from(keys)[0];
                          setIsPaid(value === "paid");
                        }}
                        className="w-full"
                      >
                        <SelectItem key="unpaid" value="unpaid">
                          Unpaid Leave
                        </SelectItem>
                        <SelectItem key="paid" value="paid">
                          Paid Leave
                        </SelectItem>
                      </Select>
                    </div>

                    {/* Carry Forward */}
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        Carry Forward
                      </label>
                      <Select
                        selectedKeys={[carryForward ? "yes" : "no"]}
                        onSelectionChange={(keys) => {
                          const value = Array.from(keys)[0];
                          setCarryForward(value === "yes");
                        }}
                        className="w-full"
                      >
                        <SelectItem key="no" value="no">
                          No
                        </SelectItem>
                        <SelectItem key="yes" value="yes">
                          Yes
                        </SelectItem>
                      </Select>
                    </div>

                    {/* Max Carry Forward Days (conditional) */}
                    {carryForward && (
                      <InputField
                        placeholder="e.g., 5"
                        label="Max Carry Forward Days *"
                        type="number"
                        min="1"
                        required
                        value={maxCarryForwardDays}
                        onChange={(e) => setMaxCarryForwardDays(e.target.value)}
                        className="w-full"
                      />
                    )}

                    {/* Submit Buttons */}
                    <div className="flex gap-3">
                      <PrimaryButton
                        isLoading={isSubmitting}
                        type="submit"
                        className="flex-1 flex items-center justify-center gap-2"
                      >
                        <Save size={16} />
                        {editingId ? "Update" : "Save"}
                      </PrimaryButton>

                      {editingId && (
                        <SecButton
                          onPress={resetForm}
                          className="flex items-center justify-center gap-2 px-4"
                        >
                          <X size={16} />
                          Cancel
                        </SecButton>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ListLayout>
  );
};

export default LeaveManagerForm;
