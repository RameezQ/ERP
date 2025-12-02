// src/hooks/useData.js - Unified Data Management Hook
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useState, useCallback } from "react";

/**
 * Unified hook for all data operations - combines useApi simplicity with useCrud power
 * Can be used for both simple fetch operations and full CRUD operations
 */
export function useData(endpoint, options = {}) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;

  const {
    // Query options
    queryKey = [endpoint],
    autoFetch = true,
    requireAuth = true,
    transformData = (data) => data,
    staleTime = 5 * 60 * 1000, // 5 minutes

    // Success/Error callbacks
    onCreateSuccess,
    onUpdateSuccess,
    onDeleteSuccess,
    onError,

    // Toast notifications
    showToasts = true,
    successMessages = {
      create: "Created successfully",
      update: "Updated successfully",
      delete: "Deleted successfully",
    },
  } = options;

  // Helper function for API requests
  const makeRequest = async (url, requestOptions = {}) => {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...requestOptions.headers,
      },
      ...requestOptions,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    return transformData(data);
  };

  // GET Query (React Query powered)
  const useGet = (params = {}, queryOptions = {}) => {
    const searchParams = new URLSearchParams(params).toString();
    const fullEndpoint = searchParams
      ? `${endpoint}?${searchParams}`
      : endpoint;

    return useQuery({
      queryKey: [...queryKey, params],
      queryFn: () => makeRequest(fullEndpoint),
      enabled: autoFetch && (!requireAuth || !!session),
      staleTime,
      refetchOnWindowFocus: false,
      ...queryOptions,
    });
  };

  // GET by ID Query
  const useGetById = (id, queryOptions = {}) => {
    return useQuery({
      queryKey: [...queryKey, "single", id],
      queryFn: () => makeRequest(`${endpoint}/${id}`),
      enabled: !!id && (!requireAuth || !!session),
      staleTime,
      ...queryOptions,
    });
  };

  // CREATE Mutation
  const useCreate = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (data) =>
        makeRequest(endpoint, {
          method: "POST",
          body: JSON.stringify(data),
        }),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey });
        if (showToasts) toast.success(successMessages.create);
        onCreateSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to create");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // UPDATE Mutation
  const useUpdate = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: ({ id, data }) =>
        makeRequest(`${endpoint}/${id}`, {
          method: "PUT",
          body: JSON.stringify(data),
        }),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey });
        if (showToasts) toast.success(successMessages.update);
        onUpdateSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to update");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // DELETE Mutation
  const useDelete = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (id) =>
        makeRequest(`${endpoint}/${id}`, {
          method: "DELETE",
        }),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey });
        if (showToasts) toast.success(successMessages.delete);
        onDeleteSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to delete");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // Simple fetch function (for one-time requests)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetch = useCallback(
    async (customEndpoint = null, requestOptions = {}) => {
      try {
        setLoading(true);
        setError(null);
        const url = customEndpoint || endpoint;
        return await makeRequest(url, requestOptions);
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [endpoint, transformData]
  );

  // Utility functions
  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey });
  };

  const refetchQueries = () => {
    queryClient.refetchQueries({ queryKey });
  };

  return {
    // React Query powered hooks (recommended for most cases)
    useGet,
    useGetById,
    useCreate,
    useUpdate,
    useDelete,

    // Simple fetch (for one-time requests)
    fetch,
    loading,
    error,

    // Utilities
    invalidateQueries,
    refetchQueries,
  };
}

// Pre-configured hooks for common resources
export const useCompanies = () => {
  const hook = useData("/api/companies", {
    queryKey: ["companies"],
    transformData: (data) => data || [],
  });

  return {
    // For simple usage (backward compatibility)
    data: hook.useGet().data,
    loading: hook.useGet().isLoading,
    error: hook.useGet().error,
    refetch: hook.useGet().refetch,

    // For full CRUD usage
    ...hook,
  };
};

export const useCompany = () => {
  const hook = useData("/api/company", {
    queryKey: ["company"],
  });

  return {
    // For simple usage (backward compatibility)
    data: hook.useGet().data,
    loading: hook.useGet().isLoading,
    error: hook.useGet().error,
    refetch: hook.useGet().refetch,

    // For full CRUD usage
    ...hook,
  };
};

export const useUsers = (filters = {}) => {
  const hook = useData("/api/users", {
    queryKey: ["users"],
    transformData: (response) => response?.users || response || [],
  });

  const query = hook.useGet(filters);

  return {
    // For simple usage (backward compatibility)
    data: query.data,
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,

    // For full CRUD usage
    ...hook,
  };
};

export const useDepartments = () => {
  const hook = useData("/api/setup/departments", {
    queryKey: ["departments"],
    transformData: (response) => response?.departments || response || [],
  });

  return {
    data: hook.useGet().data,
    loading: hook.useGet().isLoading,
    error: hook.useGet().error,
    refetch: hook.useGet().refetch,
    ...hook,
  };
};

export const useDesignations = () => {
  const hook = useData("/api/setup/designations", {
    queryKey: ["designations"],
    transformData: (response) => response?.designations || response || [],
  });

  return {
    data: hook.useGet().data,
    loading: hook.useGet().isLoading,
    error: hook.useGet().error,
    refetch: hook.useGet().refetch,
    ...hook,
  };
};

export const useEmployees = (filters = {}) => {
  const hook = useData("/api/employees", {
    queryKey: ["employees"],
    transformData: (response) => response?.employees || response || [],
  });

  const query = hook.useGet(filters);

  return {
    data: query.data,
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    ...hook,
  };
};

export const useNotifications = () => {
  const hook = useData("/api/notifications", {
    queryKey: ["notifications"],
    transformData: (response) => response?.notifications || response || [],
  });

  return {
    data: hook.useGet().data,
    loading: hook.useGet().isLoading,
    error: hook.useGet().error,
    refetch: hook.useGet().refetch,
    ...hook,
  };
};

/* 
USAGE EXAMPLES:

1. Simple usage (like old useApi):
const { data: users, loading, error } = useUsers();

2. Full CRUD usage:
const usersHook = useUsers();
const { data: users, loading } = usersHook.useGet();
const createUser = usersHook.useCreate();
const updateUser = usersHook.useUpdate();
const deleteUser = usersHook.useDelete();

3. Direct usage with useData:
const hook = useData('/api/custom-endpoint');
const { data } = hook.useGet();
const create = hook.useCreate();

4. One-time fetch:
const hook = useData('/api/endpoint', { autoFetch: false });
const handleClick = async () => {
  const data = await hook.fetch();
};
*/
