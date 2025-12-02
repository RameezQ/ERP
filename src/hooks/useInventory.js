// src/hooks/useInventory.js
import { useCrud } from "./useCrud";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Custom hooks for inventory management

// Items
export const useInventoryItems = (filters = {}) => {
  return useCrud("inventoryItems", "/api/inventory/items", {
    defaultFilters: filters,
  });
};

// Categories
export const useInventoryCategories = (filters = {}) => {
  return useCrud("inventoryCategories", "/api/inventory/categories", {
    defaultFilters: filters,
  });
};

// Suppliers
export const useInventorySuppliers = (filters = {}) => {
  return useCrud("inventorySuppliers", "/api/inventory/suppliers", {
    defaultFilters: filters,
  });
};

// Transactions
export const useInventoryTransactions = (filters = {}) => {
  return useCrud("inventoryTransactions", "/api/inventory/transactions", {
    defaultFilters: filters,
  });
};

// Stock Analytics Hook
export const useStockAnalytics = (company) => {
  return useQuery({
    queryKey: ["stockAnalytics", company],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (company) params.append("company", company);

      const response = await fetch(`/api/inventory/items?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch items");

      const data = await response.json();
      const items = data.items || [];

      // Calculate analytics
      const totalItems = items.length;
      const totalValue = items.reduce(
        (sum, item) => sum + (item.currentStock * item.costPrice || 0),
        0
      );
      const lowStockItems = items.filter(
        (item) => item.currentStock <= item.minStockLevel
      ).length;
      const criticalStockItems = items.filter(
        (item) => item.currentStock <= item.reorderLevel
      ).length;
      const overstockedItems = items.filter(
        (item) => item.currentStock >= item.maxStockLevel
      ).length;
      const outOfStockItems = items.filter(
        (item) => item.currentStock === 0
      ).length;

      return {
        totalItems,
        totalValue,
        lowStockItems,
        criticalStockItems,
        overstockedItems,
        outOfStockItems,
        items,
      };
    },
    enabled: !!company,
  });
};

// Stock Movement Hook
export const useStockMovement = () => {
  const queryClient = useQueryClient();

  const adjustStock = useMutation({
    mutationFn: async ({
      itemId,
      quantity,
      type,
      reason,
      company,
      createdBy,
    }) => {
      const response = await fetch("/api/inventory/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item: itemId,
          type: type || "adjustment",
          quantity,
          reason,
          company,
          createdBy,
          transactionDate: new Date(),
          status: "completed",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to adjust stock");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryTransactions"] });
      queryClient.invalidateQueries({ queryKey: ["stockAnalytics"] });
      toast.success("Stock adjusted successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to adjust stock");
    },
  });

  const transferStock = useMutation({
    mutationFn: async ({
      itemId,
      quantity,
      fromLocation,
      toLocation,
      reason,
      company,
      createdBy,
    }) => {
      const response = await fetch("/api/inventory/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item: itemId,
          type: "transfer",
          quantity,
          fromLocation,
          toLocation,
          reason,
          company,
          createdBy,
          transactionDate: new Date(),
          status: "completed",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to transfer stock");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventoryItems"] });
      queryClient.invalidateQueries({ queryKey: ["inventoryTransactions"] });
      toast.success("Stock transferred successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to transfer stock");
    },
  });

  return {
    adjustStock,
    transferStock,
  };
};

// Low Stock Alert Hook
export const useLowStockAlerts = (company) => {
  return useQuery({
    queryKey: ["lowStockAlerts", company],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (company) params.append("company", company);

      const response = await fetch(`/api/inventory/items?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch items");

      const data = await response.json();
      const items = data.items || [];

      const criticalItems = items.filter(
        (item) => item.currentStock <= item.reorderLevel && item.isActive
      );
      const lowStockItems = items.filter(
        (item) =>
          item.currentStock > item.reorderLevel &&
          item.currentStock <= item.minStockLevel &&
          item.isActive
      );

      return {
        critical: criticalItems,
        low: lowStockItems,
        total: criticalItems.length + lowStockItems.length,
      };
    },
    enabled: !!company,
    refetchInterval: 60000, // Refetch every minute
  });
};

export default {
  useInventoryItems,
  useInventoryCategories,
  useInventorySuppliers,
  useInventoryTransactions,
  useStockAnalytics,
  useStockMovement,
  useLowStockAlerts,
};
