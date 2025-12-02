// app/(main)/admin/permissions/page.js
"use client";

import { useState, useEffect, useMemo } from "react";
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  KeyIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  PlusIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import { Input } from "@/components/ui/Input";

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState("all");
  const [selectedAction, setSelectedAction] = useState("all");
  const [showActiveOnly, setShowActiveOnly] = useState(true);

  // Fetch permissions from API
  useEffect(() => {
    fetchPermissions();
  }, []);

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/permissions");
      if (!response.ok) {
        throw new Error("Failed to fetch permissions");
      }
      const data = await response.json();
      setPermissions(Array.isArray(data) ? data : data.data || []);
    } catch (err) {
      setError(err.message);
      console.error("Error fetching permissions:", err);
    } finally {
      setLoading(false);
    }
  };

  // Get unique modules and actions for filters
  const modules = useMemo(() => {
    const uniqueModules = [...new Set(permissions.map((p) => p.module))].sort();
    return uniqueModules;
  }, [permissions]);

  const actions = useMemo(() => {
    const uniqueActions = [...new Set(permissions.map((p) => p.action))].sort();
    return uniqueActions;
  }, [permissions]);

  // Filter permissions based on search and filters
  const filteredPermissions = useMemo(() => {
    return permissions.filter((permission) => {
      // Search filter
      const matchesSearch =
        searchQuery === "" ||
        permission.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        permission.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
        permission.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (permission.description &&
          permission.description
            .toLowerCase()
            .includes(searchQuery.toLowerCase()));

      // Module filter
      const matchesModule =
        selectedModule === "all" || permission.module === selectedModule;

      // Action filter
      const matchesAction =
        selectedAction === "all" || permission.action === selectedAction;

      // Active filter
      const matchesActive = !showActiveOnly || permission.isActive;

      return matchesSearch && matchesModule && matchesAction && matchesActive;
    });
  }, [
    permissions,
    searchQuery,
    selectedModule,
    selectedAction,
    showActiveOnly,
  ]);

  // Group permissions by module for better display
  const groupedPermissions = useMemo(() => {
    const grouped = {};
    filteredPermissions.forEach((permission) => {
      if (!grouped[permission.module]) {
        grouped[permission.module] = [];
      }
      grouped[permission.module].push(permission);
    });

    // Sort permissions within each module
    Object.keys(grouped).forEach((module) => {
      grouped[module].sort((a, b) => a.action.localeCompare(b.action));
    });

    return grouped;
  }, [filteredPermissions]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading permissions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center">
          <XCircleIcon className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-800">
            Error loading permissions: {error}
          </span>
        </div>
        <button
          onClick={fetchPermissions}
          className="mt-3 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <PermissionGuard
      permission="permissions.view"
      fallback={
        <div className="p-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600 mt-2">
            You don&apos;t have permission to view permissions.
          </p>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <KeyIcon className="h-8 w-8 mr-3 text-blue-600" />
              Permissions Management
            </h1>
            <p className="text-gray-600 mt-1">
              Manage system permissions and access controls
            </p>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search permissions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Module Filter */}
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Modules</option>
              {modules.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </select>

            {/* Action Filter */}
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Actions</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>

            {/* Active Filter */}
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={showActiveOnly}
                onChange={(e) => setShowActiveOnly(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Active only</span>
            </label>
          </div>

          {/* Stats */}
          <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
            <span>
              Showing {filteredPermissions.length} of {permissions.length}{" "}
              permissions
            </span>
            <span>{Object.keys(groupedPermissions).length} modules</span>
          </div>
        </div>

        {/* Permissions List */}
        <div className="space-y-4">
          {Object.keys(groupedPermissions)
            .sort()
            .map((module) => (
              <div
                key={module}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden"
              >
                {/* Module Header */}
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <FunnelIcon className="h-5 w-5 mr-2 text-gray-500" />
                    {module}
                    <span className="ml-2 text-sm font-normal text-gray-500">
                      ({groupedPermissions[module].length} permissions)
                    </span>
                  </h3>
                </div>

                {/* Permissions Grid */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {groupedPermissions[module].map((permission) => (
                      <div
                        key={permission._id || permission.name}
                        className={`p-4 border rounded-lg transition-colors ${
                          permission.isActive
                            ? "border-green-200 bg-green-50"
                            : "border-gray-200 bg-gray-50"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              {permission.isActive ? (
                                <CheckCircleIcon className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircleIcon className="h-4 w-4 text-gray-400" />
                              )}
                              <span className="font-mono text-sm font-medium text-gray-900">
                                {permission.name}
                              </span>
                            </div>

                            <div className="mt-1 text-xs text-gray-500">
                              Action:{" "}
                              <span className="font-medium">
                                {permission.action}
                              </span>
                            </div>

                            {permission.description && (
                              <p className="mt-2 text-sm text-gray-600">
                                {permission.description}
                              </p>
                            )}

                            {permission.createdAt && (
                              <div className="mt-2 text-xs text-gray-400">
                                Created:{" "}
                                {new Date(
                                  permission.createdAt
                                ).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
        </div>

        {/* Empty State */}
        {filteredPermissions.length === 0 && (
          <div className="text-center py-12">
            <KeyIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">
              No permissions found
            </h3>
            <p className="text-gray-600 mt-2">
              {searchQuery ||
              selectedModule !== "all" ||
              selectedAction !== "all"
                ? "Try adjusting your filters"
                : "No permissions are available"}
            </p>
          </div>
        )}
      </div>
    </PermissionGuard>
  );
}
