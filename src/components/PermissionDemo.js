// Test component to demonstrate admin vs regular user permissions
"use client";

import { useAuth } from "@/lib/useAuth";
import { Button } from "@heroui/react";
import Link from "next/link";

export const PermissionDemo = () => {
  const { permissions } = useAuth();

  const testItems = [
    { name: "Dashboard", permission: "dashboard.view", href: "/dashboard" },
    { name: "Employees", permission: "employees.view", href: "/hr/employees" },
    {
      name: "Attendance",
      permission: "attendance.view",
      href: "/hr/attendance",
    },
    { name: "Payroll", permission: "payroll.view", href: "/hr/payroll" },
    { name: "Settings", permission: "settings.view", href: "/settings" },
  ];

  return (
    <div className="p-6 bg-gray-50 rounded-lg">
      <h2 className="text-xl font-bold mb-4">🔐 Permission System Demo</h2>

      {/* User Info */}
      <div className="mb-6 p-4 bg-white rounded border">
        <h3 className="font-semibold mb-2">👤 Current User Status:</h3>
        <p className="text-sm">
          <strong>Type:</strong>{" "}
          {permissions?.isAdmin ? "🔑 ADMIN" : "👤 Regular User"}
        </p>
        <p className="text-sm">
          <strong>Permissions:</strong>{" "}
          {permissions?.userPermissions?.length || 0} total
        </p>
        {permissions?.userPermissions && (
          <p className="text-xs text-gray-600 mt-1">
            [{permissions.userPermissions.join(", ")}]
          </p>
        )}
      </div>

      {/* Test Results */}
      <div className="mb-6">
        <h3 className="font-semibold mb-3">🧪 Permission Test Results:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {testItems.map((item) => {
            const hasAccess = permissions?.hasPermission(item.permission);
            const reason = permissions?.isAdmin
              ? "Admin Access"
              : permissions?.userPermissions?.includes(item.permission)
              ? "Has Permission"
              : "No Permission";

            return (
              <div
                key={item.permission}
                className={`p-3 rounded border ${
                  hasAccess
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{item.name}</span>
                  <span
                    className={`text-sm ${
                      hasAccess ? "text-green-700" : "text-red-700"
                    }`}
                  >
                    {hasAccess ? "✅" : "❌"} {reason}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1">{item.permission}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Working Examples */}
      <div>
        <h3 className="font-semibold mb-3">🚀 Working Examples:</h3>

        <div className="space-y-3">
          {/* Example 1: Show/Hide based on permission */}
          <div className="p-3 bg-white rounded border">
            <h4 className="text-sm font-medium mb-2">
              Example 1: Show/Hide Links
            </h4>
            <div className="flex flex-wrap gap-2">
              {permissions?.hasPermission("dashboard.view") && (
                <Link
                  href="/dashboard"
                  className="px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
                >
                  Dashboard
                </Link>
              )}
              {permissions?.hasPermission("employees.view") && (
                <Link
                  href="/hr/employees"
                  className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                >
                  Employees
                </Link>
              )}
              {permissions?.hasPermission("settings.view") && (
                <Link
                  href="/settings"
                  className="px-3 py-1 bg-purple-500 text-white text-sm rounded hover:bg-purple-600"
                >
                  Settings
                </Link>
              )}
            </div>
            {!permissions?.hasPermission("dashboard.view") &&
              !permissions?.hasPermission("employees.view") &&
              !permissions?.hasPermission("settings.view") && (
                <p className="text-gray-500 text-sm">
                  No accessible links for current user
                </p>
              )}
          </div>

          {/* Example 2: Disable buttons */}
          <div className="p-3 bg-white rounded border">
            <h4 className="text-sm font-medium mb-2">
              Example 2: Enable/Disable Buttons
            </h4>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={!permissions?.hasPermission("employees.create")}
                color={
                  permissions?.hasPermission("employees.create")
                    ? "primary"
                    : "default"
                }
              >
                Create Employee
              </Button>
              <Button
                size="sm"
                disabled={!permissions?.hasPermission("payroll.edit")}
                color={
                  permissions?.hasPermission("payroll.edit")
                    ? "warning"
                    : "default"
                }
              >
                Edit Payroll
              </Button>
              <Button
                size="sm"
                disabled={!permissions?.isAdmin}
                color={permissions?.isAdmin ? "danger" : "default"}
              >
                Admin Only
              </Button>
            </div>
          </div>

          {/* Example 3: Admin section */}
          {permissions?.isAdmin && (
            <div className="p-3 bg-red-50 border border-red-200 rounded">
              <h4 className="text-sm font-medium mb-2 text-red-800">
                Example 3: Admin Only Section
              </h4>
              <p className="text-red-700 text-sm">
                This section is only visible to administrators!
              </p>
              <Button size="sm" color="danger" className="mt-2">
                Delete Everything
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Code Examples */}
      <div className="mt-6 p-4 bg-gray-900 text-green-400 rounded font-mono text-xs">
        <h4 className="text-white font-bold mb-2">💻 Code Examples:</h4>
        <div className="space-y-1">
          <div>
            {
              '// Show/Hide: {permissions?.hasPermission("dashboard.view") && <Link>Dashboard</Link>}'
            }
          </div>
          <div>
            {
              '// Disable: <Button disabled={!permissions?.hasPermission("edit")} />'
            }
          </div>
          <div>{"// Admin: {permissions?.isAdmin && <AdminPanel />}"}</div>
          <div>
            {
              '// Multiple: {permissions?.hasAnyPermission(["view", "edit"]) && <Component />}'
            }
          </div>
        </div>
      </div>
    </div>
  );
};
