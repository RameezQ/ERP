// Lightweight user permissions hook - only fetches needed data
"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useCompanyContext } from "../providers/CompanyProvider.js";

export const useUserPermissions = (contextCompanyId = null) => {
  const { data: session } = useSession();
  const { currentCompanyId } = useCompanyContext();

  // Use context company ID if provided, otherwise use current company
  const effectiveCompanyId = contextCompanyId || currentCompanyId;

  // Fetch only the current user's permissions for the current company
  const { data: permissionData, isLoading } = useQuery({
    queryKey: ["currentUserPermissions", effectiveCompanyId],
    queryFn: async () => {
      const response = await fetch(
        `/api/user/permissions?companyId=${effectiveCompanyId}`
      );
      if (!response.ok) throw new Error("Failed to fetch user permissions");
      const result = await response.json();
      return result.data || {};
    },
    enabled: !!session?.user && !!effectiveCompanyId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Extract only what we need from the response
  const userPermissions = permissionData?.permissions || [];
  const isAdmin = permissionData?.isAdmin || false;
  const currentRole = permissionData?.currentRole || null;

  // Simple permission check function
  const hasPermission = (permission) => {
    if (isAdmin) return true;
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions) => {
    if (isAdmin) return true;
    return permissions.some((permission) =>
      userPermissions.includes(permission)
    );
  };

  const hasAllPermissions = (permissions) => {
    if (isAdmin) return true;
    return permissions.every((permission) =>
      userPermissions.includes(permission)
    );
  };

  const canPerformAction = (module, action) => {
    return hasPermission(`${module}.${action}`);
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canPerformAction,
    isAdmin,
    currentRole,
    effectiveCompanyId,
    isLoading,
    userPermissions, // Array of permission strings for debugging
  };
};
