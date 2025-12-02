// app/(main)/admin/user-permissions/page.js
"use client";

import { useState, useMemo } from "react";
import { useUsers } from "@/hooks/useCrud";
import { useUserCompanyRoles } from "@/hooks/useUserCompanyRoles";
import { useRoles } from "@/hooks/usePermissions";
import { useCompanyContext } from "@/providers/CompanyProvider";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  UserIcon,
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import UserCompanyRoleModal from "@/components/admin/UserCompanyRoleModal";
import { PrimaryButton, SecButton } from "@/components/ui";
import InputField from "@/components/reports/InputFiled";
import { Search } from "lucide-react";

export default function UserPermissionsPage() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize =50;

  // Get company context
  const {
    currentCompany,
    currentCompanyId,
    viewMode,
    isLoading: companyLoading,
  } = useCompanyContext();

  // Debounce search query
  useMemo(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch data with pagination and search
  const { useGetAll: getAllUsers } = useUsers();
  const { data: usersResponse = {}, isLoading: usersLoading } = getAllUsers({
    search: debouncedSearch,
    page,
    pageSize,
  });

  // Memoize users array to prevent unnecessary re-renders
  const users = useMemo(() => {
    return usersResponse?.data || usersResponse?.users || [];
  }, [usersResponse]);

  const pagination = useMemo(() => {
    return (
      usersResponse?.pagination || {
        total: users.length,
        page: 1,
        pageSize: users.length,
        totalPages: 1,
      }
    );
  }, [usersResponse, users]);

  // Use users directly from backend (already filtered)
  const filteredUsers = users;

  console.log("🏢 Current Company:", currentCompany);
  console.log("📊 Users Response:", usersResponse);
  console.log("📄 Pagination:", pagination);

  return (
    <PermissionGuard
      permission="users.view"
      fallback={
        <div className="p-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600 mt-2">
            You don&apos;t have permission to manage user permissions.
          </p>
        </div>
      }>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              User Permissions Management
            </h1>
            <div className="flex items-center space-x-2 mt-1">
              <p className="text-gray-600">
                Assign users to companies and manage their roles
              </p>
              {currentCompany && (
                <div className="flex items-center space-x-2 ml-4">
                  <BuildingOfficeIcon className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-600">
                    {currentCompany.companyName}
                  </span>
                  <span className="text-xs text-gray-500">
                    ({viewMode === "current" ? "Current Only" : "All Companies"}
                    )
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center space-x-4">
            <InputField
              size="sm"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startContent={<Search size={18} className="text-gray-400 " />}
            />
            <span className="text-sm text-gray-500">
              {filteredUsers?.length} users
            </span>
          </div>
        </div>

        {/* Users Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Users List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="px-4 py-3 border-b border-gray-200">
                <h3 className="font-medium text-gray-900 flex items-center">
                  <UsersIcon className="h-5 w-5 mr-2" />
                  Users ({pagination.total || filteredUsers?.length})
                </h3>
                {pagination.totalPages > 1 && (
                  <p className="text-xs text-gray-500 mt-1">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                )}
              </div>

              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {usersLoading ? (
                  <div className="p-4 text-center text-gray-500">
                    Loading users...
                  </div>
                ) : filteredUsers?.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    No users found
                  </div>
                ) : (
                  filteredUsers?.map((user) => (
                    <div
                      key={user._id}
                      className={`
                        p-4 cursor-pointer transition-all hover:bg-gray-50
                        ${
                          selectedUser?._id === user._id
                            ? "bg-blue-50 border-r-2 border-blue-500"
                            : ""
                        }
                      `}
                      onClick={() => setSelectedUser(user)}>
                      {console.log(filteredUsers, "All Users Data")}
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-sm font-medium">
                          {user.firstName?.charAt(0)?.toUpperCase() ||
                            user.name?.charAt(0)?.toUpperCase() ||
                            "U"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 ">
                            <p className="font-medium text-gray-900 truncate">
                              {user.firstName || user.name}
                            </p>
                            <h3 className="inline-block bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full border border-blue-200">
                              {user.department?.title || "N/A"}
                            </h3>
                          </div>
                          <p className="text-sm text-gray-500 truncate">
                            {user.email}
                          </p>
                          <p className="text-xs text-gray-400">
                            Role: {user.role}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* User Company Roles */}
          <div className="lg:col-span-2">
            {selectedUser ? (
              <UserCompanyRolesPanel
                user={selectedUser}
                onAssignRole={() => setShowAssignModal(true)}
              />
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <UserIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">
                  Select a User
                </h3>
                <p className="text-gray-600 mt-2">
                  Choose a user from the left panel to manage their company
                  roles and permissions.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Assign Role Modal */}
        {showAssignModal && selectedUser && (
          <UserCompanyRoleModal
            user={selectedUser}
            onClose={() => setShowAssignModal(false)}
            onSuccess={() => {
              setShowAssignModal(false);
              // Refresh data if needed
            }}
          />
        )}
      </div>
    </PermissionGuard>
  );
}

// Component to show user's company roles
function UserCompanyRolesPanel({ user, onAssignRole }) {
  const [editingRole, setEditingRole] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Use the correct hook structure
  const userCompanyRolesQuery = useUserCompanyRoles(user._id);
  const { data: userCompanyRoles = [], isLoading } = userCompanyRolesQuery;

  const { useDelete, useUpdate } = useUserCompanyRoles();
  const deleteMutation = useDelete();
  const updateMutation = useUpdate();

  // Debug logging
  console.log("🔍 UserCompanyRolesPanel Debug:");
  console.log("Selected user:", user);
  console.log("User ID:", user._id);
  console.log("UserCompanyRoles query:", userCompanyRolesQuery);
  console.log("UserCompanyRoles data:", userCompanyRoles);
  console.log("Is loading:", isLoading);

  const handleEditRole = (userRole) => {
    console.log("📝 Edit role clicked:", userRole);
    setEditingRole(userRole);
    setShowEditModal(true);
  };

  const handleDeleteRole = async (roleId) => {
    if (
      confirm("Are you sure you want to remove this user from this company?")
    ) {
      try {
        await deleteMutation.mutateAsync(roleId);
      } catch (error) {
        console.error("Error deleting role:", error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {user.firstName}&apos;s Company Roles
            </h3>
            <p className="text-gray-600 mt-1">
              Companies and roles assigned to this user
            </p>
          </div>
          <PermissionGuard permission="users.edit">
            <PrimaryButton onClick={onAssignRole} size="sm">
              <PlusIcon className="h-4 w-4 mr-2" />
              Assign to Company
            </PrimaryButton>
          </PermissionGuard>
        </div>
      </div>

      <div className="p-6">
        {userCompanyRoles.length === 0 ? (
          <div className="text-center py-8  space-y-3">
            <BuildingOfficeIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900">
              No Company Assignments
            </h4>
            <p className="text-gray-600 mt-2">
              This user is not assigned to any companies yet.
            </p>
            <PermissionGuard permission="users.edit">
              <SecButton onClick={onAssignRole}>Assign to Company</SecButton>
            </PermissionGuard>
          </div>
        ) : (
          <div className="space-y-4">
            {userCompanyRoles.map((userRole) => (
              <div
                key={userRole._id}
                className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    {userRole.companyId?.logo ? (
                      <img
                        src={userRole.companyId.logo[0]?.url}
                        alt={userRole.companyId.companyName}
                        className="h-12 w-12 rounded-lg object-contain"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold">
                        {userRole.companyId?.companyName?.charAt(0)}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900">
                          {userRole.companyId?.companyName}
                        </h4>
                        {userRole.isPrimary && (
                          <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                            Primary
                          </span>
                        )}
                        {!userRole.isActive && (
                          <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">
                        Role:{" "}
                        {userRole.roleId?.displayName ||
                          userRole.roleId?.name ||
                          "No Role"}
                      </p>
                      <p className="text-sm text-gray-500">
                        Access: {userRole.accessLevel || "company"}
                        {userRole.department &&
                          ` • Dept: ${
                            userRole.department?.title ||
                            userRole.department?.name
                          }`}
                        {userRole.employeeId && ` • ID: ${userRole.employeeId}`}
                      </p>
                    </div>
                  </div>

                  <PermissionGuard permission="users.edit">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEditRole(userRole)}
                        className="p-2 hover:bg-gray-100 cursor-pointer rounded"
                        title="Edit role">
                        <PencilIcon className="h-4 w-4 text-gray-500" />
                      </button>
                      <button
                        onClick={() => handleDeleteRole(userRole._id)}
                        className="p-2 hover:bg-red-100 cursor-pointer rounded"
                        title="Remove from company">
                        <TrashIcon className="h-4 w-4 text-red-500" />
                      </button>
                    </div>
                  </PermissionGuard>
                </div>

                {/* Permissions Summary */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Role Permissions:</span>
                      <span className="ml-2 font-medium">
                        {userRole.roleId?.permissions?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Custom:</span>
                      <span className="ml-2 font-medium">
                        {userRole.customPermissions?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Denied:</span>
                      <span className="ml-2 font-medium text-red-600">
                        {userRole.deniedPermissions?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Status:</span>
                      <span
                        className={`ml-2 font-medium ${
                          userRole.isActive ? "text-green-600" : "text-red-600"
                        }`}>
                        {userRole.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && editingRole && (
        <UserCompanyRoleModal
          user={user}
          existingRole={editingRole}
          onClose={() => {
            setShowEditModal(false);
            setEditingRole(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setEditingRole(null);
            // Data will refresh automatically via React Query
          }}
        />
      )}
    </div>
  );
}
