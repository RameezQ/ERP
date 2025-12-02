// components/permissions/PermissionsMatrix.js
"use client";

import { useState, useEffect } from "react";
import { useGetAll, useRoles } from "@/hooks/usePermissions";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Button from "@/components/ui/Button";

const PermissionsMatrix = ({ roleId, onPermissionsChange }) => {
  const { groupedPermissions, isLoading: permissionsLoading } = useGetAll();
  const { useGetById, useUpdate } = useRoles();
  const { data: role, isLoading: roleLoading } = useGetById(roleId);

  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [saving, setSaving] = useState(false);

  // Initialize selected permissions when role loads
  useEffect(() => {
    if (role?.permissions) {
      setSelectedPermissions(role.permissions.map((p) => p._id));
    }
  }, [role]);

  const updateMutation = useUpdate();

  const togglePermission = (permissionId) => {
    setSelectedPermissions((prev) => {
      const newPermissions = prev.includes(permissionId)
        ? prev.filter((id) => id !== permissionId)
        : [...prev, permissionId];

      onPermissionsChange?.(newPermissions);
      return newPermissions;
    });
  };

  const toggleModulePermissions = (modulePermissions, allSelected) => {
    const modulePermissionIds = modulePermissions.map((p) => p._id);

    setSelectedPermissions((prev) => {
      let newPermissions;
      if (allSelected) {
        // Remove all module permissions
        newPermissions = prev.filter((id) => !modulePermissionIds.includes(id));
      } else {
        // Add all module permissions
        newPermissions = [...new Set([...prev, ...modulePermissionIds])];
      }

      onPermissionsChange?.(newPermissions);
      return newPermissions;
    });
  };

  const savePermissions = async () => {
    if (!roleId) return;

    try {
      setSaving(true);
      await updateMutation.mutateAsync({
        id: roleId,
        data: { permissions: selectedPermissions },
      });
    } catch (error) {
      console.error("Error updating permissions:", error);
    } finally {
      setSaving(false);
    }
  };

  if (permissionsLoading || roleLoading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          Permissions Matrix
        </h3>
        <Button
          onClick={savePermissions}
          loading={saving}
          disabled={!roleId}
          size="sm"
        >
          Save Permissions
        </Button>
      </div>

      <div className="space-y-4">
        {Object.entries(groupedPermissions).map(([module, permissions]) => {
          const modulePermissionIds = permissions.map((p) => p._id);
          const selectedCount = modulePermissionIds.filter((id) =>
            selectedPermissions.includes(id)
          ).length;
          const allSelected = selectedCount === permissions.length;
          const someSelected =
            selectedCount > 0 && selectedCount < permissions.length;

          return (
            <div key={module} className="border border-gray-200 rounded-lg">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() =>
                        toggleModulePermissions(permissions, allSelected)
                      }
                      className="flex items-center space-x-2 hover:bg-gray-100 rounded p-1"
                    >
                      <div className="relative">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={() => {}}
                          className="h-4 w-4 text-gray-600 border-gray-300 rounded focus:ring-0"
                        />
                        {someSelected && !allSelected && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-2 h-2 bg-gray-600 rounded-sm"></div>
                          </div>
                        )}
                      </div>
                      <h4 className="font-medium text-gray-900 capitalize">
                        {module}
                      </h4>
                    </button>
                  </div>
                  <span className="text-sm text-gray-500">
                    {selectedCount} / {permissions.length} selected
                  </span>
                </div>
              </div>

              <div className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {permissions.map((permission) => {
                    const isSelected = selectedPermissions.includes(
                      permission._id
                    );

                    return (
                      <div
                        key={permission._id}
                        className={`
                          flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition-all
                          ${
                            isSelected
                              ? "border-gray-400 bg-gray-50"
                              : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                          }
                        `}
                        onClick={() => togglePermission(permission._id)}
                      >
                        <div className="flex-shrink-0">
                          {isSelected ? (
                            <CheckIcon className="h-4 w-4 text-gray-700" />
                          ) : (
                            <div className="h-4 w-4 border border-gray-300 rounded"></div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {permission.displayName}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {permission.action}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PermissionsMatrix;
