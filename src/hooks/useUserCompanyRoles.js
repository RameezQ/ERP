import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const API_BASE = "/api/user-company-roles";

export const useUserCompanyRoles = (userId = null, companyId = null) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["userCompanyRoles", userId, companyId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (userId) params.append("userId", userId);
      if (companyId) params.append("companyId", companyId);

      const response = await fetch(`${API_BASE}?${params}`);
      if (!response.ok) throw new Error("Failed to fetch user company roles");

      const result = await response.json();
      return result.data || [];
    },
  });

  // Create function
  const useCreate = () => {
    return useMutation({
      mutationFn: async (data) => {
        const response = await fetch(API_BASE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) throw new Error("Failed to create user company role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
      },
    });
  };

  // Update function
  const useUpdate = () => {
    return useMutation({
      mutationFn: async ({ id, data }) => {
        const response = await fetch(`${API_BASE}/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) throw new Error("Failed to update user company role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
      },
    });
  };

  // Delete function
  const useDelete = () => {
    return useMutation({
      mutationFn: async (id) => {
        const response = await fetch(`${API_BASE}/${id}`, {
          method: "DELETE",
        });

        if (!response.ok) throw new Error("Failed to delete user company role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
      },
    });
  };

  return {
    userCompanyRoles: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    useCreate,
    useUpdate,
    useDelete,
    ...query,
  };
};

export const useCreateUserCompanyRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("Failed to create user company role");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
    },
  });
};

export const useSetPrimaryCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, companyId }) => {
      const response = await fetch(`${API_BASE}/primary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, companyId }),
      });

      if (!response.ok) throw new Error("Failed to set primary company");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
    },
  });
};
