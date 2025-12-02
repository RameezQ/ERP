"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pencil,
  RefreshCcw,
  Trash2,
  Plus,
  GraduationCap,
  Save,
  X,
  AlertCircle,
} from "lucide-react";
import { Input, Spinner, Tooltip } from "@heroui/react";

import ListLayout from "@/components/layouts/ListLayout";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";

import { useSkills } from "@/hooks/useCrud";
import { skill as skillMeta } from "@/utils/metaData";

const Page = () => {
  const [inputValue, setInputValue] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const { useGetAll, useCreate, useUpdate, useDelete } = useSkills();

  const { data: skillsData, isLoading: loading, error, refetch } = useGetAll();
  const skills = skillsData?.skills || [];

  const createMutation = useCreate();
  const updateMutation = useUpdate();
  const deleteMutation = useDelete();

  const isLoading = createMutation.isPending || updateMutation.isPending;

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: { title: trimmed } });
        setEditingId(null);
      } else {
        await createMutation.mutateAsync({ title: trimmed });
      }
      setInputValue("");
    } catch (err) {
      console.error("Operation failed:", err);
    }
  }

  async function handleDelete(id) {
    try {
      setDeletingId(id);
      await deleteMutation.mutateAsync(id);
      setDeletingId(null);
    } catch (err) {
      setDeletingId(null);
      console.error("Delete failed:", err);
    }
  }

  function handleEdit(item) {
    setInputValue(item.title);
    setEditingId(item._id);
  }

  function handleRefresh() {
    setRefreshing(true);
    refetch().finally(() => setRefreshing(false));
  }

  function handleCancel() {
    setInputValue("");
    setEditingId(null);
  }

  return (
    <ListLayout metaData={skillMeta} showBack={true} showHome={true}
      actions={
        <div className="flex gap-3">
          <Tooltip content="Refresh List" showArrow={true} closeDelay={100}>
            <SecButton size="sm" onPress={handleRefresh} className="flex items-center gap-2">
              <RefreshCcw size={16} />
              Refresh
            </SecButton>
          </Tooltip>
        </div>
      }
    >
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Skills</h1>
              <p className="text-gray-500">Create and manage skills</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              <span>Failed to load skills. Please try again.</span>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
            {/* Left list */}
            <div className="w-full">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <GraduationCap className="h-5 w-5 text-blue-600" />
                    </div>
                    <h2 className="text-lg font-semibold text-gray-900">Skill List</h2>
                  </div>
                </div>

                <div className="p-0">
                  {loading ? (
                    <div className="flex items-center justify-center p-10">
                      <Spinner size="lg" />
                    </div>
                  ) : skills.length === 0 ? (
                    <div className="p-10 text-center text-gray-500">
                      No skills found. Create your first one on the right.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Title</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Created By</th>
                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          <AnimatePresence>
                            {skills?.map((item, index) => (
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
                                      <GraduationCap className="h-4 w-4 text-blue-600" />
                                    </div>
                                    <motion.div layoutId={`title-${item.title}`} className="font-medium text-gray-900">
                                      {item.title}
                                    </motion.div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600">{item.createdBy?.name || "Unknown"}</td>
                                <td className="px-6 py-4">
                                  <div className="flex justify-center gap-2">
                                    <button
                                      onClick={() => handleEdit(item)}
                                      disabled={deletingId === item._id}
                                      className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                      title="Edit skill"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                    <button
                                      onClick={() => handleDelete(item._id)}
                                      disabled={deletingId === item._id}
                                      className="p-2 text-red-600 hover:text-red-800 hover:bg-red-100 rounded-lg transition-colors duration-200 disabled:opacity-50"
                                      title="Delete skill"
                                    >
                                      {deletingId === item._id ? <Spinner size="sm" /> : <Trash2 size={16} />}
                                    </button>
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

            {/* Right form */}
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
                        {editingId ? "Edit Skill" : "Create New Skill"}
                      </h2>
                      <p className="text-green-100 text-sm">
                        {editingId ? "Update skill details" : "Add a new skill"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-3">
                      <label htmlFor="skill" className="block text-sm font-semibold text-gray-700">
                        Skill Title *
                      </label>
                      <motion.div layoutId={`title-${inputValue}`} className="relative">
                        <Input
                          id="skill"
                          placeholder="Enter skill title"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          className="w-full"
                          required
                        />
                      </motion.div>
                    </div>

                    <div className="flex gap-3">
                      <PrimaryButton isLoading={isLoading} type="submit" className="flex-1 flex items-center justify-center gap-2">
                        <Save size={16} />
                        {editingId ? "Update" : "Save"}
                      </PrimaryButton>

                      {editingId && (
                        <SecButton onPress={handleCancel} className="flex items-center justify-center gap-2 px-4">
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

