// src/hooks/useApi.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../lib/api/client.js";
import { toast } from "sonner";

// Employee hooks
export const useEmployees = (params = {}) => {
  return useQuery({
    queryKey: ["employees", params],
    queryFn: () => apiClient.employees.getAll(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useEmployee = (id) => {
  return useQuery({
    queryKey: ["employee", id],
    queryFn: () => apiClient.employees.getById(id),
    enabled: !!id,
  });
};

export const useCreateEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => apiClient.employees.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee created successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create employee");
    },
  });
};

export const useUpdateEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => apiClient.employees.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["employee"] });
      toast.success("Employee updated successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update employee");
    },
  });
};

export const useDeleteEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => apiClient.employees.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast.success("Employee deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete employee");
    },
  });
};

// User hooks
export const useUsers = (params = {}) => {
  return useQuery({
    queryKey: ["users", params],
    queryFn: () => apiClient.users.getAll(params),
    staleTime: 5 * 60 * 1000,
  });
};

export const useUser = (id) => {
  return useQuery({
    queryKey: ["user", id],
    queryFn: () => apiClient.users.getById(id),
    enabled: !!id,
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => apiClient.users.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User created successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create user");
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => apiClient.users.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["user"] });
      toast.success("User updated successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update user");
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => apiClient.users.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete user");
    },
  });
};

// Dashboard hooks
export const useDashboardStats = () => {
  return useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => apiClient.dashboard.getStats(),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const useDashboardCharts = (period = "7d") => {
  return useQuery({
    queryKey: ["dashboard", "charts", period],
    queryFn: () => apiClient.dashboard.getChartData(period),
    staleTime: 5 * 60 * 1000,
  });
};

// Department hooks
export const useDepartments = () => {
  return useQuery({
    queryKey: ["departments"],
    queryFn: () => apiClient.departments.getAll(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// File upload hook
export const useFileUpload = () => {
  return useMutation({
    mutationFn: (formData) => apiClient.files.upload(formData),
    onError: (error) => {
      toast.error(error.message || "Failed to upload file");
    },
  });
};
