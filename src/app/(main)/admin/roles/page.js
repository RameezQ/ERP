// app/(main)/admin/roles/page.js
"use client";

import { useState, useEffect } from "react";
import { useRoles, useGetAll as usePermissions } from "@/hooks/usePermissions";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { PrimaryButton, SecButton } from "@/components/ui";

export default function RolesManagementPage() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const rolesQuery = useRoles(true); // includePermissions = true
  const roles = rolesQuery.data || [];
  const rolesLoading = rolesQuery.isLoading;

  const createMutation = rolesQuery.useCreate();
  const updateMutation = rolesQuery.useUpdate();
  const deleteMutation = rolesQuery.useDelete();

  // Separate the system roles from custom roles
  const systemRoles = roles.filter((role) =>
    ["super_admin", "admin", "hr_manager", "employee"].includes(role.name)
  );
  const customRoles = roles.filter(
    (role) =>
      !["super_admin", "admin", "hr_manager", "employee"].includes(role.name)
  );

  // Filter roles based on search term
  const filteredSystemRoles = systemRoles.filter(
    (role) =>
      role.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      role.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCustomRoles = customRoles.filter(
    (role) =>
      role.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      role.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateRole = () => {
    setSelectedRole(null);
    setShowCreateModal(true);
  };

  const handleEditRole = (role) => {
    setSelectedRole(role);
    setShowEditModal(true);
  };

  const handleDeleteRole = (role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedRole) return;

    try {
      await deleteMutation.mutateAsync(selectedRole._id);
      setShowDeleteModal(false);
      setSelectedRole(null);
    } catch (error) {
      console.error("Error deleting role:", error);
    }
  };

  if (rolesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <PermissionGuard
      permission="settings.edit"
      fallback={
        <div className="p-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600 mt-2">
            You don&apos;t have permission to manage roles.
          </p>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <ShieldCheckIcon className="h-8 w-8 mr-3 text-blue-600" />
              Roles Management
            </h1>
            <p className="text-gray-600 mt-1">
              Create, edit, and manage user roles and their permissions
            </p>
          </div>
          {/* Search */}
          <div className="flex gap-4">
            <Input
              size="sm"
              type="text"
              placeholder="Search roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
            <PrimaryButton onClick={handleCreateRole} size="sm">
              <PlusIcon className="h-4 w-4 " />
              Create Role
            </PrimaryButton>
          </div>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* System Roles Section */}
          {filteredSystemRoles.length > 0 && (
            <div className="lg:col-span-full">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                System Roles
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
                {filteredSystemRoles.map((role) => (
                  <RoleCard
                    key={role._id}
                    role={role}
                    isSystem={true}
                    onEdit={handleEditRole}
                    onDelete={handleDeleteRole}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Custom Roles Section */}
          {filteredCustomRoles.length > 0 && (
            <div className="lg:col-span-full">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Custom Roles
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCustomRoles.map((role) => (
                  <RoleCard
                    key={role._id}
                    role={role}
                    isSystem={false}
                    onEdit={handleEditRole}
                    onDelete={handleDeleteRole}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {filteredSystemRoles.length === 0 &&
            filteredCustomRoles.length === 0 && (
              <div className="lg:col-span-full text-center py-12">
                <UserGroupIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm ? "No roles found" : "No roles created yet"}
                </h3>
                <p className="text-gray-600 mb-4">
                  {searchTerm
                    ? `No roles match "${searchTerm}". Try a different search term.`
                    : "Get started by creating your first custom role."}
                </p>
                {!searchTerm && (
                  <Button onClick={handleCreateRole}>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create Role
                  </Button>
                )}
              </div>
            )}
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && selectedRole && (
          <Modal
            isOpen={showDeleteModal}
            onClose={() => setShowDeleteModal(false)}
            maxWidth="md"
          >
            <div className="p-6">
              <div className="flex items-center mb-4">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600 mr-3" />
                <h3 className="text-lg font-medium text-gray-900">
                  Delete Role
                </h3>
              </div>

              <p className="text-gray-600 mb-6">
                Are you sure you want to delete the role &quot;
                {selectedRole.displayName}&quot;? This action cannot be undone
                and may affect users assigned to this role.
              </p>

              <div className="flex justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={confirmDelete}
                  isLoading={deleteMutation.isLoading}
                >
                  Delete Role
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Create Role Modal */}
        {showCreateModal && (
          <CreateRoleModal
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => {
              setShowCreateModal(false);
              rolesQuery.refetch();
            }}
            createMutation={createMutation}
          />
        )}

        {/* Edit Role Modal */}
        {showEditModal && selectedRole && (
          <EditRoleModal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            role={selectedRole}
            onSuccess={() => {
              setShowEditModal(false);
              setSelectedRole(null);
              rolesQuery.refetch();
            }}
            updateMutation={updateMutation}
          />
        )}
      </div>
    </PermissionGuard>
  );
}

// Role Card Component
function RoleCard({ role, isSystem, onEdit, onDelete }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center">
          <div
            className={`p-2 rounded-lg ${
              isSystem ? "bg-blue-100" : "bg-green-100"
            }`}
          >
            <ShieldCheckIcon
              className={`h-5 w-5 ${
                isSystem ? "text-blue-600" : "text-green-600"
              }`}
            />
          </div>
          <div className="ml-3">
            <h3 className="font-medium text-gray-900">{role.displayName}</h3>
            <p className="text-sm text-gray-500">{role.name}</p>
          </div>
        </div>

        {isSystem && (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            System
          </span>
        )}
      </div>

      {role.description && (
        <p className="text-sm text-gray-600 mb-3">{role.description}</p>
      )}

      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
        <span>{role.permissions?.length || 0} permissions</span>
        <span
          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            role.isActive
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {role.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {/* Permissions Preview */}
      {role.permissions && role.permissions.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-medium text-gray-700 mb-2">Permissions:</p>
          <div className="flex flex-wrap gap-1">
            {role.permissions.slice(0, 3).map((permission, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-700"
              >
                {typeof permission === "string"
                  ? permission
                  : permission.name ||
                    `${permission.module}.${permission.action}`}
              </span>
            ))}
            {role.permissions.length > 3 && (
              <span className="text-xs text-gray-500">
                +{role.permissions.length - 3} more
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2">
        <SecButton size="sm" onClick={() => onEdit(role)}>
          <PencilIcon className="h-4 w-4 mr-1" />
          Edit
        </SecButton>

        {!isSystem && (
          <SecButton
            size="sm"
            onClick={() => onDelete(role)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300"
          >
            <TrashIcon className="h-4 w-4 mr-1" />
            Delete
          </SecButton>
        )}
      </div>
    </div>
  );
}

// Create Role Modal Component
function CreateRoleModal({ isOpen, onClose, onSuccess, createMutation }) {
  const [formData, setFormData] = useState({
    name: "",
    displayName: "",
    description: "",
    permissions: [],
    isActive: true,
  });
  const [selectedPermissions, setSelectedPermissions] = useState(new Set());

  // Get all available permissions
  const { data: allPermissions = [], isLoading: permissionsLoading } =
    usePermissions();

  // Group permissions by module
  const groupedPermissions = allPermissions.reduce((acc, permission) => {
    const permissionModule = permission.module;
    if (!acc[permissionModule]) acc[permissionModule] = [];
    acc[permissionModule].push(permission);
    return acc;
  }, {});

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await createMutation.mutateAsync({
        ...formData,
        permissions: Array.from(selectedPermissions),
      });

      // Reset form
      setFormData({
        name: "",
        displayName: "",
        description: "",
        permissions: [],
        isActive: true,
      });
      setSelectedPermissions(new Set());

      onSuccess();
    } catch (error) {
      console.error("Error creating role:", error);
    }
  };

  const togglePermission = (permissionId) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissions(newSelected);
  };

  const toggleModulePermissions = (module) => {
    const modulePermissions = groupedPermissions[module] || [];
    const modulePermissionIds = modulePermissions.map((p) => p._id);
    const allSelected = modulePermissionIds.every((id) =>
      selectedPermissions.has(id)
    );

    const newSelected = new Set(selectedPermissions);
    if (allSelected) {
      // Deselect all module permissions
      modulePermissionIds.forEach((id) => newSelected.delete(id));
    } else {
      // Select all module permissions
      modulePermissionIds.forEach((id) => newSelected.add(id));
    }
    setSelectedPermissions(newSelected);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="4xl">
      <div className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-6">
          Create New Role
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role Name *
              </label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., manager, supervisor"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Display Name *
              </label>
              <Input
                type="text"
                required
                value={formData.displayName}
                onChange={(e) =>
                  setFormData({ ...formData, displayName: e.target.value })
                }
                placeholder="e.g., Manager, Supervisor"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Describe the role's responsibilities..."
            />
          </div>

          {/* Permissions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Permissions ({selectedPermissions.size} selected)
            </label>

            {permissionsLoading ? (
              <div className="text-center py-4">Loading permissions...</div>
            ) : (
              <div className="border border-gray-200 rounded-lg max-h-96 overflow-y-auto">
                {Object.entries(groupedPermissions).map(
                  ([module, permissions]) => (
                    <div
                      key={module}
                      className="border-b border-gray-100 last:border-b-0"
                    >
                      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                        <h4 className="font-medium text-gray-900 capitalize">
                          {module}
                        </h4>
                        <button
                          type="button"
                          onClick={() => toggleModulePermissions(module)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          {permissions.every((p) =>
                            selectedPermissions.has(p._id)
                          )
                            ? "Deselect All"
                            : "Select All"}
                        </button>
                      </div>

                      <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                        {permissions.map((permission) => (
                          <label
                            key={permission._id}
                            className="flex items-center"
                          >
                            <input
                              type="checkbox"
                              checked={selectedPermissions.has(permission._id)}
                              onChange={() => togglePermission(permission._id)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">
                              {permission.action}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="isActive" className="ml-2 text-sm text-gray-700">
              Active role (users can be assigned to this role)
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createMutation.isLoading}
              disabled={
                !formData.name ||
                !formData.displayName ||
                selectedPermissions.size === 0
              }
            >
              Create Role
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

// Edit Role Modal Component
function EditRoleModal({ isOpen, onClose, role, onSuccess, updateMutation }) {
  const [formData, setFormData] = useState({
    name: role?.name || "",
    displayName: role?.displayName || "",
    description: role?.description || "",
    isActive: role?.isActive ?? true,
  });
  const [selectedPermissions, setSelectedPermissions] = useState(
    new Set(role?.permissions?.map((p) => p._id || p) || [])
  );

  // Get all available permissions
  const { data: allPermissions = [], isLoading: permissionsLoading } =
    usePermissions();

  // Group permissions by module
  const groupedPermissions = allPermissions.reduce((acc, permission) => {
    const permissionModule = permission.module;
    if (!acc[permissionModule]) acc[permissionModule] = [];
    acc[permissionModule].push(permission);
    return acc;
  }, {});

  // Update form data when role changes
  useEffect(() => {
    if (role) {
      setFormData({
        name: role.name || "",
        displayName: role.displayName || "",
        description: role.description || "",
        isActive: role.isActive ?? true,
      });
      setSelectedPermissions(
        new Set(role.permissions?.map((p) => p._id || p) || [])
      );
    }
  }, [role]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await updateMutation.mutateAsync({
        id: role._id,
        data: {
          ...formData,
          permissions: Array.from(selectedPermissions),
        },
      });

      onSuccess();
    } catch (error) {
      console.error("Error updating role:", error);
    }
  };

  const togglePermission = (permissionId) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissions(newSelected);
  };

  const toggleModulePermissions = (module) => {
    const modulePermissions = groupedPermissions[module] || [];
    const modulePermissionIds = modulePermissions.map((p) => p._id);
    const allSelected = modulePermissionIds.every((id) =>
      selectedPermissions.has(id)
    );

    const newSelected = new Set(selectedPermissions);
    if (allSelected) {
      // Deselect all module permissions
      modulePermissionIds.forEach((id) => newSelected.delete(id));
    } else {
      // Select all module permissions
      modulePermissionIds.forEach((id) => newSelected.add(id));
    }
    setSelectedPermissions(newSelected);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="4xl">
      <div className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-6">
          Edit Role: {role?.displayName}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role Name *
              </label>
              <Input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., manager, supervisor"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Display Name *
              </label>
              <Input
                type="text"
                required
                value={formData.displayName}
                onChange={(e) =>
                  setFormData({ ...formData, displayName: e.target.value })
                }
                placeholder="e.g., Manager, Supervisor"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Describe the role's responsibilities..."
            />
          </div>

          {/* Permissions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Permissions ({selectedPermissions.size} selected)
            </label>

            {permissionsLoading ? (
              <div className="text-center py-4">Loading permissions...</div>
            ) : (
              <div className="border border-gray-200 rounded-lg max-h-96 overflow-y-auto">
                {Object.entries(groupedPermissions).map(
                  ([module, permissions]) => (
                    <div
                      key={module}
                      className="border-b border-gray-100 last:border-b-0"
                    >
                      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                        <h4 className="font-medium text-gray-900 capitalize">
                          {module}
                        </h4>
                        <button
                          type="button"
                          onClick={() => toggleModulePermissions(module)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          {permissions.every((p) =>
                            selectedPermissions.has(p._id)
                          )
                            ? "Deselect All"
                            : "Select All"}
                        </button>
                      </div>

                      <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
                        {permissions.map((permission) => (
                          <label
                            key={permission._id}
                            className="flex items-center"
                          >
                            <input
                              type="checkbox"
                              checked={selectedPermissions.has(permission._id)}
                              onChange={() => togglePermission(permission._id)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">
                              {permission.action}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActiveEdit"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label
              htmlFor="isActiveEdit"
              className="ml-2 text-sm text-gray-700"
            >
              Active role (users can be assigned to this role)
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={updateMutation.isLoading}
              disabled={!formData.name || !formData.displayName}
            >
              Update Role
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
