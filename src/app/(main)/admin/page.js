// app/(main)/admin/page.js
"use client";

import Link from "next/link";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import {
  UserGroupIcon,
  KeyIcon,
  BuildingOfficeIcon,
  ShieldCheckIcon,
  UsersIcon,
  CogIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
} from "@heroicons/react/24/outline";

export default function AdminDashboard() {
  const adminModules = [
    {
      title: "User Permissions Management",
      description: "Assign users to companies and manage their roles",
      href: "/admin/user-permissions",
      icon: UsersIcon,
      permission: "users.view",
      color: "bg-blue-500",
      stats: "Individual Assignment",
    },
    {
      title: "Permission Matrix",
      description: "Visualize permissions across roles and users",
      href: "/admin/permission-matrix",
      icon: ChartBarIcon,
      permission: "permissions.view",
      color: "bg-green-500",
      stats: "Visual Overview",
    },
    {
      title: "Bulk Permissions",
      description: "Assign multiple users to companies at once",
      href: "/admin/bulk-permissions",
      icon: UserGroupIcon,
      permission: "users.edit",
      color: "bg-purple-500",
      stats: "Bulk Operations",
    },
    {
      title: "Roles Management",
      description: "Create and manage system roles",
      href: "/admin/roles",
      icon: ShieldCheckIcon,
      permission: "roles.view",
      color: "bg-orange-500",
      stats: "Role Configuration",
    },
    {
      title: "Companies Management",
      description: "Manage company settings and data",
      href: "/admin/companies",
      icon: BuildingOfficeIcon,
      permission: "companies.view",
      color: "bg-indigo-500",
      stats: "Multi-Tenant Setup",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">
          Administration Dashboard
        </h1>
        <p className="text-gray-600 mt-2">
          Manage users, permissions, roles, and system configuration
        </p>
      </div>

      {/* Quick Stats */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          System Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <CogIcon className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-600">5</div>
            <div className="text-sm text-gray-600">Admin Modules</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <UsersIcon className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-600">∞</div>
            <div className="text-sm text-gray-600">Multi-Company</div>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <ShieldCheckIcon className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-purple-600">✓</div>
            <div className="text-sm text-gray-600">Role-Based</div>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <KeyIcon className="h-8 w-8 text-orange-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-orange-600">Dynamic</div>
            <div className="text-sm text-gray-600">Permissions</div>
          </div>
        </div>
      </div>

      {/* Admin Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {adminModules.map((module) => (
          <PermissionGuard
            key={module.href}
            permission={module.permission}
            fallback={
              <div className="bg-gray-100 rounded-lg p-6 opacity-50">
                <div className="flex items-center mb-4">
                  <div className="h-10 w-10 bg-gray-300 rounded-lg flex items-center justify-center mr-4">
                    <module.icon className="h-6 w-6 text-gray-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-500">
                      {module.title}
                    </h3>
                    <p className="text-sm text-gray-400">Access Restricted</p>
                  </div>
                </div>
                <p className="text-gray-400 text-sm">
                  You don&apos;t have permission to access this module.
                </p>
              </div>
            }
          >
            <Link href={module.href}>
              <div className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-all cursor-pointer group">
                <div className="flex items-center mb-4">
                  <div
                    className={`h-12 w-12 ${module.color} rounded-lg flex items-center justify-center mr-4 group-hover:scale-105 transition-transform`}
                  >
                    <module.icon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600">
                      {module.title}
                    </h3>
                    <p className="text-sm text-blue-600 font-medium">
                      {module.stats}
                    </p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-4">
                  {module.description}
                </p>
                <div className="flex items-center text-blue-600 text-sm font-medium group-hover:text-blue-700">
                  Access Module
                  <svg
                    className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>
            </Link>
          </PermissionGuard>
        ))}
      </div>

      {/* Getting Started Guide */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <ClipboardDocumentListIcon className="h-5 w-5 mr-2" />
          Getting Started with Multi-Company Permissions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Initial Setup</h3>
            <ol className="text-sm text-gray-600 space-y-1">
              <li>1. Configure system permissions</li>
              <li>2. Create company-specific roles</li>
              <li>3. Set up companies and departments</li>
              <li>4. Assign users to companies with roles</li>
            </ol>
          </div>
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Best Practices</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Use role-based permissions for consistency</li>
              <li>• Set primary companies for user defaults</li>
              <li>• Use department-level access when needed</li>
              <li>• Regular audit permission assignments</li>
            </ul>
          </div>
        </div>
      </div>

      {/* System Features */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Permission System Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="text-center p-4 border border-gray-100 rounded-lg">
            <div className="text-lg font-bold text-gray-900">Multi-Company</div>
            <div className="text-sm text-gray-600">
              Users can access multiple companies
            </div>
          </div>
          <div className="text-center p-4 border border-gray-100 rounded-lg">
            <div className="text-lg font-bold text-gray-900">Role-Based</div>
            <div className="text-sm text-gray-600">
              Flexible role and permission system
            </div>
          </div>
          <div className="text-center p-4 border border-gray-100 rounded-lg">
            <div className="text-lg font-bold text-gray-900">Access Levels</div>
            <div className="text-sm text-gray-600">
              Company, Department, Team, Personal
            </div>
          </div>
          <div className="text-center p-4 border border-gray-100 rounded-lg">
            <div className="text-lg font-bold text-gray-900">Custom Rules</div>
            <div className="text-sm text-gray-600">
              Additional and denied permissions
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
