"use client";

import React, { useState } from "react";
import { Folder, Plus, Search } from "lucide-react";
import { useInventoryCategories } from "@/hooks/useInventory";
import { useSession } from "next-auth/react";
import { useDebounce } from "@/hooks/useDebounce";
import CategoryFormModal from "@/components/inventory/CategoryFormModal";
import { toast } from "sonner";
import { Button, Input } from "@heroui/react";

const CategoriesPage = () => {
  const { data: session } = useSession();
  const [selectedCompany] = useState(session?.user?.company?._id || "");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const debouncedSearch = useDebounce(search, 500);

  const {
    data: categoriesData,
    isLoading,
    create,
    update,
    remove,
    refetch,
  } = useInventoryCategories({
    search: debouncedSearch,
    company: selectedCompany,
  });

  const categories = categoriesData?.categories || [];

  const handleSubmit = async (data) => {
    try {
      if (selectedCategory) {
        await update.mutateAsync({
          id: selectedCategory._id,
          data,
        });
        toast.success("Category updated successfully");
      } else {
        await create.mutateAsync(data);
        toast.success("Category created successfully");
      }
      setShowForm(false);
      setSelectedCategory(null);
      refetch();
    } catch (error) {
      toast.error(error.message || "Failed to save category");
    }
  };

  const handleEdit = (category) => {
    setSelectedCategory(category);
    setShowForm(true);
  };

  const handleDelete = async (category) => {
    if (window.confirm(`Are you sure you want to delete ${category.name}?`)) {
      try {
        await remove.mutateAsync(category._id);
        toast.success("Category deleted successfully");
        refetch();
      } catch (error) {
        toast.error(error.message || "Failed to delete category");
      }
    }
  };
   

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Folder className="w-8 h-8" />
            Inventory Categories
          </h1>
          <p className="text-gray-600 mt-1">Organize your inventory items</p>
        </div>
        <button
          onClick={() => {
            setSelectedCategory(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Category
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <p>Loading...</p>
        ) : categories.length === 0 ? (
          <p className="col-span-full text-center py-8 text-gray-500">
            No categories found
          </p>
        ) : (
          categories.map((category) => (
            <div
              key={category._id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Folder className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">
                    {category.name}
                  </h3>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs ${
                    category.isActive
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {category.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              {category.code && (
                <p className="text-sm text-gray-600 mb-2">
                  Code: {category.code}
                </p>
              )}
              {category.description && (
                <p className="text-sm text-gray-600 mb-3">
                  {category.description}
                </p>
              )}
              {category.parent && (
                <p className="text-sm text-gray-500 mb-3">
                  Parent: {category.parent.name}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(category)}
                  className="flex-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(category)}
                  className="flex-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Form Modal */}
      <CategoryFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setSelectedCategory(null);
        }}
        category={selectedCategory}
        onSubmit={handleSubmit}
        company={selectedCompany}
        userId={session?.user?.id}
        categories={categories}
      />
    </div>
  );
};

export default CategoriesPage;
