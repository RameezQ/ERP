// app/(main)/admin/permission-matrix/page.js
"use client";

import { useState, useMemo } from "react";
import {
  usePermissions,
  useRoles,
  useUserCompanyRoles,
} from "@/hooks/usePermissions";
import { useCompanies } from "@/hooks/useCrud";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  BuildingOfficeIcon,
  KeyIcon,
  CheckCircleIcon,
  XCircleIcon,
  MinusCircleIcon,
} from "@heroicons/react/24/outline";

export default function PermissionMatrixPage() {
  const [selectedCompany, setSelectedCompany] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("roles"); // 'roles', 'users', 'permissions'

  // Fetch data using correct hook pattern
  const { data: permissions = [], isLoading: permissionsLoading } =
    usePermissions();

  const rolesQuery = useRoles(true); // includePermissions = true
  const roles = rolesQuery.data || [];
  const rolesLoading = rolesQuery.isLoading;

  const { useGetAll: getAllCompanies } = useCompanies();
  const { data: companiesData = [], isLoading: companiesLoading } =
    getAllCompanies();

  // Handle both wrapped and unwrapped API responses
  const companies = companiesData.companies || companiesData || [];

  // Debug: log the actual companies data structure
  console.log("🏢 Companies data:", {
    companiesData,
    companies,
    isArray: Array.isArray(companies),
  });

  // Group permissions by module
  const permissionsByModule = useMemo(() => {
    const grouped = {};
    permissions.forEach((permission) => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = [];
      }
      grouped[permission.module].push(permission);
    });
    return grouped;
  }, [permissions]);

  // Filter roles based on search
  const filteredRoles = useMemo(() => {
    if (!searchQuery.trim()) return roles;
    return roles.filter(
      (role) =>
        role.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        role.systemRole.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [roles, searchQuery]);

  const modules = Object.keys(permissionsByModule);

  return (
    <PermissionGuard permission="permissions.view">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Permission Matrix
            </h1>
            <p className="text-gray-600 mt-1">
              Visualize and manage permissions across roles and users
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex flex-wrap items-center gap-4">
            {/* View Mode Selector */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              {[
                { key: "roles", label: "Roles", icon: UserGroupIcon },
                { key: "permissions", label: "Permissions", icon: KeyIcon },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setViewMode(key)}
                  className={`
                    flex items-center px-3 py-2 cursor-pointer rounded text-sm font-medium transition-all
                    ${
                      viewMode === key
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }
                  `}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {label}
                </button>
              ))}
            </div>

            {/* Company Filter */}
            <div className="flex items-center space-x-2">
              <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="border cursor-pointer border-gray-300 rounded px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
                disabled={companiesLoading}
              >
                <option value="">All Companies</option>
                {companiesLoading ? (
                  <option value="">Loading companies...</option>
                ) : Array.isArray(companies) ? (
                  companies.map((company) => (
                    <option key={company._id} value={company._id}>
                      {company.companyName}
                    </option>
                  ))
                ) : (
                  <option value="">No companies available</option>
                )}
              </select>
            </div>

            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search roles or permissions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg border border-gray-200">
          {viewMode === "roles" ? (
            <RolePermissionMatrix
              roles={filteredRoles}
              permissions={permissions}
              permissionsByModule={permissionsByModule}
              modules={modules}
              isLoading={rolesLoading || permissionsLoading}
            />
          ) : (
            <PermissionRoleMatrix
              roles={filteredRoles}
              permissions={permissions}
              permissionsByModule={permissionsByModule}
              modules={modules}
              searchQuery={searchQuery}
              isLoading={rolesLoading || permissionsLoading}
            />
          )}
        </div>
      </div>
    </PermissionGuard>
  );
}

// Matrix showing roles vs permissions
function RolePermissionMatrix({
  roles,
  permissions,
  permissionsByModule,
  modules,
  isLoading,
}) {
  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading permission matrix...</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto">
      <table className="w-full h-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="sticky left-0 bg-gray-50 px-6 py-4 text-left text-sm font-medium text-gray-900 z-10">
              Role
            </th>
            {modules.map((module) => (
              <th
                key={module}
                className=" text-center text-sm font-medium text-gray-900 min-w-32"
              >
                <div className=" whitespace-nowrap">{module}</div>
              </th>
            ))}
            <th className="px-6 py-4 text-center text-sm font-medium text-gray-900">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {roles.map((role, roleIndex) => (
            <tr
              key={role._id}
              className={roleIndex % 2 === 0 ? "bg-white" : "bg-gray-50"}
            >
              <td className="sticky left-0 bg-inherit px-6 py-4 z-10">
                <div>
                  <div className="font-medium text-gray-900">
                    {role.displayName}
                  </div>
                  <div className="text-sm text-gray-500">{role.systemRole}</div>
                  <div className="text-xs text-gray-400">
                    {role.permissions.length} permissions
                  </div>
                </div>
              </td>
              {modules.map((module) => {
                const modulePermissions = permissionsByModule[module] || [];
                const roleModulePermissions = role.permissions.filter((rp) =>
                  modulePermissions.some(
                    (mp) => mp.module === rp.module && mp.action === rp.action
                  )
                );
                const hasPermissions = roleModulePermissions.length > 0;
                const hasAllPermissions =
                  roleModulePermissions.length === modulePermissions.length;

                return (
                  <td key={module} className="px-2 py-4 text-center">
                    <div className="flex items-center justify-center">
                      {hasAllPermissions ? (
                        <CheckCircleIcon
                          className="h-5 w-5 text-green-500"
                          title="Full Access"
                        />
                      ) : hasPermissions ? (
                        <MinusCircleIcon
                          className="h-5 w-5 text-yellow-500"
                          title="Partial Access"
                        />
                      ) : (
                        <XCircleIcon
                          className="h-5 w-5 text-gray-300"
                          title="No Access"
                        />
                      )}
                    </div>
                    {hasPermissions && (
                      <div className="text-xs text-gray-500 mt-1">
                        {roleModulePermissions.length}/
                        {modulePermissions.length}
                      </div>
                    )}
                  </td>
                );
              })}
              <td className="px-6 py-4 text-center">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {role.permissions.length}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Matrix showing permissions vs roles
function PermissionRoleMatrix({
  roles,
  permissions,
  permissionsByModule,
  modules,
  searchQuery,
  isLoading,
}) {
  // Filter permissions based on search
  const filteredPermissions = useMemo(() => {
    if (!searchQuery.trim()) return permissions;
    return permissions.filter(
      (permission) =>
        `${permission.module}.${permission.action}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        permission.description
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase())
    );
  }, [permissions, searchQuery]);

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading permission matrix...</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="sticky left-0 bg-gray-50 px-6 py-4 text-left text-sm font-medium text-gray-900 z-10">
              Permission
            </th>
            {roles.map((role) => (
              <th
                key={role._id}
                className="px-3 py-4 text-center text-sm font-medium text-gray-900 min-w-24"
              >
                <div className="whitespace-nowrap">{role.displayName}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {modules.map((module) => {
            const modulePermissions = filteredPermissions.filter(
              (p) => p.module === module
            );
            if (modulePermissions.length === 0) return null;

            return modulePermissions.map((permission, index) => (
              <tr
                key={`${permission.module}.${permission.action}`}
                className="hover:bg-gray-50"
              >
                <td className="sticky left-0 bg-white hover:bg-gray-50 px-6 py-4 z-10">
                  <div>
                    <div className="font-medium text-gray-900">
                      {permission.module}.{permission.action}
                    </div>
                    {permission.description && (
                      <div className="text-sm text-gray-500 mt-1">
                        {permission.description}
                      </div>
                    )}
                    <div className="text-xs text-gray-400 mt-1">
                      Module: {permission.module}
                    </div>
                  </div>
                </td>
                {roles.map((role) => {
                  const hasPermission = role.permissions.some(
                    (rp) =>
                      rp.module === permission.module &&
                      rp.action === permission.action
                  );

                  return (
                    <td key={role._id} className="px-3 py-4 text-center">
                      <div className="flex items-center justify-center">
                        {hasPermission ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircleIcon className="h-5 w-5 text-gray-300" />
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}
