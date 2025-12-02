// app/(main)/admin/bulk-permissions/page.js
"use client";

import { useState } from "react";
import { useUsers, useCompanies, useDepartments } from "@/hooks/useCrud";
import { useRoles, useUserCompanyRoles } from "@/hooks/usePermissions";
import PermissionGuard from "@/components/permissions/PermissionGuard";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  UserGroupIcon,
  BuildingOfficeIcon,
  CheckIcon,
  XMarkIcon,
  ArrowRightIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { PrimaryButton, SecButton } from "@/components/ui";

export default function BulkPermissionsPage() {
  const [step, setStep] = useState(1);
  const [selectedUsers, setSelectedUsers] = useState(new Set());
  const [bulkAction, setBulkAction] = useState("assign"); // 'assign', 'remove', 'modify'
  const [bulkSettings, setBulkSettings] = useState({
    companyId: "",
    roleId: "",
    department: "",
    accessLevel: "company",
    isActive: true,
  });
  const [processing, setProcessing] = useState(false);

  // Fetch data
  const { useGetAll: getAllUsers } = useUsers();
  const { data: usersResponse = [], isLoading: usersLoading } = getAllUsers();
  const users = usersResponse.users || usersResponse || [];

  const { useGetAll: getAllCompanies } = useCompanies();
  const { data: companiesResponse = [] } = getAllCompanies();
  const companies = companiesResponse.companies || companiesResponse || [];

  const rolesQuery = useRoles(true); // includePermissions = true
  const roles = rolesQuery.data || [];
  const rolesLoading = rolesQuery.isLoading;

  const { useGetAll: getAllDepartments } = useDepartments();
  const { data: departmentsResponse = [] } = getAllDepartments();
  const departments = departmentsResponse.departments || departmentsResponse;

  const { useCreate: createUserCompanyRole } = useUserCompanyRoles();

  const toggleUser = (userId) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const selectAllUsers = () => {
    if (selectedUsers.size === users.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(users.map((u) => u._id)));
    }
  };

  const handleBulkAssign = async () => {
    if (
      selectedUsers.size === 0 ||
      !bulkSettings.companyId ||
      !bulkSettings.roleId
    ) {
      return;
    }

    setProcessing(true);

    try {
      const promises = Array.from(selectedUsers).map((userId) =>
        createUserCompanyRole.mutateAsync({
          userId,
          ...bulkSettings,
        })
      );

      await Promise.all(promises);

      // Reset form
      setSelectedUsers(new Set());
      setStep(1);
    } catch (error) {
      console.error("Error in bulk assignment:", error);
    } finally {
      setProcessing(false);
    }
  };

  const filteredDepartments = departments.filter(
    (dept) => dept.company === bulkSettings.companyId
  );

  return (
    <PermissionGuard permission="users.edit">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Bulk Permission Assignment
            </h1>
            <p className="text-gray-600 mt-1">
              Assign multiple users to companies and roles at once
            </p>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-center space-x-8">
            <div
              className={`flex items-center ${
                step >= 1 ? "text-blue-600" : "text-gray-400"
              }`}
            >
              <div
                className={`
                h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium
                ${
                  step >= 1
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-400"
                }
              `}
              >
                1
              </div>
              <span className="ml-3 font-medium">Select Users</span>
            </div>

            <ArrowRightIcon className="h-5 w-5 text-gray-400" />

            <div
              className={`flex items-center ${
                step >= 2 ? "text-blue-600" : "text-gray-400"
              }`}
            >
              <div
                className={`
                h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium
                ${
                  step >= 2
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-400"
                }
              `}
              >
                2
              </div>
              <span className="ml-3 font-medium">Configure Assignment</span>
            </div>

            <ArrowRightIcon className="h-5 w-5 text-gray-400" />

            <div
              className={`flex items-center ${
                step >= 3 ? "text-blue-600" : "text-gray-400"
              }`}
            >
              <div
                className={`
                h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium
                ${
                  step >= 3
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-400"
                }
              `}
              >
                3
              </div>
              <span className="ml-3 font-medium">Review & Apply</span>
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-lg border border-gray-200">
          {/* Step 1: User Selection */}
          {step === 1 && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    Select Users ({selectedUsers.size} selected)
                  </h3>
                  <p className="text-gray-600 mt-1">
                    Choose which users you want to assign to companies
                  </p>
                </div>
                <SecButton onClick={selectAllUsers}>
                  {selectedUsers.size === users.length
                    ? "Deselect All"
                    : "Select All"}
                </SecButton>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
                {users.map((user) => (
                  <div
                    key={user._id}
                    className={`
                      p-4 border rounded-lg cursor-pointer transition-all
                      ${
                        selectedUsers.has(user._id)
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }
                    `}
                    onClick={() => toggleUser(user._id)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        {selectedUsers.has(user._id) ? (
                          <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center">
                            <CheckIcon className="h-5 w-5 text-white" />
                          </div>
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-600">
                              {user.name?.charAt(0)?.toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {user.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <PrimaryButton
                  onClick={() => setStep(2)}
                  disabled={selectedUsers.size === 0}
                >
                  Continue ({selectedUsers.size} users)
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* Step 2: Configuration */}
          {step === 2 && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Configure Assignment Settings
                </h3>
                <p className="text-gray-600 mt-1">
                  Set up the company, role, and access settings for all selected
                  users
                </p>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Company *
                    </label>
                    <select
                      value={bulkSettings.companyId}
                      onChange={(e) =>
                        setBulkSettings({
                          ...bulkSettings,
                          companyId: e.target.value,
                        })
                      }
                      className="w-full border cursor-pointer border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select a company</option>
                      {companies.map((company) => (
                        <option key={company._id} value={company._id}>
                          {company.companyName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Role *
                    </label>
                    <select
                      value={bulkSettings.roleId}
                      onChange={(e) =>
                        setBulkSettings({
                          ...bulkSettings,
                          roleId: e.target.value,
                        })
                      }
                      className="w-full border cursor-pointer  border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select a role</option>
                      {roles.map((role) => (
                        <option key={role._id} value={role._id}>
                          {role.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Access Level
                    </label>
                    <select
                      value={bulkSettings.accessLevel}
                      onChange={(e) =>
                        setBulkSettings({
                          ...bulkSettings,
                          accessLevel: e.target.value,
                        })
                      }
                      className="w-full border cursor-pointer border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="company">Company-wide</option>
                      <option value="department">Department Only</option>
                      <option value="team">Team Only</option>
                      <option value="personal">Personal Only</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Department
                    </label>
                    <select
                      value={bulkSettings.department}
                      onChange={(e) =>
                        setBulkSettings({
                          ...bulkSettings,
                          department: e.target.value,
                        })
                      }
                      className="w-full border cursor-pointer  border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select department</option>
                      {filteredDepartments.map((dept) => (
                        <option key={dept._id} value={dept._id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={bulkSettings.isActive}
                    onChange={(e) =>
                      setBulkSettings({
                        ...bulkSettings,
                        isActive: e.target.checked,
                      })
                    }
                    className="h-4 w-4 cursor-pointer  text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="isActive"
                    className="ml-2 text-sm text-gray-700"
                  >
                    Set as active assignments
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-between">
                <SecButton onClick={() => setStep(1)}>Back</SecButton>
                <PrimaryButton
                  onClick={() => setStep(3)}
                  disabled={!bulkSettings.companyId || !bulkSettings.roleId}
                >
                  Review Assignment
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* Step 3: Review & Apply */}
          {step === 3 && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Review Bulk Assignment
                </h3>
                <p className="text-gray-600 mt-1">
                  Please review the settings before applying to all selected
                  users
                </p>
              </div>

              {/* Assignment Summary */}
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <h4 className="font-medium text-gray-900 mb-4">
                  Assignment Summary
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Company:</span>
                    <span className="ml-2 font-medium">
                      {
                        companies.find((c) => c._id === bulkSettings.companyId)
                          ?.companyName
                      }
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Role:</span>
                    <span className="ml-2 font-medium">
                      {
                        roles.find((r) => r._id === bulkSettings.roleId)
                          ?.displayName
                      }
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Access Level:</span>
                    <span className="ml-2 font-medium">
                      {bulkSettings.accessLevel}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Status:</span>
                    <span
                      className={`ml-2 font-medium ${
                        bulkSettings.isActive
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {bulkSettings.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Selected Users */}
              <div className="mb-6">
                <h4 className="font-medium text-gray-900 mb-4">
                  Selected Users ({selectedUsers.size})
                </h4>
                <div className="max-h-40 overflow-y-auto border rounded-lg">
                  {users
                    .filter((user) => selectedUsers.has(user._id))
                    .map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center p-3 border-b last:border-b-0"
                      >
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium text-blue-600 mr-3">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {user.name}
                          </p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex justify-between">
                <SecButton onClick={() => setStep(2)} disabled={processing}>
                  Back
                </SecButton>
                <PrimaryButton
                  onClick={handleBulkAssign}
                  isLoading={processing}
                  disabled={processing}
                >
                  {processing
                    ? "Processing..."
                    : `Assign ${selectedUsers.size} Users`}
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </PermissionGuard>
  );
}
