// components/permissions/PermissionGuard.js
"use client";

import { useUserPermissions } from "@/hooks/usePermissions";
import { useSession } from "next-auth/react";

/**
 * Component to conditionally render content based on permissions
 * Now supports multi-company permissions
 */
const PermissionGuard = ({
  children,
  permission,
  permissions,
  requireAll = false,
  fallback = null,
  module,
  action,
  role,
  companyId = null,
  requireCompanyAccess = false,
}) => {
  const { data: session } = useSession();
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canPerformAction,
    hasCompanyAccess,
    getRoleInCompany,
    isAdmin,
    isLoading,
  } = useUserPermissions(companyId);

  // Show loading state
  if (isLoading) {
    return fallback || null;
  }

  // Admin bypass (unless specific company access is required)
  if (isAdmin && !requireCompanyAccess) {
    return children;
  }

  // Company access check
  if (companyId && requireCompanyAccess && !hasCompanyAccess(companyId)) {
    return fallback;
  }

  // Role-based check (can be company-specific)
  if (role) {
    if (companyId) {
      const userRoleInCompany = getRoleInCompany(companyId);
      if (userRoleInCompany?.name !== role) {
        return fallback;
      }
    } else {
      if (session?.user?.role !== role) {
        return fallback;
      }
    }
  }

  // Module + action check
  if (module && action) {
    if (!canPerformAction(module, action)) {
      return fallback;
    }
    return children;
  }

  // Single permission check
  if (permission) {
    if (!hasPermission(permission)) {
      return fallback;
    }
    return children;
  }

  // Multiple permissions check
  if (permissions && Array.isArray(permissions)) {
    const hasAccess = requireAll
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);

    if (!hasAccess) {
      return fallback;
    }
  }

  return children;
};

export default PermissionGuard;
