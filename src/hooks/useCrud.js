import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useState, useCallback } from "react";
import { enhancedFetch } from "@/lib/apiInterceptor";
import {
  designationsApi,
  skillsApi,
  departmentsApi,
  companiesApi,
  employeesApi,
  usersApi,
  attendanceApi,
  teamsApi,
  requestHierarchyApi,
} from "../lib/api/crudApi";

const simpleApi = {
  async request(endpoint, options = {}) {
    const response = await enhancedFetch(endpoint, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP Error: ${response.status}`);
    }

    return response.json();
  },

  getAll: (endpoint) => simpleApi.request(endpoint),
  getById: (endpoint, id) => simpleApi.request(`${endpoint}/${id}`),
  create: (endpoint, data) =>
    simpleApi.request(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (endpoint, id, data) =>
    simpleApi.request(`${endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  delete: (endpoint, id) =>
    simpleApi.request(`${endpoint}/${id}`, {
      method: "DELETE",
    }),
};

/**
 * Enhanced CRUD hook - works with API methods OR direct endpoints
 * @param {string|Object} queryKeyOrApiMethods - Query key string for direct endpoints, or API methods object for full CRUD
 * @param {Object|string} apiMethodsOrEndpoint - API methods object, or endpoint string for direct usage
 * @param {Object} options - Additional options
 */
export const useCrud = (
  queryKeyOrApiMethods,
  apiMethodsOrEndpoint = null,
  options = {}
) => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const userId = session?.user?.id;

  // Determine if this is simple endpoint usage or full API methods usage
  const isSimpleEndpoint =
    typeof queryKeyOrApiMethods === "string" && apiMethodsOrEndpoint === null;
  const isDirectEndpoint =
    typeof queryKeyOrApiMethods === "string" &&
    typeof apiMethodsOrEndpoint === "string";

  let queryKey, apiMethods, endpoint;

  if (isSimpleEndpoint) {
    // Usage: useCrud('/api/companies')
    endpoint = queryKeyOrApiMethods;
    queryKey = [endpoint];
    apiMethods = {
      getAll: (params = {}) => {
        const searchParams = new URLSearchParams(params).toString();
        const fullEndpoint = searchParams
          ? `${endpoint}?${searchParams}`
          : endpoint;
        return simpleApi.getAll(fullEndpoint);
      },
      getById: (id) => simpleApi.getById(endpoint, id),
      create: (data) => simpleApi.create(endpoint, data),
      update: (id, data) => simpleApi.update(endpoint, id, data),
      delete: (id) => simpleApi.delete(endpoint, id),
    };
  } else if (isDirectEndpoint) {
    // Usage: useCrud('companies', '/api/companies')
    queryKey = [queryKeyOrApiMethods];
    endpoint = apiMethodsOrEndpoint;
    apiMethods = {
      getAll: (params = {}) => {
        const searchParams = new URLSearchParams(params).toString();
        const fullEndpoint = searchParams
          ? `${endpoint}?${searchParams}`
          : endpoint;
        return simpleApi.getAll(fullEndpoint);
      },
      getById: (id) => simpleApi.getById(endpoint, id),
      create: (data) => simpleApi.create(endpoint, data),
      update: (id, data) => simpleApi.update(endpoint, id, data),
      delete: (id) => simpleApi.delete(endpoint, id),
    };
  } else {
    // Usage: useCrud('companies', companiesApi, options) - original way
    queryKey = [queryKeyOrApiMethods];
    apiMethods = apiMethodsOrEndpoint;
  }

  const {
    onCreateSuccess,
    onUpdateSuccess,
    onDeleteSuccess,
    onError,
    enableRefetchOnWindowFocus = false,
    staleTime = 5 * 60 * 1000, // 5 minutes
    transformData = (data) => data,
    showToasts = true,
    autoFetch = true,
    requireAuth = true,
  } = options;

  // GET all items
  const useGetAll = (params = {}, queryOptions = {}) => {
    return useQuery({
      queryKey: [
        ...(Array.isArray(queryKey) ? queryKey : [queryKey]),
        "all",
        params,
      ],
      queryFn: async () => {
        const data = await apiMethods.getAll(params);
        return transformData(data);
      },
      enabled: autoFetch && (!requireAuth || !!session),
      staleTime,
      refetchOnWindowFocus: enableRefetchOnWindowFocus,
      keepPreviousData: true,
      ...queryOptions,
    });
  };

  // Alias for backward compatibility
  const useGet = useGetAll;

  // GET single item
  const useGetById = (id, queryOptions = {}) => {
    return useQuery({
      queryKey: [
        ...(Array.isArray(queryKey) ? queryKey : [queryKey]),
        "single",
        id,
      ],
      queryFn: async () => {
        const data = await apiMethods.getById(id);
        return transformData(data);
      },
      enabled: !!id && (!requireAuth || !!session),
      staleTime,
      refetchOnWindowFocus: enableRefetchOnWindowFocus,
      ...queryOptions,
    });
  };

  // Simple fetch for one-time requests
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetch = useCallback(
    async (customParams = {}) => {
      try {
        setLoading(true);
        setError(null);
        const data = await apiMethods.getAll(customParams);
        const transformedData = transformData(data);
        return transformedData;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [apiMethods, transformData]
  );

  // CREATE mutation
  const useCreate = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (data) => apiMethods.create(data, userId),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
        });
        if (showToasts) toast.success("Created successfully");
        onCreateSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to create");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // UPDATE mutation
  const useUpdate = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: ({ id, data }) => apiMethods.update(id, data, userId),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
        });
        if (showToasts) toast.success("Updated successfully");
        onUpdateSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to update");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // DELETE mutation
  const useDelete = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (id) => apiMethods.delete(id, userId),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
        });
        if (showToasts) toast.success("Deleted successfully");
        onDeleteSuccess?.(data, variables);
      },
      onError: (error) => {
        if (showToasts) toast.error(error.message || "Failed to delete");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // BULK operations
  const useBulkCreate = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (items) => apiMethods.bulkCreate(items, userId),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
        toast.success(`${variables.length} items created successfully`);
      },
      onError: (error) => {
        toast.error(error.message || "Failed to create items");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  const useBulkDelete = (mutationOptions = {}) => {
    return useMutation({
      mutationFn: (ids) => apiMethods.bulkDelete(ids, userId),
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
        toast.success(`${variables.length} items deleted successfully`);
      },
      onError: (error) => {
        toast.error(error.message || "Failed to delete items");
        onError?.(error);
      },
      ...mutationOptions,
    });
  };

  // Utility functions
  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: [queryKey] });
  };

  const setQueryData = (data, key = "all") => {
    queryClient.setQueryData([queryKey, key], data);
  };

  const getQueryData = (key = "all") => {
    return queryClient.getQueryData([queryKey, key]);
  };

  // Manual refetch function - Fixed implementation
  const refetch = async (params = {}) => {
    // Invalidate and refetch
    await queryClient.invalidateQueries({
      queryKey: [queryKey, "all"],
      exact: false,
      refetchType: "all",
    });

    // Force refetch the data
    return queryClient.fetchQuery({
      queryKey: [queryKey, "all", params],
      queryFn: () => apiMethods.getAll(params),
    });
  };

  // Search function with debouncing support
  const useSearch = (searchTerm, searchOptions = {}) => {
    const {
      debounceMs = 500,
      enabled = true,
      searchFields = ["title", "name"],
      ...queryOptions
    } = searchOptions;

    return useQuery({
      queryKey: [queryKey, "search", searchTerm],
      queryFn: () =>
        apiMethods.getAll({
          search: searchTerm,
          searchFields: searchFields.join(","),
        }),
      enabled: enabled && !!searchTerm && searchTerm.length > 0,
      staleTime,
      refetchOnWindowFocus: enableRefetchOnWindowFocus,
      ...queryOptions,
    });
  };

  // Filter function for advanced filtering
  const useFilter = (filters = {}, filterOptions = {}) => {
    return useQuery({
      queryKey: [queryKey, "filter", filters],
      queryFn: () => apiMethods.getAll(filters),
      enabled: Object.keys(filters).length > 0,
      staleTime,
      refetchOnWindowFocus: enableRefetchOnWindowFocus,
      ...filterOptions,
    });
  };

  // Simple fetch for one-time requests without caching
  const simpleFetch = async (params = {}) => {
    try {
      const data = await apiMethods.getAll(params);
      return transformData ? transformData(data) : data;
    } catch (error) {
      throw error;
    }
  };

  // Always call hooks at the top level
  const getAllQuery = useGetAll();
  const createMutation = useCreate();
  const updateMutation = useUpdate();
  const deleteMutation = useDelete();

  // For simple endpoint usage, return simple interface
  if (isSimpleEndpoint || isDirectEndpoint) {
    return {
      data: getAllQuery?.data,
      loading: getAllQuery?.isLoading || false,
      error: getAllQuery?.error,
      refetch: getAllQuery?.refetch,
      simpleFetch,
      create: createMutation,
      update: updateMutation,
      remove: deleteMutation,
      useGetAll: () => useGetAll(),
      useGetById: (id) => useGetById(id),
      useCreate: (options) => useCreate(options),
      useUpdate: (options) => useUpdate(options),
      useDelete: (options) => useDelete(options),
    };
  }

  return {
    // Query hooks
    useGetAll,
    useGetById,
    useSearch, // ✅ New search functionality
    useFilter, // ✅ New filter functionality

    // Mutation hooks
    useCreate,
    useUpdate,
    useDelete,
    useBulkCreate,
    useBulkDelete,

    // Utility functions
    invalidateQueries,
    setQueryData,
    getQueryData,
    refetch, // ✅ Fixed refetch function
  };
};
// lib/api/crudApi.js

const createApiMethods = (baseEndpoint) => ({
  getAll: async (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "all") {
        searchParams.append(key, value);
      }
    });
    const queryString = searchParams.toString();
    const url = queryString ? `${baseEndpoint}?${queryString}` : baseEndpoint;

    const response = await enhancedFetch(url);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to fetch data");
    }
    return response.json();
  },

  getById: async (id) => {
    const response = await enhancedFetch(`${baseEndpoint}/${id}`);
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to fetch item");
    }
    return response.json();
  },

  create: async (data, userId) => {
    const response = await enhancedFetch(baseEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, createdBy: userId }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to create item");
    }
    return response.json();
  },

  update: async (id, data, userId) => {
    const response = await enhancedFetch(`${baseEndpoint}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, updatedBy: userId }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to update item");
    }
    return response.json();
  },

  delete: async (id, userId) => {
    const response = await enhancedFetch(`${baseEndpoint}/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deletedBy: userId }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to delete item");
    }
    return response.json();
  },
});

// Export API methods for different resources

// Export API methods for different resources
// Pre-configured hooks for common resources
export const useDesignations = (options = {}) => {
  return useCrud("designations", designationsApi, options);
};

export const useSkills = (options = {}) => {
  return useCrud("skills", skillsApi, options);
};

export const useDepartments = (options = {}) => {
  return useCrud("departments", departmentsApi, options);
};

export const useCompanies = (options = {}) => {
  return useCrud("companies", companiesApi, options);
};

export const useEmployees = (options = {}) => {
  return useCrud("employees", employeesApi, options);
};
export const useAttendance = (options = {}) => {
  return useCrud("attendance", attendanceApi, options);
};
export const useUsers = (options = {}) => {
  return useCrud("users", usersApi, options);
};
export const useTeams = (options = {}) => {
  return useCrud("team", teamsApi, options);
};

export const useRequestHierarchies = (options = {}) => {
  return useCrud("request-hierarchies", requestHierarchyApi, options);
};
