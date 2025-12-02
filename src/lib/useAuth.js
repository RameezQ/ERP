// src/hooks/useAuth.js
"use client";

import { useSession } from "next-auth/react";
import { useMemo } from "react";
import { useUserPermissions } from "../hooks/usePermissions.js";
import { useCompanyContext } from "../providers/CompanyProvider.js";

export function useAuth() {
  const { data: session, status } = useSession();
  const { currentCompanyId } = useCompanyContext();
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canPerformAction,
    isAdmin,
    currentCompanyRole,
    effectiveCompanyId,
    isLoading: permissionsLoading,
    userPermissions,
  } = useUserPermissions(currentCompanyId);

  const user = useMemo(() => {
    return session?.user || null;
  }, [session]);

  const isLoading = status === "loading" || permissionsLoading;
  const isAuthenticated = status === "authenticated";

  // Create permissions object compatible with existing code
  const permissions = useMemo(() => {
    if (!user || permissionsLoading) return {};

    return {
      // ONLY the dynamic functions - no static permissions
      hasPermission,
      hasAnyPermission,
      hasAllPermissions,
      canPerformAction,
      isAdmin,

      // Company context
      currentCompanyRole,
      effectiveCompanyId,
      userPermissions, // Optimized: Array of permission strings instead of full objects
    };
  }, [
    user,
    permissionsLoading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canPerformAction,
    isAdmin,
    currentCompanyRole,
    effectiveCompanyId,
    userPermissions,
  ]);

  return {
    user,
    isLoading,
    isAuthenticated,
    permissions,
  };
}
