// src/hooks/useEmailTemplates.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";

export function useEmailTemplates(companyId, options = {}) {
  const queryClient = useQueryClient();

  const { category, search, isActive, page = 1, limit = 10 } = options;

  // Build query parameters
  const queryParams = new URLSearchParams({
    companyId,
    page: page.toString(),
    limit: limit.toString(),
  });

  if (category && category !== "all") {
    queryParams.append("category", category);
  }

  if (search) {
    queryParams.append("search", search);
  }

  if (isActive !== undefined) {
    queryParams.append("isActive", isActive.toString());
  }

  // Fetch templates
  const templatesQuery = useQuery({
    queryKey: [
      "email-templates",
      companyId,
      category,
      search,
      isActive,
      page,
      limit,
    ],
    queryFn: async () => {
      const response = await fetch(`/api/email-templates?${queryParams}`);
      if (!response.ok) throw new Error("Failed to fetch email templates");
      const result = await response.json();
      return result;
    },
    enabled: !!companyId,
    keepPreviousData: true,
  });

  // Create template mutation
  const createMutation = useMutation({
    mutationFn: async (templateData) => {
      const response = await fetch("/api/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...templateData, company: companyId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create template");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Template created successfully");
      queryClient.invalidateQueries(["email-templates", companyId]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Update template mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...templateData }) => {
      const response = await fetch(`/api/email-templates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update template");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Template updated successfully");
      queryClient.invalidateQueries(["email-templates", companyId]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Delete template mutation
  const deleteMutation = useMutation({
    mutationFn: async (templateId) => {
      const response = await fetch(`/api/email-templates/${templateId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete template");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Template deleted successfully");
      queryClient.invalidateQueries(["email-templates", companyId]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return {
    // Data
    templates: templatesQuery.data?.data || [],
    pagination: templatesQuery.data?.pagination,
    isLoading: templatesQuery.isLoading,
    error: templatesQuery.error,

    // Actions
    createTemplate: createMutation.mutate,
    updateTemplate: updateMutation.mutate,
    deleteTemplate: deleteMutation.mutate,

    // Status
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,

    // Refetch
    refetch: templatesQuery.refetch,
  };
}

export function useEmailTemplateCategories(companyId) {
  return useQuery({
    queryKey: ["email-template-categories", companyId],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-templates/categories?companyId=${companyId}`
      );
      if (!response.ok) throw new Error("Failed to fetch categories");
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!companyId,
  });
}

export function useEmailTemplateTest() {
  return useMutation({
    mutationFn: async ({ templateId, testData, testEmail }) => {
      const response = await fetch("/api/email-templates/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, testData, testEmail }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send test email");
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast.success("Test email prepared successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
}
