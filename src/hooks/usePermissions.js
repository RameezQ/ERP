import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useSession } from "next-auth/react";

const API_BASE = "/api/permissions";

export const usePermissions = (module = null) => {
  return useQuery({
    queryKey: ["permissions", module],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (module) params.append("module", module);

      const response = await fetch(`${API_BASE}?${params}`);
      if (!response.ok) throw new Error("Failed to fetch permissions");

      const result = await response.json();
      return result.data || [];
    },
  });
};

export const useGetAll = () => {
  const { data: permissions = [], ...rest } = usePermissions();

  const groupedPermissions = useMemo(() => {
    return permissions.reduce((acc, perm) => {
      if (!acc[perm.module]) acc[perm.module] = [];
      acc[perm.module].push(perm);
      return acc;
    }, {});
  }, [permissions]);

  return {
    data: permissions,
    groupedPermissions,
    ...rest,
  };
};

export const useCreatePermission = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data) => {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("Failed to create permission");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
};

// Hook for user permissions and company management - OPTIMIZED VERSION
export const useUserPermissions = (contextCompanyId = null) => {
  const { data: session } = useSession();
  const { userCompanyRoles, accessibleCompanies, primaryCompany } =
    useUserCompanyRoles();

  // Check if user is system admin
  const isSystemAdmin =
    session?.user?.isSystem || session?.user?.role === "admin";

  // Use context company ID if provided, otherwise use primary/first company
  const effectiveCompanyId =
    contextCompanyId || primaryCompany?._id || accessibleCompanies[0]?._id;

  // Find the role for the effective company
  const currentCompanyRole =
    userCompanyRoles.find(
      (role) => role.companyId?._id === effectiveCompanyId && role.isActive
    ) ||
    userCompanyRoles.find((role) => role.isPrimary) ||
    userCompanyRoles[0];

  // Extract only the permissions we need - no big data
  const userPermissions =
    currentCompanyRole?.roleId?.permissions
      ?.map((perm) => {
        // Handle both string permissions and object permissions
        if (typeof perm === "string") {
          return perm;
        } else if (perm.name) {
          return perm.name;
        } else if (perm.module && perm.action) {
          return `${perm.module}.${perm.action}`;
        }
        return perm;
      })
      .filter(Boolean) || [];

  // Check if user is admin (system admin or role-based admin)
  const isAdmin =
    isSystemAdmin ||
    currentCompanyRole?.roleId?.name === "admin" ||
    currentCompanyRole?.roleId?.name === "super_admin";

  // Simple view mode state (could be expanded later)
  const viewMode = "current"; // default to current company view

  // Simple company switching - this is a placeholder
  const switchCompany = async (companyId) => {
    console.log("Switching to company:", companyId);
    // This is handled by the CompanyProvider now
  };

  const toggleViewMode = () => {
    // Toggle between full/restricted view
    console.log("Toggling view mode");
  };

  // OPTIMIZED Permission check functions - use only the permission strings array
  const hasPermission = (permission) => {
    if (isSystemAdmin || isAdmin) return true;
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions) => {
    if (isSystemAdmin || isAdmin) return true;
    return permissions.some((permission) =>
      userPermissions.includes(permission)
    );
  };

  const hasAllPermissions = (permissions) => {
    if (isSystemAdmin || isAdmin) return true;
    return permissions.every((permission) =>
      userPermissions.includes(permission)
    );
  };

  const canPerformAction = (module, action) => {
    return hasPermission(`${module}.${action}`);
  };

  const hasCompanyAccess = (companyId) => {
    if (isSystemAdmin) return true; // System admins have access to all companies
    return userCompanyRoles.some(
      (role) => role.companyId?._id === companyId && role.isActive
    );
  };

  const getRoleInCompany = (companyId) => {
    return userCompanyRoles.find(
      (role) => role.companyId?._id === companyId && role.isActive
    );
  };

  const isLoading = false; // You can add actual loading state here

  return {
    effectiveCompanyId,
    viewMode,
    switchCompany,
    toggleViewMode,
    currentCompanyRole,
    userCompanyRoles,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canPerformAction,
    hasCompanyAccess,
    getRoleInCompany,
    isAdmin,
    isLoading,
    userPermissions, // ADDED: Array of permission strings for debugging and optimized access
  };
};

// Hook for roles management with CRUD operations
export const useRoles = (includePermissions = false) => {
  const queryClient = useQueryClient();

  // Get all roles
  const getAllRoles = useQuery({
    queryKey: ["roles", includePermissions],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includePermissions) params.append("includePermissions", "true");

      const response = await fetch(`/api/roles?${params}`);
      if (!response.ok) throw new Error("Failed to fetch roles");

      const result = await response.json();
      return result.data || [];
    },
  });

  // Get role by ID
  const useGetById = (id) => {
    return useQuery({
      queryKey: ["roles", id],
      queryFn: async () => {
        if (!id) return null;
        const response = await fetch(`/api/roles/${id}`);
        if (!response.ok) throw new Error("Failed to fetch role");
        const result = await response.json();
        return result.data;
      },
      enabled: !!id,
    });
  };

  // Update role
  const useUpdate = () => {
    return useMutation({
      mutationFn: async ({ id, data }) => {
        const response = await fetch(`/api/roles/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error("Failed to update role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["roles"] });
      },
    });
  };

  // Create role
  const useCreate = () => {
    return useMutation({
      mutationFn: async (data) => {
        const response = await fetch("/api/roles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error("Failed to create role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["roles"] });
      },
    });
  };

  // Delete role
  const useDelete = () => {
    return useMutation({
      mutationFn: async (id) => {
        const response = await fetch(`/api/roles/${id}`, {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Failed to delete role");
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["roles"] });
      },
    });
  };

  return {
    ...getAllRoles,
    useGetById,
    useUpdate,
    useCreate,
    useDelete,
  };
};

// Re-export from UserCompanyRoles hook with CRUD operations
export const useUserCompanyRoles = () => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const { data: userCompanyRoles = [], ...rest } = useQuery({
    queryKey: ["userCompanyRoles"],
    queryFn: async () => {
      const response = await fetch("/api/user-company-roles");
      if (!response.ok) throw new Error("Failed to fetch user company roles");
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!session?.user,
  });

  const accessibleCompanies = useMemo(() => {
    return userCompanyRoles.map((role) => role.companyId).filter(Boolean);
  }, [userCompanyRoles]);

  const primaryCompany = useMemo(() => {
    return userCompanyRoles.find((role) => role.isPrimary)?.companyId;
  }, [userCompanyRoles]);

  // Create function
  const useCreate = () => {
    return useMutation({
      mutationFn: async (data) => {
        const response = await fetch("/api/user-company-roles", {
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
        const response = await fetch(`/api/user-company-roles/${id}`, {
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
        const response = await fetch(`/api/user-company-roles/${id}`, {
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

  const setPrimaryCompany = async (companyId) => {
    try {
      const response = await fetch("/api/user-company-roles/primary", {
        method: "PUT", // Changed from POST to PUT
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: session?.user?.id, // Added userId from session
          companyId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to set primary company");
      }

      // Refresh the data
      queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
      return true;
    } catch (error) {
      console.error("Error setting primary company:", error);
      return false;
    }
  };

  return {
    accessibleCompanies,
    primaryCompany,
    setPrimaryCompany,
    userCompanyRoles,
    useCreate,
    useUpdate,
    useDelete,
    ...rest,
  };
};
