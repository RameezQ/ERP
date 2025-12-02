// Permission Usage Examples - How to use the optimized permission system
"use client";

import { useAuth } from "@/lib/useAuth";
import { Button } from "@heroui/react";
import Link from "next/link";

// Example 1: Simple Button with Permission Check
export const CreateEmployeeButton = () => {
  const { permissions } = useAuth();

  // Only show button if user has permission
  if (!permissions?.hasPermission("employees.create")) {
    return null; // Hide button completely
  }

  return (
    <Button color="primary" onClick={() => console.log("Creating employee...")}>
      Create Employee
    </Button>
  );
};

// Example 2: Button with Disabled State (show but disable)
export const EditEmployeeButton = ({ employeeId }) => {
  const { permissions } = useAuth();

  const canEdit = permissions?.hasPermission("employees.edit");

  return (
    <Button
      color={canEdit ? "primary" : "default"}
      disabled={!canEdit}
      onClick={() => canEdit && console.log("Editing employee...")}
    >
      Edit Employee
    </Button>
  );
};

// Example 3: Multiple Permissions Check
export const PayrollActions = () => {
  const { permissions } = useAuth();

  const canViewPayroll = permissions?.hasPermission("payroll.view");
  const canEditPayroll = permissions?.hasPermission("payroll.edit");
  const canDeletePayroll = permissions?.hasPermission("payroll.delete");

  if (!canViewPayroll) {
    return <div>Access Denied</div>;
  }

  return (
    <div className="flex gap-2">
      <Button color="primary">View Payroll</Button>

      {canEditPayroll && <Button color="warning">Edit Payroll</Button>}

      {canDeletePayroll && <Button color="danger">Delete Payroll</Button>}
    </div>
  );
};

// Example 4: Navigation Links with Permissions
export const NavigationMenu = () => {
  const { permissions } = useAuth();

  const menuItems = [
    {
      name: "Dashboard",
      href: "/dashboard",
      permission: "dashboard.view",
    },
    {
      name: "Employees",
      href: "/hr/employees",
      permission: "employees.view",
    },
    {
      name: "Attendance",
      href: "/hr/attendance",
      permission: "attendance.view",
    },
    {
      name: "Payroll",
      href: "/hr/payroll",
      permission: "payroll.view",
    },
    {
      name: "Settings",
      href: "/settings",
      permission: "settings.view",
    },
  ];

  return (
    <nav className="flex gap-4">
      {menuItems.map((item) => {
        // Only show if user has permission or is admin
        if (
          !permissions?.hasPermission(item.permission) &&
          !permissions?.isAdmin
        ) {
          return null;
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
};

// Example 5: Form Fields with Permissions
export const EmployeeForm = () => {
  const { permissions } = useAuth();

  const canEditSalary = permissions?.hasPermission("employees.edit.salary");
  const canEditPersonalInfo = permissions?.hasPermission(
    "employees.edit.personal"
  );
  const canViewSensitive = permissions?.hasPermission(
    "employees.view.sensitive"
  );

  return (
    <form className="space-y-4">
      {/* Basic fields - everyone can see */}
      <input
        type="text"
        placeholder="Employee Name"
        className="w-full p-2 border rounded"
      />

      <input
        type="email"
        placeholder="Email"
        className="w-full p-2 border rounded"
      />

      {/* Conditional fields based on permissions */}
      {canEditPersonalInfo && (
        <input
          type="text"
          placeholder="Personal Phone"
          className="w-full p-2 border rounded"
        />
      )}

      {canViewSensitive && (
        <input
          type="text"
          placeholder="Social Security Number"
          className="w-full p-2 border rounded"
        />
      )}

      {canEditSalary && (
        <input
          type="number"
          placeholder="Salary"
          className="w-full p-2 border rounded"
        />
      )}

      <Button
        type="submit"
        disabled={!permissions?.hasPermission("employees.create")}
      >
        Save Employee
      </Button>
    </form>
  );
};

// Example 6: Admin-Only Section
export const AdminPanel = () => {
  const { permissions } = useAuth();

  // Only admins can see this entire section
  if (!permissions?.isAdmin) {
    return null;
  }

  return (
    <div className="bg-red-50 p-4 rounded border-2 border-red-200">
      <h2 className="text-red-800 font-bold mb-4">Admin Panel</h2>
      <div className="grid grid-cols-2 gap-4">
        <Button color="danger">Delete All Data</Button>
        <Button color="warning">System Settings</Button>
        <Button color="secondary">User Management</Button>
        <Button color="primary">Backup System</Button>
      </div>
    </div>
  );
};

// Example 7: Permission-Based Table Actions
export const EmployeeTable = ({ employees }) => {
  const { permissions } = useAuth();

  const canEdit = permissions?.hasPermission("employees.edit");
  const canDelete = permissions?.hasPermission("employees.delete");
  const canViewDetails = permissions?.hasPermission("employees.view.details");

  return (
    <table className="w-full border-collapse border">
      <thead>
        <tr className="bg-gray-100">
          <th className="border p-2">Name</th>
          <th className="border p-2">Email</th>
          <th className="border p-2">Department</th>
          {(canEdit || canDelete || canViewDetails) && (
            <th className="border p-2">Actions</th>
          )}
        </tr>
      </thead>
      <tbody>
        {employees?.map((employee) => (
          <tr key={employee.id}>
            <td className="border p-2">{employee.name}</td>
            <td className="border p-2">{employee.email}</td>
            <td className="border p-2">{employee.department}</td>
            {(canEdit || canDelete || canViewDetails) && (
              <td className="border p-2">
                <div className="flex gap-2">
                  {canViewDetails && (
                    <Button size="sm" color="primary">
                      View
                    </Button>
                  )}
                  {canEdit && (
                    <Button size="sm" color="warning">
                      Edit
                    </Button>
                  )}
                  {canDelete && (
                    <Button size="sm" color="danger">
                      Delete
                    </Button>
                  )}
                </div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// Example 8: Conditional Page Sections
export const DashboardPage = () => {
  const { permissions } = useAuth();

  return (
    <div className="space-y-6">
      <h1>Dashboard</h1>

      {/* Always visible section */}
      <div className="bg-blue-50 p-4 rounded">
        <h2>Welcome!</h2>
        <p>This section is visible to everyone.</p>
      </div>

      {/* HR Section - only if user has any HR permission */}
      {permissions?.hasAnyPermission([
        "employees.view",
        "attendance.view",
        "payroll.view",
      ]) && (
        <div className="bg-green-50 p-4 rounded">
          <h2>HR Section</h2>
          <div className="grid grid-cols-3 gap-4">
            {permissions?.hasPermission("employees.view") && (
              <Link
                href="/hr/employees"
                className="p-4 bg-white rounded shadow"
              >
                Employees
              </Link>
            )}
            {permissions?.hasPermission("attendance.view") && (
              <Link
                href="/hr/attendance"
                className="p-4 bg-white rounded shadow"
              >
                Attendance
              </Link>
            )}
            {permissions?.hasPermission("payroll.view") && (
              <Link href="/hr/payroll" className="p-4 bg-white rounded shadow">
                Payroll
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Admin Section */}
      {permissions?.isAdmin && (
        <div className="bg-red-50 p-4 rounded">
          <h2>Admin Tools</h2>
          <p>Only visible to administrators.</p>
        </div>
      )}
    </div>
  );
};

// Example 9: Custom Hook for Permission-Based Components
export const usePermissionCheck = () => {
  const { permissions } = useAuth();

  return {
    // Helper functions for common checks
    canManageEmployees: () =>
      permissions?.hasAnyPermission([
        "employees.create",
        "employees.edit",
        "employees.delete",
      ]),
    canViewFinancials: () =>
      permissions?.hasAnyPermission(["payroll.view", "accounting.view"]),
    canManageSystem: () =>
      permissions?.isAdmin || permissions?.hasPermission("system.manage"),

    // Direct permission functions
    hasPermission: permissions?.hasPermission,
    hasAnyPermission: permissions?.hasAnyPermission,
    hasAllPermissions: permissions?.hasAllPermissions,
    isAdmin: permissions?.isAdmin,

    // Debug info
    getAllPermissions: () => permissions?.userPermissions || [],
  };
};

// Example 10: Using the Custom Hook
export const EmployeeManagementPage = () => {
  const { canManageEmployees, hasPermission, getAllPermissions } =
    usePermissionCheck();

  // Debug: Show all user permissions
  console.log("User has these permissions:", getAllPermissions());

  if (!canManageEmployees()) {
    return <div>Access Denied: You cannot manage employees.</div>;
  }

  return (
    <div>
      <h1>Employee Management</h1>

      <div className="flex gap-4 mb-6">
        {hasPermission("employees.create") && (
          <Button color="primary">Add New Employee</Button>
        )}

        {hasPermission("employees.import") && (
          <Button color="secondary">Import Employees</Button>
        )}

        {hasPermission("employees.export") && (
          <Button color="warning">Export Data</Button>
        )}
      </div>

      {/* Employee list would go here */}
    </div>
  );
};

// Example 11: Simple Permission Wrapper Component
export const PermissionWrapper = ({
  children,
  permission,
  permissions = [],
  requireAll = false,
  fallback = null,
  adminOnly = false,
}) => {
  const { permissions: userPermissions } = useAuth();

  // Admin check
  if (adminOnly && !userPermissions?.isAdmin) {
    return fallback;
  }

  // Single permission check
  if (permission && !userPermissions?.hasPermission(permission)) {
    return fallback;
  }

  // Multiple permissions check
  if (permissions.length > 0) {
    const hasAccess = requireAll
      ? userPermissions?.hasAllPermissions(permissions)
      : userPermissions?.hasAnyPermission(permissions);

    if (!hasAccess) {
      return fallback;
    }
  }

  return children;
};

// Example 12: Using the Permission Wrapper
export const ExampleUsageOfWrapper = () => {
  return (
    <div>
      {/* Single permission */}
      <PermissionWrapper permission="employees.create">
        <Button>Create Employee</Button>
      </PermissionWrapper>

      {/* Multiple permissions (any) */}
      <PermissionWrapper
        permissions={["employees.view", "hr.view"]}
        fallback={<div>No HR access</div>}
      >
        <div>HR Content Here</div>
      </PermissionWrapper>

      {/* Multiple permissions (all required) */}
      <PermissionWrapper
        permissions={["employees.edit", "payroll.edit"]}
        requireAll={true}
        fallback={<div>Need both employee and payroll edit permissions</div>}
      >
        <Button>Edit Employee Salary</Button>
      </PermissionWrapper>

      {/* Admin only */}
      <PermissionWrapper
        adminOnly={true}
        fallback={<div>Admin access required</div>}
      >
        <Button color="danger">Delete Everything</Button>
      </PermissionWrapper>
    </div>
  );
};
