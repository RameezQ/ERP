"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useState, useCallback } from "react";
import apiClient from "@/lib/api/apiClient";

export const useFeedbackTemplates = (options = {}) => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const resource = options.resource || "feedback-templates";

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    category: "",
    tags: [],
    sortBy: "createdAt",
    sortOrder: "desc",
    page: 1,
    limit: 10,
    ...options.defaultFilters,
  });

  // Query key for caching
  const queryKey = [resource, filters];

  // Fetch all templates with filters
  const {
    data: templatesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const searchParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
          if (Array.isArray(value)) {
            value.forEach((v) => searchParams.append(key, v));
          } else {
            searchParams.append(key, value.toString());
          }
        }
      });

      const response = await apiClient.get(
        `${resource}?${searchParams.toString()}`
      );
      return response.data;
    },
    enabled: options.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });

  // Fetch single template by ID
  const useTemplate = (id) => {
    return useQuery({
      queryKey: [`${resource}-template`, id],
      queryFn: async () => {
        if (!id) return null;
        const response = await apiClient.get(`${resource}/${id}`);
        return response.data.result;
      },
      enabled: !!id,
      staleTime: 5 * 60 * 1000,
    });
  };

  // Create template mutation
  const createTemplate = useMutation({
    mutationFn: async (templateData) => {
      const payload = {
        ...templateData,
        createdBy: userId,
      };
      const response = await apiClient.post(resource, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-templates"] });
      toast.success("Feedback template created successfully!", {
        description: `Template "${data.result.feedbackName}" has been created.`,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to create template";
      toast.error("Failed to create feedback template", {
        description: message,
      });
    },
  });

  // Update template mutation
  const updateTemplate = useMutation({
    mutationFn: async ({ id, data: templateData }) => {
      const payload = {
        ...templateData,
        updatedBy: userId,
      };
      const response = await apiClient.put(`${resource}/${id}`, payload);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      queryClient.invalidateQueries({
        queryKey: [`${resource}-template`, variables.id],
      });
      toast.success("Feedback template updated successfully!", {
        description: `Template "${data.result.feedbackName}" has been updated.`,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to update template";
      toast.error("Failed to update feedback template", {
        description: message,
      });
    },
  });

  // Delete template mutation (soft delete)
  const deleteTemplate = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.delete(
        `${resource}/${id}?deletedBy=${userId}`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success("Feedback template deleted successfully");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to delete template";
      toast.error("Failed to delete feedback template", {
        description: message,
      });
    },
  });

  // Clone template mutation
  const cloneTemplate = useMutation({
    mutationFn: async ({ id, newName }) => {
      // First fetch the original template
      const originalResponse = await apiClient.get(`${resource}/${id}`);
      const original = originalResponse.data.result;

      // Create cloned template data
      const clonedData = {
        ...original,
        feedbackName: newName || `${original.feedbackName} (Copy)`,
        status: "draft",
        createdBy: userId,
        updatedBy: userId,
        clonedFrom: id,
        // Reset stats
        stats: {
          totalViews: 0,
          totalSubmissions: 0,
          completionRate: 0,
          averageTimeToComplete: 0,
        },
      };

      // Remove fields that shouldn't be cloned
      delete clonedData._id;
      delete clonedData.createdAt;
      delete clonedData.updatedAt;
      delete clonedData.publishedAt;
      delete clonedData.archivedAt;

      const response = await apiClient.post(resource, clonedData);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success("Feedback template cloned successfully!", {
        description: `New template "${data.result.feedbackName}" has been created.`,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to clone template";
      toast.error("Failed to clone feedback template", {
        description: message,
      });
    },
  });

  // Publish template (change status to active)
  const publishTemplate = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.put(`${resource}/${id}`, {
        status: "active",
        updatedBy: userId,
        publishedAt: new Date(),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success("Feedback template published successfully!", {
        description: `Template "${data.result.feedbackName}" is now active.`,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to publish template";
      toast.error("Failed to publish feedback template", {
        description: message,
      });
    },
  });

  // Archive template
  const archiveTemplate = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.put(`${resource}/${id}`, {
        status: "archived",
        updatedBy: userId,
        archivedAt: new Date(),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success("Feedback template archived successfully!", {
        description: `Template "${data.result.feedbackName}" has been archived.`,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to archive template";
      toast.error("Failed to archive feedback template", {
        description: message,
      });
    },
  });

  // Filter management functions
  const updateFilters = useCallback((newFilters) => {
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
      page: newFilters.page || 1, // Reset to first page when filters change
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      search: "",
      status: "",
      category: "",
      tags: [],
      sortBy: "createdAt",
      sortOrder: "desc",
      page: 1,
      limit: 10,
      ...options.defaultFilters,
    });
  }, [options.defaultFilters]);

  const searchTemplates = useCallback(
    (searchTerm) => {
      updateFilters({ search: searchTerm, page: 1 });
    },
    [updateFilters]
  );

  const filterByStatus = useCallback(
    (status) => {
      updateFilters({ status, page: 1 });
    },
    [updateFilters]
  );

  const filterByCategory = useCallback(
    (category) => {
      updateFilters({ category, page: 1 });
    },
    [updateFilters]
  );

  const sortTemplates = useCallback(
    (sortBy, sortOrder = "desc") => {
      updateFilters({ sortBy, sortOrder, page: 1 });
    },
    [updateFilters]
  );

  const changePage = useCallback(
    (page) => {
      updateFilters({ page });
    },
    [updateFilters]
  );

  // Get template statistics
  const getTemplateStats = useCallback(async () => {
    try {
      const response = await apiClient.get(`${resource}/stats`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch template stats:", error);
      return null;
    }
  }, []);

  // Bulk operations
  const bulkDelete = useMutation({
    mutationFn: async (templateIds) => {
      const promises = templateIds.map((id) =>
        apiClient.delete(`${resource}/${id}?deletedBy=${userId}`)
      );
      await Promise.all(promises);
      return { deletedCount: templateIds.length };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success(`Successfully deleted ${data.deletedCount} templates`);
    },
    onError: (error) => {
      toast.error("Failed to delete some templates", {
        description: error.message,
      });
    },
  });

  const bulkPublish = useMutation({
    mutationFn: async (templateIds) => {
      const promises = templateIds.map((id) =>
        apiClient.put(`${resource}/${id}`, {
          status: "active",
          updatedBy: userId,
          publishedAt: new Date(),
        })
      );
      await Promise.all(promises);
      return { publishedCount: templateIds.length };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success(`Successfully published ${data.publishedCount} templates`);
    },
    onError: (error) => {
      toast.error("Failed to publish some templates", {
        description: error.message,
      });
    },
  });

  return {
    // Data
    templates: templatesData?.result || [],
    pagination: templatesData?.pagination || {},
    meta: templatesData?.meta || {},
    filters,

    // Loading states
    isLoading,
    isCreating: createTemplate.isPending,
    isUpdating: updateTemplate.isPending,
    isDeleting: deleteTemplate.isPending,
    isCloning: cloneTemplate.isPending,
    isPublishing: publishTemplate.isPending,
    isArchiving: archiveTemplate.isPending,

    // Error state
    error,

    // CRUD operations
    createTemplate: createTemplate.mutateAsync,
    updateTemplate: updateTemplate.mutateAsync,
    deleteTemplate: deleteTemplate.mutateAsync,
    cloneTemplate: cloneTemplate.mutateAsync,
    publishTemplate: publishTemplate.mutateAsync,
    archiveTemplate: archiveTemplate.mutateAsync,

    // Bulk operations
    bulkDelete: bulkDelete.mutateAsync,
    bulkPublish: bulkPublish.mutateAsync,

    // Filter management
    updateFilters,
    resetFilters,
    searchTemplates,
    filterByStatus,
    filterByCategory,
    sortTemplates,
    changePage,

    // Utilities
    refetch,
    useTemplate,
    getTemplateStats,
  };
};

// Simplified hook for single template operations
export const useFeedbackTemplate = (id) => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const resource = "feedback-templates";

  const {
    data: template,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["feedback-template", id],
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get(`${resource}/${id}`);
      return response.data.result;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });

  const updateTemplate = useMutation({
    mutationFn: async (templateData) => {
      const payload = {
        ...templateData,
        updatedBy: userId,
      };
      const response = await apiClient.put(`${resource}/${id}`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-templates"] });
      queryClient.invalidateQueries({ queryKey: ["feedback-template", id] });
      toast.success("Feedback template updated successfully!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to update template";
      toast.error("Failed to update feedback template", {
        description: message,
      });
    },
  });

  return {
    template,
    isLoading,
    error,
    refetch,
    updateTemplate: updateTemplate.mutateAsync,
    isUpdating: updateTemplate.isPending,
  };
};

export default useFeedbackTemplates;
