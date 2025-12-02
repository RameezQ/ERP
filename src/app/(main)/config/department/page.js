"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pencil,
  RefreshCcw,
  Trash2,
  Plus,
  Users,
  Building2,
  Save,
  X,
  AlertCircle,
} from "lucide-react";
import { Input, Spinner, Select, SelectItem, Tooltip } from "@heroui/react";

// Components
import ListLayout from "@/components/layouts/ListLayout";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";

// Constants
import { department as metaDepartment } from "@/utils/metaData";

// CRUD Hooks
import { useDepartments, useCompanies } from "@/hooks/useCrud";
import { useAuth } from "@/lib/useAuth";
import InputField from "@/components/reports/InputFiled";

const Page = () => {
  const [inputValue, setInputValue] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { permissions } = useAuth();
  const canEditDepartment = permissions?.hasPermission?.("department.edit");
  const canDeleteDepartment = permissions?.hasPermission?.("department.delete");
  // Use the CRUD hooks
  const { useGetAll, useCreate, useUpdate, useDelete } = useDepartments();
  const { useGetAll: useGetAllCompanies } = useCompanies();

  // Fetch departments
  const {
    data: departmentsData,
    isLoading: loading,
    error,
    refetch,
  } = useGetAll();
  console.log("departmen data ", departmentsData);
  // Fetch companies for the dropdown
  const { data: companiesData, isLoading: companiesLoading } =
    useGetAllCompanies();

  const departments = departmentsData?.departments || [];
  const companies = companiesData?.companies || [];

  // Mutations
  const createMutation = useCreate();
  const updateMutation = useUpdate();
  const deleteMutation = useDelete();

  const isLoading = createMutation.isPending || updateMutation.isPending;
  function handleRefresh() {
    setRefreshing(true);
    refetch().finally(() => setRefreshing(false)); // always reset
  }

  // Handle form submission
  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = inputValue.trim();

    if (!trimmed) {
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          data: {
            title: trimmed,
            companyId: selectedCompany,
          },
        });
        setEditingId(null);
      } else {
        await createMutation.mutateAsync({
          title: trimmed,
          companyId: selectedCompany,
        });
      }
      setInputValue("");
      setSelectedCompany("");
    } catch (error) {
      console.error("Operation failed:", error);
    }
  }

  // Handle delete
  async function handleDelete(id) {
    try {
      setDeletingId(id);
      await deleteMutation.mutateAsync(id);
      setDeletingId(null);
    } catch (error) {
      setDeletingId(null);
      console.error("Delete failed:", error);
    }
  }

  function handleEdit(item) {
    setInputValue(item.title);
    const companyId =
      typeof item.companyId === "string"
        ? item.companyId
        : item.companyId?._id ?? "";
    setSelectedCompany(companyId);
    setEditingId(item._id);
  }

  function handleCancel() {
    setInputValue("");
    setSelectedCompany("");
    setEditingId(null);
  }

  return (
    <ListLayout
      metaData={{
        ...metaDepartment,
      }}
      showBack={true}
      backUrl="/setup"
      showHome={true}
      handleRefresh={handleRefresh}
      actions={<div className="flex gap-3"></div>}
    >
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col xl:flex-row gap-8">
            {/* Left List */}
            <div className="flex-1 space-y-6">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Building2 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {metaDepartment.heading || "Department List"}
                      </h2>
                      <p className="text-blue-100 text-sm">
                        Manage organizational departments
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {loading || refreshing ? (
                    <div className="flex justify-center items-center py-12">
                      <Spinner size="lg" />
                    </div>
                  ) : departments.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <AlertCircle className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 text-lg">
                        No departments added yet.
                      </p>
                      <p className="text-gray-400 text-sm">
                        Create your first department to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-hidden border border-gray-200 rounded-xl">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Department Title
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Company
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Created By
                            </th>
                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          <AnimatePresence>
                            {departments?.map((item, index) => (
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
                                      <Users className="h-4 w-4 text-blue-600" />
                                    </div>
                                    <motion.div
                                      layoutId={`title-${item.title}`}
                                      className="font-medium text-gray-900"
                                    >
                                      {item.title}
                                    </motion.div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600">
                                  {item.companyId?.companyName || "N/A"}
                                </td>
                                <td className="px-6 py-4 text-gray-600">
                                  {item.createdBy?.name || "Unknown"}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex justify-center gap-2">
                                    {canEditDepartment && (
                                      <button
                                        onClick={() => handleEdit(item)}
                                        disabled={deletingId === item._id}
                                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                        title="Edit department"
                                      >
                                        <Pencil size={16} />
                                      </button>
                                    )}
                                    {canDeleteDepartment && (
                                      <button
                                        onClick={() => handleDelete(item._id)}
                                        disabled={deletingId === item._id}
                                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                        title="Delete department"
                                      >
                                        {deletingId === item._id ? (
                                          <Spinner size="sm" />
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
                          ? "Edit Department"
                          : "Create New Department"}
                      </h2>
                      <p className="text-green-100 text-sm">
                        {editingId
                          ? "Update department details"
                          : "Add a new department"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Company Selection */}
                    <div className="space-y-1">
                      <label
                        htmlFor="company"
                        className="block text-sm font-semibold text-gray-700"
                      >
                        Select Company *
                      </label>
                      <Select
                        placeholder="Choose company"
                        selectedKeys={selectedCompany ? [selectedCompany] : []}
                        onSelectionChange={(keys) => {
                          const selectedKey = Array.from(keys)[0];
                          setSelectedCompany(selectedKey || "");
                        }}
                        startContent={<Building2 className="h-4 w-4" />}
                        isLoading={companiesLoading}
                        className="w-full"
                        classNames={{
                          trigger:
                            "h-9 rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                          value: "text-sm font-medium text-gray-700",
                          listbox:
                            "rounded-lg shadow-lg bg-white border border-gray-200 p-1 text-sm",
                          item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
                        }}
                      >
                        {companies.map((company) => (
                          <SelectItem key={company._id} value={company._id}>
                            {company.companyName}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>

                    {/* Department Title */}
                    <div className="space-y-3">
                      <motion.div
                        layoutId={`title-${inputValue}`}
                        className="relative"
                      >
                        <InputField
                          id="department"
                          placeholder="Enter department title"
                          label="Department Title"
                          required
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          className="w-full"
                        />
                      </motion.div>
                    </div>

                    <div className="flex gap-3">
                      <PrimaryButton
                        isLoading={isLoading}
                        type="submit"
                        className="flex-1 flex items-center justify-center gap-2"
                      >
                        <Save size={16} />
                        {editingId ? "Update" : "Save"}
                      </PrimaryButton>

                      {editingId && (
                        <SecButton
                          onPress={handleCancel}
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

export default Page;
