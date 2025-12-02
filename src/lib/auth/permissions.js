// Permission roles and checks
export const ROLES = {
  ADMIN: "admin",
  HR: "hr",
  EMPLOYEE: "employee",
  MANAGER: "manager",
};

export const PERMISSIONS = {
  READ_EMPLOYEES: "read:employees",
  WRITE_EMPLOYEES: "write:employees",
  DELETE_EMPLOYEES: "delete:employees",
  READ_DEPARTMENTS: "read:departments",
  WRITE_DEPARTMENTS: "write:departments",
};

export function hasPermission(userRole, permission) {
  const rolePermissions = {
    [ROLES.ADMIN]: Object.values(PERMISSIONS),
    [ROLES.HR]: [
      PERMISSIONS.READ_EMPLOYEES,
      PERMISSIONS.WRITE_EMPLOYEES,
      PERMISSIONS.READ_DEPARTMENTS,
      PERMISSIONS.WRITE_DEPARTMENTS,
    ],
    [ROLES.MANAGER]: [PERMISSIONS.READ_EMPLOYEES, PERMISSIONS.READ_DEPARTMENTS],
    [ROLES.EMPLOYEE]: [PERMISSIONS.READ_EMPLOYEES],
  };

  return rolePermissions[userRole]?.includes(permission) || false;
}

export function requireAuth(handler) {
  return async (req, res) => {
    // Add auth logic here
    return handler(req, res);
  };
}
