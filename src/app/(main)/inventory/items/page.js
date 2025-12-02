"use client";

import React, { useState } from "react";
import { Package, Plus, Search, Filter, FileDown } from "lucide-react";
import { useInventoryItems, useStockAnalytics } from "@/hooks/useInventory";
import { useSession } from "next-auth/react";
import { useDebounce } from "@/hooks/useDebounce";
import { InventoryItemsTable, StockAnalytics } from "@/components/inventory";
import InventoryItemFormModal from "@/components/inventory/InventoryItemFormModal";
import Pagination from "@/components/ui/Pagination";
import { toast } from "sonner";
import { Button, Input } from "@heroui/react";

const InventoryPage = () => {
  const { data: session } = useSession();
  const [selectedCompany, setSelectedCompany] = useState(
    session?.user?.company?._id || ""
  );

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    category: "",
    supplier: "",
    stockStatus: "",
    isActive: "true",
  });
  const [showForm, setShowForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const debouncedSearch = useDebounce(search, 500);

  const {
    data: itemsData,
    isLoading,
    create,
    update,
    remove,
    refetch,
  } = useInventoryItems({
    search: debouncedSearch,
    page,
    pageSize: 20,
    company: selectedCompany,
    ...filters,
  });

  const { data: analytics, isLoading: analyticsLoading } =
    useStockAnalytics(selectedCompany);

  const items = itemsData?.items || [];
  const pagination = itemsData?.pagination || {};

  const handleSubmit = async (data) => {
    if (selectedItem) {
      // Update
      try {
        await update.mutateAsync({ id: selectedItem._id, data });
        setShowForm(false);
        setSelectedItem(null);
        toast.success("Item updated successfully");
        refetch();
      } catch (error) {
        toast.error(error.message || "Failed to update item");
      }
    } else {
      // Create
      try {
        await create.mutateAsync(data);
        setShowForm(false);
        toast.success("Item created successfully");
        refetch();
      } catch (error) {
        toast.error(error.message || "Failed to create item");
      }
    }
  };

  const handleDelete = async (item) => {
    if (window.confirm(`Are you sure you want to delete ${item.name}?`)) {
      try {
        await remove.mutateAsync(item._id);
        toast.success("Item deleted successfully");
        refetch();
      } catch (error) {
        toast.error(error.message || "Failed to delete item");
      }
    }
  };

  const handleEdit = (item) => {
    setSelectedItem(item);
    setShowForm(true);
  };

  const handleView = (item) => {
    setSelectedItem(item);
    // Could implement a view modal here
    toast.info("View functionality coming soon");
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-8 h-8" />
            Inventory Management
          </h1>
          <p className="text-gray-600 mt-1">
            Manage your inventory items and stock levels
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedItem(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      {/* Analytics */}
      <StockAnalytics data={analytics} isLoading={analyticsLoading} />

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Stock Status Filter */}
          <select
            value={filters.stockStatus}
            onChange={(e) =>
              setFilters({ ...filters, stockStatus: e.target.value })
            }
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Stock Status</option>
            <option value="critical">Critical</option>
            <option value="low">Low Stock</option>
            <option value="normal">Normal</option>
            <option value="overstocked">Overstocked</option>
          </select>

          {/* Active Filter */}
          <select
            value={filters.isActive}
            onChange={(e) =>
              setFilters({ ...filters, isActive: e.target.value })
            }
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          {/* Export Button */}
          <button className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <FileDown className="w-5 h-5" />
            Export
          </button>
        </div>
      </div>

      {/* Items Table */}
      <InventoryItemsTable
        data={items}
        isLoading={isLoading}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Form Modal */}
      <InventoryItemFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setSelectedItem(null);
        }}
        item={selectedItem}
        onSubmit={handleSubmit}
        company={selectedCompany}
        userId={session?.user?.id}
      />
    </div>
  );
};

export default InventoryPage;
