"use client";
import { useState } from "react";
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
  Search,
} from "lucide-react";
import { Input, Spinner, Tooltip } from "@heroui/react";
// Components
import ListLayout from "@/components/layouts/ListLayout";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
// Hooks
import { useDesignations } from "@/hooks/useCrud";
// Constants
import { designation, designation as metaDesignation } from "@/utils/metaData";
import { useAuth } from "@/lib/useAuth";
import InputField from "@/components/reports/InputFiled";

const Page = () => {
  const [inputValue, setInputValue] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const { permissions } = useAuth();
  const canEditDesignation = permissions?.hasPermission?.("designation.edit");
  const canDeleteDesignation =
    permissions?.hasPermission?.("designation.delete");
  // Use the CRUD hook for designations
  const { useGetAll, useCreate, useUpdate, useDelete, invalidateQueries } =
    useDesignations();

  // Fetch designations
  const {
    data: designationsData,
    isLoading: loading,
    error,
    refetch,
  } = useGetAll();

  const designations = designationsData?.designations || [];

  // Mutations
  const createMutation = useCreate();
  const updateMutation = useUpdate();
  const deleteMutation = useDelete();

  const isLoading = createMutation.isPending || updateMutation.isPending;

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
          data: { title: trimmed },
        });
        setEditingId(null);
      } else {
        await createMutation.mutateAsync({ title: trimmed });
      }
      setInputValue("");
    } catch (error) {
      // Error handling is done in the hook
      console.error("Operation failed:", error);
    }
  }

  // Handle delete - Modified to track specific item
  async function handleDelete(id) {
    try {
      setDeletingId(id); // Set which item is being deleted
      await deleteMutation.mutateAsync(id);
      setDeletingId(null); // Clear after success
    } catch (error) {
      setDeletingId(null); // Clear after error
      console.error("Delete failed:", error);
    }
  }

  function handleEdit(item) {
    setInputValue(item.title);
    setEditingId(item._id);
  }
  function handleRefresh() {
    setRefreshing(true);
    set;
    refetch().finally(() => setRefreshing(false)); // always reset
  }

  function handleCancel() {
    setInputValue("");
    setEditingId(null);
  }

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };
  const filteredDesignations = designations.filter((d) =>
    d.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  return (
    <ListLayout
      metaData={designation}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-3">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial sm:min-w-[280px]">
            <InputField
              size="sm"
              placeholder="Search Designation..."
              value={searchTerm}
              onChange={handleSearchChange}
              startContent={<Search size={18} className={`text-gray-400 `} />}
              inputClass="h-[32px]"
              className="h-[32px]"
            />
          </div>
        </div>
      }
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
                        {metaDesignation.heading || "Designation List"}
                      </h2>
                      <p className="text-blue-100 text-sm">
                        Manage organizational designations
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  {loading || refreshing ? (
                    <div className="flex justify-center items-center py-12">
                      <Spinner size="lg" />
                    </div>
                  ) : designations.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                        <AlertCircle className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 text-lg">
                        No designations added yet.
                      </p>
                      <p className="text-gray-400 text-sm">
                        Create your first designation to get started.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="overflow-hidden border border-gray-200 rounded-xl">
                        <table className="w-full">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Designation Title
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
                              {filteredDesignations?.map((item, index) => (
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
                                    {item.createdBy?.name || "Unknown"}
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex justify-center gap-2">
                                      {canEditDesignation && (
                                        <button
                                          onClick={() => handleEdit(item)}
                                          disabled={deletingId === item._id} // Only disable if this specific item is being deleted
                                          className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                          title="Edit designation"
                                        >
                                          <Pencil size={16} />
                                        </button>
                                      )}
                                      {canDeleteDesignation && (
                                        <button
                                          onClick={() => handleDelete(item._id)}
                                          disabled={deletingId === item._id} // Only disable this specific button
                                          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                          title="Delete designation"
                                        >
                                          {deletingId === item._id ? ( // Only show spinner for this specific item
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
                          ? "Edit Designation"
                          : "Create New Designation"}
                      </h2>
                      <p className="text-green-100 text-sm">
                        {editingId
                          ? "Update designation details"
                          : "Add a new designation"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-3">
                      <motion.div
                        layoutId={`title-${inputValue}`}
                        className="relative"
                      >
                        <InputField
                          id="designation"
                          placeholder="Enter designation title"
                          label="Designation Title"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          className="w-full"
                          required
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
