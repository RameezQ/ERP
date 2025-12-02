// src/hooks/useEmailServices.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export const useEmailServices = (companyId) => {
  const queryClient = useQueryClient();

  // Fetch email services
  const {
    data: emailServices,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["emailServices", companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const response = await fetch(
        `/api/email-services?companyId=${companyId}`
      );
      if (!response.ok) {
        throw new Error("Failed to fetch email services");
      }
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!companyId,
  });

  // Create email service
  const createService = useMutation({
    mutationFn: async (serviceData) => {
      const response = await fetch("/api/email-services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...serviceData,
          companyId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create email service");
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(["emailServices", companyId]);
      toast.success("Email service created successfully");
      return data;
    },
    onError: (error) => {
      toast.error(error.message);
      throw error;
    },
  });

  // Update email service
  const updateService = useMutation({
    mutationFn: async ({ serviceId, serviceData }) => {
      const response = await fetch(`/api/email-services/${serviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...serviceData,
          companyId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update email service");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices", companyId]);
      toast.success("Email service updated successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Delete email service
  const deleteService = useMutation({
    mutationFn: async (serviceId) => {
      const response = await fetch(
        `/api/email-services/${serviceId}?companyId=${companyId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete email service");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices", companyId]);
      toast.success("Email service deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Test email service
  const testService = useMutation({
    mutationFn: async ({ serviceId, testEmail }) => {
      const response = await fetch("/api/email-services/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          serviceId,
          testEmail,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Email service test failed");
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(["emailServices", companyId]);
      toast.success("Email service test completed successfully");
      return data;
    },
    onError: (error) => {
      toast.error(error.message);
      throw error;
    },
  });

  // Send email
  const sendEmail = useMutation({
    mutationFn: async (emailData) => {
      const response = await fetch("/api/email-services/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...emailData,
          companyId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send email");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices", companyId]);
      toast.success("Email sent successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Get default email service
  const getDefaultService = () => {
    return (
      emailServices?.find((service) => service.status?.isDefault) ||
      emailServices?.[0]
    );
  };

  // Get services by type
  const getServicesByType = (serviceType) => {
    return (
      emailServices?.filter((service) => service.serviceType === serviceType) ||
      []
    );
  };

  // Get active services
  const getActiveServices = () => {
    return emailServices?.filter((service) => service.status?.isActive) || [];
  };

  return {
    // Data
    emailServices: emailServices || [],
    isLoading,
    error,

    // Mutations
    createService,
    updateService,
    deleteService,
    testService,
    sendEmail,

    // Helpers
    refetch,
    getDefaultService,
    getServicesByType,
    getActiveServices,

    // Loading states
    isCreating: createService.isPending,
    isUpdating: updateService.isPending,
    isDeleting: deleteService.isPending,
    isTesting: testService.isPending,
    isSending: sendEmail.isPending,
  };
};

export default useEmailServices;
