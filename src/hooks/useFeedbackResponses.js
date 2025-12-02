"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useState, useCallback } from "react";
import apiClient from "@/lib/api/apiClient";

// Hook for managing Feedback responses
export const useFeedbackResponses = (options = {}) => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const [filters, setFilters] = useState({
    templateId: "",
    respondentId: "",
    status: "",
    companyId: "",
    search: "",
    sortBy: "createdAt",
    sortOrder: "desc",
    page: 1,
    limit: 10,
    ...options.defaultFilters,
  });

  // Query key for caching
  const queryKey = ["feedback-responses", filters];

  // Fetch all responses with filters
  const {
    data: responsesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      const searchParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });

      const response = await apiClient.get(
        `/feedback-responses?${searchParams.toString()}`
      );
      return response.data;
    },
    enabled: options.enabled !== false,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 2,
  });

  // Fetch single response by ID
  const useResponse = (id) => {
    return useQuery({
      queryKey: ["feedback-response", id],
      queryFn: async () => {
        if (!id) return null;
        const response = await apiClient.get(`/feedback-responses/${id}`);
        return response.data.result;
      },
      enabled: !!id,
      staleTime: 2 * 60 * 1000,
    });
  };

  // Get response by template and user (memoized to avoid effect loops)
  const getByTemplateAndUser = useCallback(
    async (assignmentId, selectedDate, respondentId, templateId) => {
      try {
        const response = await apiClient.get(
          `/feedback-responses/ByIdAndDate?assignmentId=${assignmentId}&employeeId=${respondentId}&date=${selectedDate}&templateId=${templateId}&limit=1`
        );
        return response.data?.data || null;
      } catch (error) {
        console.error("Error fetching response by template and user:", error);
        return null;
      }
    },
    []
  );

  // Create response mutation
  const createResponse = useMutation({
    mutationFn: async (responseData) => {
      // Get client info for audit trail
      const clientInfo = {
        userAgent: navigator.userAgent,
        ipAddress: null, // This would typically be set on the server
        deviceInfo: {
          browser: navigator.userAgent.includes("Chrome")
            ? "Chrome"
            : navigator.userAgent.includes("Firefox")
            ? "Firefox"
            : navigator.userAgent.includes("Safari")
            ? "Safari"
            : "Other",
          os: navigator.platform,
          device: /Mobile|Android|iPhone|iPad/.test(navigator.userAgent)
            ? "Mobile"
            : "Desktop",
        },
      };

      const payload = {
        ...responseData,
        respondentId: responseData.respondentId || userId,
        ...clientInfo,
      };

      const response = await apiClient.post("/feedback-responses", payload);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      if (data.result.status === "submitted") {
        toast.success("Response submitted successfully!", {
          description: `Your response to "${data.result.templateName}" has been submitted.`,
        });
      } else {
        toast.success("Response saved successfully!", {
          description: "You can continue filling it out later.",
        });
      }
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to save response";
      toast.error("Failed to save response", {
        description: message,
      });
    },
  });

  // Update response mutation
  const updateResponse = useMutation({
    mutationFn: async ({ id, data: responseData }) => {
      const response = await apiClient.put(
        `/feedback-responses/${id}`,
        responseData
      );
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      queryClient.invalidateQueries({
        queryKey: ["feedback-response", variables.id],
      });

      if (data.result.status === "submitted") {
        toast.success("Response submitted successfully!", {
          description: `Your response has been submitted for review.`,
        });
      } else {
        toast.success("Response updated successfully!");
      }
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to update response";
      toast.error("Failed to update response", {
        description: message,
      });
    },
  });

  // Delete response mutation
  const deleteResponse = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.delete(
        `/feedback-responses/${id}?deletedBy=${userId}`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success("Response deleted successfully");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to delete response";
      toast.error("Failed to delete response", {
        description: message,
      });
    },
  });

  // Submit response (change status to submitted)
  const submitResponse = useMutation({
    mutationFn: async (id) => {
      const response = await apiClient.put(`/feedback-responses/${id}`, {
        status: "submitted",
        submittedAt: new Date(),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success("Response submitted successfully!", {
        description: "Your response has been submitted for review.",
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to submit response";
      toast.error("Failed to submit response", {
        description: message,
      });
    },
  });

  // Approve response
  const approveResponse = useMutation({
    mutationFn: async ({ id, comments }) => {
      const response = await apiClient.put(`/feedback-responses/${id}`, {
        status: "approved",
        reviewedBy: userId,
        reviewComments: comments || "",
        reviewedAt: new Date(),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success("Response approved successfully!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to approve response";
      toast.error("Failed to approve response", {
        description: message,
      });
    },
  });

  // Reject response
  const rejectResponse = useMutation({
    mutationFn: async ({ id, comments }) => {
      const response = await apiClient.put(`/feedback-responses/${id}`, {
        status: "rejected",
        reviewedBy: userId,
        reviewComments: comments || "",
        reviewedAt: new Date(),
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success("Response rejected successfully!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to reject response";
      toast.error("Failed to reject response", {
        description: message,
      });
    },
  });

  // Bulk operations
  const bulkApprove = useMutation({
    mutationFn: async ({ responseIds, comments }) => {
      const response = await apiClient.put("/feedback-responses", {
        action: "approve",
        responseIds,
        data: {
          reviewedBy: userId,
          comments,
        },
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success(`Successfully approved ${data.modifiedCount} responses`);
    },
    onError: (error) => {
      toast.error("Failed to approve responses", {
        description: error.message,
      });
    },
  });

  const bulkReject = useMutation({
    mutationFn: async ({ responseIds, comments }) => {
      const response = await apiClient.put("/feedback-responses", {
        action: "reject",
        responseIds,
        data: {
          reviewedBy: userId,
          comments,
        },
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success(`Successfully rejected ${data.modifiedCount} responses`);
    },
    onError: (error) => {
      toast.error("Failed to reject responses", {
        description: error.message,
      });
    },
  });

  const bulkDelete = useMutation({
    mutationFn: async (responseIds) => {
      const response = await apiClient.put("/feedback-responses", {
        action: "delete",
        responseIds,
        data: {
          deletedBy: userId,
        },
      });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      toast.success(`Successfully deleted ${data.modifiedCount} responses`);
    },
    onError: (error) => {
      toast.error("Failed to delete responses", {
        description: error.message,
      });
    },
  });

  // Auto-save functionality for draft responses
  const autoSave = useMutation({
    mutationFn: async ({ id, answers, currentQuestionIndex, timeSpent }) => {
      const response = await apiClient.put(`/feedback-responses/${id}`, {
        answers,
        currentQuestionIndex,
        timeSpent,
        status: "draft",
      });
      return response.data;
    },
    onSuccess: () => {
      // Silent success for auto-save
    },
    onError: (error) => {
      console.error("Auto-save failed:", error);
    },
  });

  // Filter management functions
  const updateFilters = useCallback((newFilters) => {
    setFilters((prev) => ({
      ...prev,
      ...newFilters,
      page: newFilters.page || 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({
      templateId: "",
      respondentId: "",
      status: "",
      companyId: "",
      search: "",
      sortBy: "createdAt",
      sortOrder: "desc",
      page: 1,
      limit: 10,
      ...options.defaultFilters,
    });
  }, [options.defaultFilters]);

  const searchResponses = useCallback(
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

  const filterByTemplate = useCallback(
    (templateId) => {
      updateFilters({ templateId, page: 1 });
    },
    [updateFilters]
  );

  const sortResponses = useCallback(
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

  return {
    // Data
    responses: responsesData?.result || [],
    pagination: responsesData?.pagination || {},
    meta: responsesData?.meta || {},
    filters,

    // Loading states
    isLoading,
    isCreating: createResponse.isPending,
    isUpdating: updateResponse.isPending,
    isDeleting: deleteResponse.isPending,
    isSubmitting: submitResponse.isPending,
    isApproving: approveResponse.isPending,
    isRejecting: rejectResponse.isPending,
    isAutoSaving: autoSave.isPending,

    // Error state
    error,

    // CRUD operations
    createResponse: createResponse.mutateAsync,
    updateResponse: updateResponse.mutateAsync,
    deleteResponse: deleteResponse.mutateAsync,
    submitResponse: submitResponse.mutateAsync,
    approveResponse: approveResponse.mutateAsync,
    rejectResponse: rejectResponse.mutateAsync,

    // Bulk operations
    bulkApprove: bulkApprove.mutateAsync,
    bulkReject: bulkReject.mutateAsync,
    bulkDelete: bulkDelete.mutateAsync,

    // Auto-save
    autoSave: autoSave.mutateAsync,

    // Filter management
    updateFilters,
    resetFilters,
    searchResponses,
    filterByStatus,
    filterByTemplate,
    sortResponses,
    changePage,

    // Utilities
    refetch,
    useResponse,
    getByTemplateAndUser,
  };
};

// Simplified hook for single response operations
export const useFeedbackResponse = (id) => {
  console.log("Feedback-response", id);
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const {
    data: response,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["feedback-response", id],
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get(`/feedback-responses/${id}`);
      console.log(response, "gettting repsonse");
      return response.data.result;
    },
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
  });

  const updateResponse = useMutation({
    mutationFn: async (responseData) => {
      const response = await apiClient.put(
        `/feedback-responses/${id}`,
        responseData
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["feedback-responses"] });
      queryClient.invalidateQueries({ queryKey: ["feedback-response", id] });

      if (data.result.status === "submitted") {
        toast.success("Response submitted successfully!");
      }
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to update response";
      toast.error("Failed to update response", {
        description: message,
      });
    },
  });

  return {
    data: response,
    isLoading,
    error,
    refetch,
    updateResponse: updateResponse.mutateAsync,
    isUpdating: updateResponse.isPending,
  };
};

export default useFeedbackResponses;
