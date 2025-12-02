// components/admin/UserCompanyRoleModal.js
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCompanies, useDepartments } from "@/hooks/useCrud";
import { useRoles } from "@/hooks/usePermissions";
import { useUserCompanyRoles } from "@/hooks/useUserCompanyRoles";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import {
  XMarkIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  KeyIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { PrimaryButton, SecButton } from "../ui";

export default function UserCompanyRoleModal({
  user,
  existingRole = null,
  onClose,
  onSuccess,
}) {
  const isEditing = !!existingRole;
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    userId: user._id,
    companyId: existingRole?.companyId?._id || "",
    roleId: existingRole?.roleId?._id || "",
    department: existingRole?.department?._id || "",
    employeeId: existingRole?.employeeId || "",
    accessLevel: existingRole?.accessLevel || "company",
    isPrimary: existingRole?.isPrimary || false,
    isActive:
      existingRole?.isActive !== undefined ? existingRole.isActive : true,
    customPermissions: existingRole?.customPermissions || [],
    deniedPermissions: existingRole?.deniedPermissions || [],
  });
  const [selectedPermissions, setSelectedPermissions] = useState(
    new Set(existingRole?.customPermissions || [])
  );
  const [deniedPermissions, setDeniedPermissions] = useState(
    new Set(existingRole?.deniedPermissions || [])
  );

  // Fetch data
  const { useGetAll: getAllCompanies } = useCompanies();
  const { data: companiesResponse = [], isLoading: companiesLoading } =
    getAllCompanies();
  const companies = Array.isArray(companiesResponse)
    ? companiesResponse
    : companiesResponse?.companies || [];

  const rolesQuery = useRoles(true); // includePermissions = true to populate permissions
  const roles = rolesQuery.data || [];
  const rolesLoading = rolesQuery.isLoading;

  // Debug logging
  console.log("🔍 UserCompanyRoleModal Debug:");
  console.log("companiesResponse:", companiesResponse);
  console.log("companies:", companies);
  console.log("roles:", roles);

  const { useGetAll: getAllDepartments } = useDepartments();
  const { data: departmentsResponse = [], isLoading: departmentsLoading } =
    getAllDepartments();

  // Improved data extraction with better error handling
  const departments = useMemo(() => {
    if (Array.isArray(departmentsResponse)) return departmentsResponse;
    if (departmentsResponse?.departments)
      return departmentsResponse.departments;
    if (departmentsResponse?.data) return departmentsResponse.data;
    return [];
  }, [departmentsResponse]);

  console.log("departments raw response:", departmentsResponse);
  console.log("processed departments:", departments);
  console.log("departments count:", departments.length);

  const { useCreate, useUpdate } = useUserCompanyRoles();
  const createMutation = useCreate();
  const updateMutation = useUpdate();

  // Enhanced department filtering with better debugging and fallback logic
  const filteredDepartments = useMemo(() => {
    if (!formData.companyId) {
      console.log("🔍 No company selected, showing all departments");
      return departments;
    }

    const filtered = departments.filter((dept) => {
      // Handle various department data structures
      const deptCompanyId =
        dept.companyId?._id ||
        dept.companyId ||
        dept.company?._id ||
        dept.company;
      const isMatch = deptCompanyId === formData.companyId;

      if (isMatch) {
        console.log(
          `✅ Dept "${dept.title || dept.name}" matches company ${
            formData.companyId
          }`
        );
      }

      return isMatch;
    });

    console.log(
      `🔍 Filtered ${filtered.length} departments for company ${formData.companyId}`
    );

    // If no departments found for selected company, show warning but still show all
    if (filtered.length === 0) {
      console.warn(`⚠️ No departments found for company ${formData.companyId}`);
      console.log(
        "Available departments:",
        departments.map((d) => ({
          name: d.title || d.name,
          companyId: d.companyId?._id || d.companyId || "NO_COMPANY",
        }))
      );

      // Return all departments as fallback (user can still select, but with warning)
      return departments;
    }

    return filtered;
  }, [departments, formData.companyId]);

  console.log("final filteredDepartments:", filteredDepartments);

  const selectedRole = roles.find((role) => role._id === formData.roleId);

  // Add selectedRole debug logging after it's defined
  if (selectedRole) {
    console.log("selectedRole permissions:", selectedRole.permissions);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation for each step
    if (step === 1) {
      if (!formData.companyId || !formData.roleId) {
        alert("Please select both company and role");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      // Optional validation for step 2
      setStep(3);
      return;
    }

    // Final submission (step 3)
    if (step === 3) {
      try {
        const submitData = {
          ...formData,
          customPermissions: Array.from(selectedPermissions),
          deniedPermissions: Array.from(deniedPermissions),
          department: formData.department || null,
        };

        console.log(
          `🚀 ${isEditing ? "Updating" : "Creating"} user company role:`,
          submitData
        );
        // console.log(existingRole);
        let result;
        if (isEditing) {
          result = await updateMutation.mutateAsync({
            id: existingRole._id,
            data: submitData,
          });
        } else {
          result = await createMutation.mutateAsync(submitData);
        }

        console.log(
          `✅ ${isEditing ? "Update" : "Creation"} successful:`,
          result
        );
        onSuccess();
      } catch (error) {
        console.error(
          `❌ Error ${isEditing ? "updating" : "creating"} user company role:`,
          error
        );
        alert(
          `Failed to ${
            isEditing ? "update" : "assign"
          } user company role. Please try again.`
        );
      }
    }
  };

  const togglePermission = (permission, isDenied = false) => {
    if (isDenied) {
      const newDenied = new Set(deniedPermissions);
      if (newDenied.has(permission)) {
        newDenied.delete(permission);
      } else {
        newDenied.add(permission);
        // Remove from selected if adding to denied
        const newSelected = new Set(selectedPermissions);
        newSelected.delete(permission);
        setSelectedPermissions(newSelected);
      }
      setDeniedPermissions(newDenied);
    } else {
      const newSelected = new Set(selectedPermissions);
      if (newSelected.has(permission)) {
        newSelected.delete(permission);
      } else {
        newSelected.add(permission);
        // Remove from denied if adding to selected
        const newDenied = new Set(deniedPermissions);
        newDenied.delete(permission);
        setDeniedPermissions(newDenied);
      }
      setSelectedPermissions(newSelected);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} maxWidth="2xl">
      <div className="bg-white rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-blue-400 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {isEditing
                ? "Edit User Company Assignment"
                : "Assign User to Company"}
            </h3>
            <p className="text-white mt-1">
              Step {step} of 3:{" "}
              {step === 1
                ? "Company & Role Selection"
                : step === 2
                ? "Access Configuration"
                : "Permission Customization"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-red-500 cursor-pointer hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="px-6 pt-4 w-full">
          <div className="flex items-center space-x-4">
            <div className="flex justify-between items-center w-full">
              {[1, 2, 3].map((stepNum, index) => (
                <React.Fragment key={stepNum}>
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        step >= stepNum
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {step > stepNum ? (
                        <CheckCircleIcon className="h-5 w-5" />
                      ) : (
                        stepNum
                      )}
                    </div>
                  </div>

                  {/* Connecting line except after the last step */}
                  {index < 2 && (
                    <div
                      className={`flex-1 w-[300px] h-1 ${
                        step > stepNum ? "bg-blue-600" : "bg-gray-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6">
            {/* Step 1: Company & Role Selection */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <BuildingOfficeIcon className="h-12 w-12 text-blue-600 mx-auto mb-2" />
                  <h4 className="text-lg font-medium text-gray-900">
                    Select Company and Role
                  </h4>
                  <p className="text-gray-600">
                    Choose which company to assign {user.name} to and their role
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company *
                  </label>
                  <select
                    value={formData.companyId}
                    onChange={(e) =>
                      setFormData({ ...formData, companyId: e.target.value })
                    }
                    required
                    className="w-full border border-gray-300 rounded-lg cursor-pointer px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select a company</option>
                    {(Array.isArray(companies) ? companies : []).map(
                      (company) => (
                        <option
                          className="cursor-pointer"
                          key={company._id}
                          value={company._id}
                        >
                          {company.companyName}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Role *
                  </label>
                  <select
                    value={formData.roleId}
                    onChange={(e) =>
                      setFormData({ ...formData, roleId: e.target.value })
                    }
                    required
                    className="w-full border border-gray-300 cursor-pointer rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select a role</option>
                    {(Array.isArray(roles) ? roles : []).map((role) => (
                      <option key={role._id} value={role._id}>
                        {role.displayName} ({role.permissions?.length || 0}{" "}
                        permissions)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedRole && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h5 className="font-medium text-blue-900 mb-2">
                      Role Permissions Preview
                    </h5>
                    <div className="text-sm text-blue-700">
                      This role includes {selectedRole.permissions?.length || 0}{" "}
                      permissions
                      {selectedRole.permissions?.length > 0 && " including: "}
                      {selectedRole.permissions
                        ?.slice(0, 3)
                        .map((p) => {
                          // Handle different permission object structures
                          if (typeof p === "string") {
                            // If it looks like an ObjectId, show generic text
                            if (p.length === 24 && /^[0-9a-fA-F]+$/.test(p)) {
                              return "permission";
                            }
                            return p;
                          }
                          if (p.name) return p.name;
                          if (p.module && p.action)
                            return `${p.module}.${p.action}`;
                          // If it's an ObjectId object, show generic text
                          if (p._id && typeof p === "object") {
                            return "permission";
                          }
                          return "unknown permission";
                        })
                        .join(", ")}
                      {(selectedRole.permissions?.length || 0) > 3 &&
                        ` and ${selectedRole.permissions.length - 3} more...`}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Access Configuration */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <UserGroupIcon className="h-12 w-12 text-blue-600 mx-auto mb-2" />
                  <h4 className="text-lg font-medium text-gray-900">
                    Configure Access Settings
                  </h4>
                  <p className="text-gray-600">
                    Set up department, access level, and other settings
                  </p>
                </div>

                <div className="w-full">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Access Level *
                    </label>
                    <select
                      disabled
                      value={formData.accessLevel}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          accessLevel: e.target.value,
                        })
                      }
                      className="w-full border cursor-pointer border-gray-300 rounded-lg px-3 py-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="company">Company-wide Access</option>
                      <option value="department">Department Only</option>
                      <option value="team">Team Only</option>
                      <option value="personal">Personal Only</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start">
                    <input
                      type="checkbox"
                      id="isPrimary"
                      checked={formData.isPrimary}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          isPrimary: e.target.checked,
                        })
                      }
                      className="h-4 w-4 cursor-pointer text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="isPrimary"
                      className="ml-2 text-sm text-gray-700"
                    >
                      Set as primary company
                      <span className="text-gray-500 text-xs block">
                        User will see this company&apos;s data by default
                      </span>
                    </label>
                  </div>

                  <div className="flex items-start">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) =>
                        setFormData({ ...formData, isActive: e.target.checked })
                      }
                      className="h-4 w-4 cursor-pointer text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="isActive"
                      className="ml-2 text-sm text-gray-700"
                    >
                      Active assignment
                      <span className="text-gray-500 text-xs block">
                        User can access this company immediately
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Permission Customization */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <KeyIcon className="h-12 w-12 text-blue-600 mx-auto mb-2" />
                  <h4 className="text-lg font-medium text-gray-900">
                    Customize Permissions
                  </h4>
                  <p className="text-gray-600">
                    Add extra permissions or restrict existing ones
                  </p>
                </div>

                {selectedRole && (
                  <div className="bg-green-50 p-4 rounded-lg mb-6">
                    <h5 className="font-medium text-green-900 mb-2">
                      Base Role Permissions ({selectedRole.permissions.length})
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {selectedRole.permissions.map((permission) => (
                        <span
                          key={`${permission.module}.${permission.action}`}
                          className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded"
                        >
                          {permission.module}.{permission.action}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-6">
                  {/* Additional Permissions */}
                  {/* <div>
                    <h5 className="font-medium text-gray-900 mb-3">
                      Additional Permissions
                    </h5>
                    <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-200 rounded-lg p-3">
                      <div className="text-sm text-gray-500">
                        Additional permission selection would go here
                      </div>
                    </div>
                  </div> */}

                  {/* Denied Permissions */}
                  {/* <div>
                    <h5 className="font-medium text-gray-900 mb-3">
                      Restricted Permissions
                    </h5>
                    <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-200 rounded-lg p-3">
                      {selectedRole?.permissions.map((permission) => (
                        <label
                          key={`deny-${permission.module}.${permission.action}`}
                          className="flex items-center"
                        >
                          <input
                            type="checkbox"
                            checked={deniedPermissions.has(
                              `${permission.module}.${permission.action}`
                            )}
                            onChange={() =>
                              togglePermission(
                                `${permission.module}.${permission.action}`,
                                true
                              )
                            }
                            className="h-4 w-4 cursor-pointer text-red-600 focus:ring-red-500 border-gray-300 rounded"
                          />
                          <span className="ml-2 text-sm text-gray-700">
                            {permission.module}.{permission.action}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div> */}
                </div>

                {/* Summary */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h5 className="font-medium text-gray-900 mb-2">
                    Assignment Summary
                  </h5>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-bold">
                      User:{" "}
                      <span className="font-medium">
                        {user.firstName || "N/A"}
                      </span>
                    </p>
                    <p className="font-bold">
                      Company:{" "}
                      <span className="font-medium">
                        {
                          companies.find((c) => c._id === formData.companyId)
                            ?.companyName
                        }
                      </span>
                    </p>
                    <p className="font-bold">
                      Role:{" "}
                      <span className="font-medium">
                        {selectedRole?.displayName}
                      </span>
                    </p>
                    <p className="font-bold">
                      Access Level:{" "}
                      <span className="font-medium">
                        {formData.accessLevel}
                      </span>
                    </p>
                    {formData.department && (
                      <p>
                        Department:{" "}
                        <span className="font-medium">
                          {
                            filteredDepartments.find(
                              (d) => d._id === formData.department
                            )?.name
                          }
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center px-6 py-4 border-t border-gray-200">
            <div>
              {step > 1 && (
                <SecButton
                  type="button"
                  variant="outline"
                  onClick={() => setStep(step - 1)}
                >
                  Previous
                </SecButton>
              )}
            </div>

            <div className="flex space-x-3">
              <SecButton type="button" variant="outline" onClick={onClose}>
                Cancel
              </SecButton>
              <PrimaryButton
                type="submit"
                isLoading={createMutation.isLoading || updateMutation.isLoading}
                disabled={
                  (step === 1 && (!formData.companyId || !formData.roleId)) ||
                  createMutation.isLoading ||
                  updateMutation.isLoading
                }
              >
                {step === 3
                  ? isEditing
                    ? "Update Assignment"
                    : "Assign User"
                  : "Next"}
              </PrimaryButton>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}
