// app/lib/permissions.js
import { USER_ROLES, ROLE_PERMISSIONS } from "../constants/index.js";

/**
 * LEGACY STATIC PERMISSIONS - Use dynamic permissions from useUserPermissions hook instead
 * These are kept for backward compatibility
 */

/**
 * Check if a user has a specific permission (LEGACY)
 * @param {string} userRole - The user's role
 * @param {string} permission - The permission to check
 * @returns {boolean}
 */
export function hasPermission(userRole, permission) {
  if (!userRole || !permission) return false;

  const rolePermissions = ROLE_PERMISSIONS[userRole] || [];
  return rolePermissions.includes(permission);
}

/**
 * NEW DYNAMIC PERMISSION FUNCTIONS
 * These work with the database-driven permission system
 */

/**
 * Check if user has permission using dynamic system
 * @param {Array} userPermissions - Array of permission names from database
 * @param {string} permission - Permission to check
 * @returns {boolean}
 */
export function hasPermissionDynamic(userPermissions, permission) {
  if (!userPermissions || !permission) return false;
  return userPermissions.includes(permission);
}

/**
 * Check if user has any of the specified permissions (dynamic)
 * @param {Array} userPermissions - Array of permission names from database
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAnyPermissionDynamic(userPermissions, permissions) {
  if (!userPermissions || !permissions || !Array.isArray(permissions))
    return false;
  return permissions.some((permission) =>
    hasPermissionDynamic(userPermissions, permission)
  );
}

/**
 * Check if user has all of the specified permissions (dynamic)
 * @param {Array} userPermissions - Array of permission names from database
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAllPermissionsDynamic(userPermissions, permissions) {
  if (!userPermissions || !permissions || !Array.isArray(permissions))
    return false;
  return permissions.every((permission) =>
    hasPermissionDynamic(userPermissions, permission)
  );
}

/**
 * Check if user can access a module (dynamic)
 * @param {Array} userPermissions - Array of permission names from database
 * @param {string} module - Module name
 * @returns {boolean}
 */
export function canAccessModuleDynamic(userPermissions, module) {
  return hasPermissionDynamic(userPermissions, `${module}.view`);
}

/**
 * Check if user can perform action on module (dynamic)
 * @param {Array} userPermissions - Array of permission names from database
 * @param {string} module - Module name
 * @param {string} action - Action name
 * @returns {boolean}
 */
export function canPerformActionDynamic(userPermissions, module, action) {
  return hasPermissionDynamic(userPermissions, `${module}.${action}`);
}

/**
 * LEGACY FUNCTIONS - Use dynamic versions above
 */

/**
 * Check if user has any of the specified permissions
 * @param {string} userRole - The user's role
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAnyPermission(userRole, permissions) {
  if (!userRole || !permissions || !Array.isArray(permissions)) return false;

  return permissions.some((permission) => hasPermission(userRole, permission));
}

/**
 * Check if user has all of the specified permissions
 * @param {string} userRole - The user's role
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAllPermissions(userRole, permissions) {
  if (!userRole || !permissions || !Array.isArray(permissions)) return false;

  return permissions.every((permission) => hasPermission(userRole, permission));
}

/**
 * Check if user is admin
 * @param {string} userRole - The user's role
 * @returns {boolean}
 */
export function isAdmin(userRole) {
  return userRole === USER_ROLES.ADMIN;
}

/**
 * Check if user is manager or above
 * @param {string} userRole - The user's role
 * @returns {boolean}
 */
export function isManagerOrAbove(userRole) {
  return [USER_ROLES.ADMIN, USER_ROLES.MANAGER].includes(userRole);
}

/**
 * Check if user is HR or above
 * @param {string} userRole - The user's role
 * @returns {boolean}
 */
export function isHROrAbove(userRole) {
  return [USER_ROLES.ADMIN, USER_ROLES.MANAGER, USER_ROLES.HR].includes(
    userRole
  );
}

/**
 * Get all permissions for a role
 * @param {string} userRole - The user's role
 * @returns {string[]}
 */
export function getRolePermissions(userRole) {
  return ROLE_PERMISSIONS[userRole] || [];
}

/**
 * Check if user can access a specific resource
 * @param {Object} user - The user object
 * @param {string} resource - The resource to check
 * @param {string} action - The action to perform
 * @returns {boolean}
 */
export function canAccessResource(user, resource, action) {
  if (!user || !user.role) return false;

  const permission = `${resource}:${action}`;
  return hasPermission(user.role, permission);
}

/**
 * Filter data based on user permissions
 * @param {Object} user - The user object
 * @param {Array} data - The data to filter
 * @param {Function} filterFn - Custom filter function
 * @returns {Array}
 */
export function filterByPermissions(user, data, filterFn) {
  if (!user || !data || !Array.isArray(data)) return [];

  if (isAdmin(user.role)) {
    return data; // Admin can see everything
  }

  if (typeof filterFn === "function") {
    return data.filter((item) => filterFn(user, item));
  }

  return data;
}

/**
 * Middleware to check permissions for API routes
 * @param {string[]} requiredPermissions - Required permissions
 * @returns {Function}
 */
export function requirePermissions(requiredPermissions) {
  return (req, res, next) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const hasRequiredPermissions = hasAllPermissions(
      user.role,
      requiredPermissions
    );

    if (!hasRequiredPermissions) {
      return res.status(403).json({
        error: "Insufficient permissions",
        required: requiredPermissions,
        userRole: user.role,
      });
    }

    next();
  };
}

/**
 * Check if user can perform action on specific employee
 * @param {Object} user - The user object
 * @param {Object} employee - The employee object
 * @param {string} action - The action to perform
 * @returns {boolean}
 */
export function canPerformActionOnEmployee(user, employee, action) {
  if (!user || !employee) return false;

  // Admin can do everything
  if (isAdmin(user.role)) return true;

  // Check if user has the general permission
  if (!canAccessResource(user, "employees", action)) return false;

  // Additional checks based on role and relationship
  if (user.role === USER_ROLES.MANAGER) {
    // Managers can only manage employees in their department
    return user.department === employee.companyInfo?.department;
  }

  if (user.role === USER_ROLES.HR) {
    // HR can manage all employees
    return true;
  }

  if (user.role === USER_ROLES.EMPLOYEE) {
    // Employees can only view/edit their own profile
    return (
      action === "read" &&
      (user._id?.toString() === employee.userId?.toString() ||
        user.email === employee.personalInfo?.email)
    );
  }

  return false;
}

/**
 * Get accessible menu items based on user permissions
 * @param {Object} user - The user object
 * @returns {Array}
 */
export function getAccessibleMenuItems(user) {
  if (!user) return [];

  const menuItems = [];

  // Dashboard is accessible to all authenticated users
  menuItems.push({
    name: "Dashboard",
    href: "/dashboard",
    icon: "HomeIcon",
  });

  // HR Section
  if (
    canAccessResource(user, "employees", "read") ||
    canAccessResource(user, "payroll", "read") ||
    hasAnyPermission(user.role, ["VIEW_EMPLOYEES", "MANAGE_PAYROLL"])
  ) {
    menuItems.push({
      name: "HR",
      icon: "BriefcaseIcon",
      children: [
        ...(canAccessResource(user, "employees", "read")
          ? [
              {
                name: "Employee",
                href: "/hr/employees",
                icon: "UserGroupIcon",
              },
            ]
          : []),
        ...(canAccessResource(user, "payroll", "read")
          ? [
              {
                name: "Payroll",
                href: "/hr/payroll",
                icon: "CurrencyDollarIcon",
              },
            ]
          : []),
        ...(hasAnyPermission(user.role, ["VIEW_LEAVES", "MANAGE_LEAVES"])
          ? [
              {
                name: "Request",
                href: "/hr/request",
                icon: "FolderIcon",
              },
            ]
          : []),
      ],
    });
  }

  // Users section (admin and HR only)
  if (canAccessResource(user, "users", "read")) {
    menuItems.push({
      name: "Users",
      href: "/users",
      icon: "UserGroupIcon",
    });
  }

  // SetUp Section (admin and HR only)
  if (
    hasAnyPermission(user.role, ["MANAGE_DEPARTMENTS", "SYSTEM_SETTINGS"]) ||
    user.role === "admin" ||
    user.role === "hr"
  ) {
    menuItems.push({
      name: "SetUp",
      icon: "CogIcon",
      children: [
        ...(hasAnyPermission(user.role, [
          "MANAGE_DEPARTMENTS",
          "SYSTEM_SETTINGS",
        ])
          ? [
              {
                name: "Company",
                href: "/config/company",
                icon: "BuildingOfficeIcon",
              },
            ]
          : []),
        ...(hasAnyPermission(user.role, [
          "MANAGE_DEPARTMENTS",
          "SYSTEM_SETTINGS",
        ])
          ? [
              {
                name: "Designation",
                href: "/config/designation",
                icon: "UsersIcon",
              },
            ]
          : []),
        ...(hasAnyPermission(user.role, [
          "MANAGE_DEPARTMENTS",
          "SYSTEM_SETTINGS",
        ])
          ? [
              {
                name: "Department",
                href: "/config/department",
                icon: "UserGroupIcon",
              },
            ]
          : []),
      ],
    });
  }

  // Reports section
  if (canAccessResource(user, "reports", "read")) {
    menuItems.push({
      name: "Reports",
      href: "/reports",
      icon: "ChartBarIcon",
    });
  }

  return menuItems;
}
