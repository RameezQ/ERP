"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  Select,
  SelectItem,
  Divider,
  Card,
  CardBody,
  Tooltip,
  Checkbox,
} from "@heroui/react";
import { Plus, Trash2, Users, User, AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";
import { requestCategory } from "@/utils/Enums";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";

const REQUEST_TYPE_OPTIONS = [
  {
    key: requestCategory.LEAVE,
    label: "Leave Request",
    description: "Employee leave applications",
  },
  {
    key: requestCategory.ADVANCE,
    label: "Advance Request",
    description: "Salary advance requests",
  },
  {
    key: requestCategory.RESIGNATION,
    label: "Resignation Request",
    description: "Employee resignation submissions",
  },
  {
    key: requestCategory.LOAN,
    label: "Loan Request",
    description: "Employee loan requests",
  },
];

const APPROVER_TYPE_OPTIONS = [
  {
    key: "user",
    label: "Specific User",
    icon: User,
    description: "Select a specific employee as approver",
  },
  {
    key: "team",
    label: "Team",
    icon: Users,
    description: "Select a team for approval",
  },
  {
    key: "departmentHead",
    label: "Department Head",
    icon: Users,
    description: "Automatically route to employee's department head",
  },
];

export default function HierarchyDrawer({
  isOpen,
  onOpenChange,
  onSave,
  teams = [],
  teamsLoading = false,
  saving = false,
  existingHierarchies = [],
  isEditMode = false,
  editingHierarchy = null,
}) {
  const [form, setForm] = useState({
    requestType: "",
    approvers: [],
    singleApprovalMode: false,
  });
  const [errors, setErrors] = useState({});

  // Available teams with proper error handling
  const availableTeams = useMemo(() => {
    if (!Array.isArray(teams)) return [];
    return teams.filter((team) => team?.teamName && (team._id || team.id));
  }, [teams]);

  // Reset form when drawer closes or load data when editing
  useEffect(() => {
    if (!isOpen) {
      reset();
    } else if (isEditMode && editingHierarchy) {
      // Load data for editing
      const approversData =
        editingHierarchy.approvers?.map((approver, index) => ({
          id: crypto.randomUUID?.() || `approver-${Date.now()}-${index}`,
          type: approver.type,
          refId: approver.refId || "",
          label: approver.label || "",
          scope: approver.scope || "all",
          order: approver.order || index + 1,
          needApproval: approver.needApproval !== false, // Default to true if not specified
          employee: approver.employee || null, // Include populated employee data
          team: approver.team || null, // Include populated team data
        })) || [];

      setForm({
        requestType: editingHierarchy.requestType,
        approvers: approversData,
        singleApprovalMode: editingHierarchy.singleApprovalMode || false,
      });
    }
  }, [isOpen, isEditMode, editingHierarchy]);

  const reset = () => {
    setForm({ requestType: "", approvers: [], singleApprovalMode: false });
    setErrors({});
  };

  const addApprover = () => {
    if (form.approvers.length >= 10) {
      toast.error("Maximum 10 approvers allowed");
      return;
    }

    const newApprover = {
      id: crypto.randomUUID?.() || `approver-${Date.now()}`,
      type: "user",
      refId: "",
      order: form.approvers.length + 1,
      needApproval: true, // Default to true for new approvers
    };

    setForm((f) => ({
      ...f,
      approvers: [...f.approvers, newApprover],
    }));

    // Clear any related errors
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[`approver-${newApprover.id}`];
      return newErrors;
    });
  };

  const removeApprover = (id) => {
    setForm((f) => ({
      ...f,
      approvers: f.approvers
        .filter((a) => a.id !== id)
        .map((a, index) => ({
          ...a,
          order: index + 1, // Reorder after removal
        })),
    }));

    // Clear errors for removed approver
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[`approver-${id}`];
      return newErrors;
    });
  };

  const updateApprover = (id, patch) => {
    setForm((f) => ({
      ...f,
      approvers: f.approvers.map((a) =>
        a.id === id
          ? {
              ...a,
              ...patch,
              refId:
                patch.type && patch.type !== a.type
                  ? ""
                  : patch.refId ?? a.refId,
            }
          : a
      ),
    }));

    // Clear specific field errors when updated
    if (patch.refId || patch.type) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[`approver-${id}`];
        return newErrors;
      });
    }
  };

  // Validation logic
  const validateForm = () => {
    const newErrors = {};

    // Check request type
    if (!form.requestType) {
      newErrors.requestType = "Request type is required";
    } else {
      // Check if hierarchy already exists for this request type (only when creating)
      if (!isEditMode) {
        const existing = existingHierarchies.find(
          (h) => h.requestType === form.requestType
        );
        if (existing) {
          newErrors.requestType =
            "Hierarchy already exists for this request type";
        }
      }
    }

    // Check approvers
    if (form.approvers.length === 0) {
      newErrors.approvers = "At least one approver is required";
    } else {
      form.approvers.forEach((approver, index) => {
        const approverKey = `approver-${approver.id}`;

        if (approver.type !== "departmentHead" && !approver.refId) {
          newErrors[approverKey] =
            "Selection is required for this approver type";
        }

        // Check for team without valid selection
        if (approver.type === "team" && approver.refId) {
          const teamExists = availableTeams.some(
            (t) => String(t._id || t.id) === String(approver.refId)
          );
          if (!teamExists) {
            newErrors[approverKey] = "Selected team is not valid";
          }
        }
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error("Please fix the validation errors");
      return;
    }

    try {
      const payload = {
        requestType: form.requestType,
        singleApprovalMode: form.singleApprovalMode,
        approvers: form.approvers
          .filter((a) => a.type === "departmentHead" || (a.refId && a.type))
          .map((a, index) => {
            const baseApprover = {
              order: index + 1,
              type: a.type,
            };

            // In single approval mode, set needApproval to false for all approvers
            const needApproval = form.singleApprovalMode
              ? false
              : a.needApproval !== false;

            if (a.type === "departmentHead") {
              return {
                ...baseApprover,
                needApproval,
              };
            }

            if (a.type === "team") {
              return {
                ...baseApprover,
                refId: a.refId,
                scope: a.scope === "hod" ? "hod" : "all",
                needApproval,
              };
            }

            return {
              ...baseApprover,
              refId: a.refId,
              label: a.label, // Preserve user display name
              needApproval,
            };
          }),
      };

      await onSave?.(payload);
      // Success message will be handled by parent component
      reset();
      onOpenChange?.(false);
    } catch (error) {
      console.error("Save error:", error);
      toast.error(error.message || "Failed to save hierarchy");
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="right"
      size="4xl"
      backdrop="blur"
    >
      <DrawerContent>
        {(close) => (
          <>
            <DrawerHeader className="flex flex-col gap-1 border-b border-divider">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-lg font-semibold text-foreground">
                  {isEditMode
                    ? "Edit Request Hierarchy"
                    : "Create Request Hierarchy"}
                </span>
              </div>
              <span className="text-sm text-default-500">
                {isEditMode
                  ? "Modify the approval workflow for request processing"
                  : "Define the approval workflow for request processing"}
              </span>
            </DrawerHeader>
            <DrawerBody className="space-y-6 py-6">
              {/* Request Type Selection */}
              <Select
                label="Request Type"
                placeholder="Choose the type of request"
                description={
                  isEditMode
                    ? "Request type cannot be changed when editing"
                    : "Select which type of request this hierarchy will handle"
                }
                selectedKeys={
                  form.requestType ? new Set([form.requestType]) : new Set()
                }
                onSelectionChange={(keys) => {
                  if (!isEditMode) {
                    const newType = Array.from(keys)[0] || "";
                    setForm((f) => ({ ...f, requestType: newType }));
                    // Clear request type error
                    if (newType && errors.requestType) {
                      setErrors((prev) => ({
                        ...prev,
                        requestType: undefined,
                      }));
                    }
                  }
                }}
                isInvalid={!!errors.requestType}
                errorMessage={errors.requestType}
                variant="bordered"
                isDisabled={isEditMode}
                classNames={{
                  trigger: "min-h-12",
                }}
              >
                {REQUEST_TYPE_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.key}
                    value={option.key}
                    description={option.description}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </Select>

              {/* Approvers Section */}
              <div className="border border-gray-200 rounded-lg p-4 shadow-lg">
                <div className="space-y-4">
                  <div className="flex items-center justify-end">
                    <Tooltip content="Add a new approver to the workflow">
                      <Button
                        size="sm"
                        variant="flat"
                        color="primary"
                        startContent={<Plus className="h-4 w-4" />}
                        onPress={addApprover}
                        isDisabled={form.approvers.length >= 10}
                      >
                        Add Approver
                      </Button>
                    </Tooltip>
                  </div>

                  {errors.approvers && (
                    <div className="flex items-center gap-2 p-3 bg-danger-50 text-danger-600 rounded-md text-sm">
                      <AlertCircle className="h-4 w-4" />
                      {errors.approvers}
                    </div>
                  )}

                  <div className="space-y-3">
                    {form.approvers.length === 0 && (
                      <div className="text-center py-8 text-default-500">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No approvers added yet</p>
                        <p className="text-xs">
                          Click Add Approver to start building your workflow
                        </p>
                      </div>
                    )}

                    {form.approvers.map((approver, index) => (
                      <div
                        key={approver.id}
                        className={`border rounded-lg shadow-md ${
                          errors[`approver-${approver.id}`]
                            ? "border-danger"
                            : "border-default-200"
                        }`}
                      >
                        <div className="p-4 rounded-lg">
                          <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold text-sm">
                              {index + 1}
                            </div>

                            <div className="flex-1 space-y-3">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                <Select
                                  label="Approver Type"
                                  placeholder="Select type"
                                  selectedKeys={new Set([approver.type])}
                                  onSelectionChange={(keys) =>
                                    updateApprover(approver.id, {
                                      type: Array.from(keys)[0] || "user",
                                    })
                                  }
                                  variant="bordered"
                                  classNames={{ trigger: "min-h-12" }}
                                >
                                  {APPROVER_TYPE_OPTIONS.map((option) => (
                                    <SelectItem
                                      key={option.key}
                                      value={option.key}
                                      startContent={
                                        <option.icon className="h-4 w-4" />
                                      }
                                      description={option.description}
                                    >
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </Select>

                                <div className="lg:col-span-1">
                                  {approver.type === "team" ? (
                                    <div className="space-y-2">
                                      <Select
                                        label="Select Team"
                                        placeholder="Choose team"
                                        isLoading={teamsLoading}
                                        selectedKeys={
                                          approver.refId
                                            ? new Set([String(approver.refId)])
                                            : new Set()
                                        }
                                        onSelectionChange={(keys) =>
                                          updateApprover(approver.id, {
                                            refId: Array.from(keys)[0] || "",
                                          })
                                        }
                                        variant="bordered"
                                        classNames={{ trigger: "min-h-12" }}
                                        isDisabled={availableTeams.length === 0}
                                      >
                                        {availableTeams.map((team) => (
                                          <SelectItem
                                            key={String(team._id || team.id)}
                                            value={String(team._id || team.id)}
                                          >
                                            {team.teamName}
                                          </SelectItem>
                                        ))}
                                      </Select>
                                      {approver.refId && (
                                        <Select
                                          label="Approval Scope"
                                          placeholder="Who can approve?"
                                          selectedKeys={
                                            new Set([approver.scope || "all"])
                                          }
                                          onSelectionChange={(keys) =>
                                            updateApprover(approver.id, {
                                              scope:
                                                Array.from(keys)[0] || "all",
                                            })
                                          }
                                          variant="bordered"
                                          size="sm"
                                        >
                                          <SelectItem
                                            key="all"
                                            value="all"
                                            description="Any team member can approve"
                                          >
                                            All Team Members
                                          </SelectItem>
                                          <SelectItem
                                            key="hod"
                                            value="hod"
                                            description="Only the head of department"
                                          >
                                            Team Lead/HOD Only
                                          </SelectItem>
                                        </Select>
                                      )}
                                    </div>
                                  ) : approver.type === "user" ? (
                                    <SearchableEmployeeSelect
                                      placeholder="Search and select employee"
                                      value={approver.refId}
                                      selectedEmployee={
                                        approver.employee || null
                                      }
                                      displayLabel={approver.label}
                                      onSelectionChange={(val, emp) =>
                                        updateApprover(approver.id, {
                                          refId: String(
                                            emp?._id || emp?.id || val || ""
                                          ),
                                          label:
                                            `${emp?.firstName ?? ""} ${
                                              emp?.lastName ?? ""
                                            }`.trim() ||
                                            emp?.email ||
                                            String(val || ""),
                                          employee: emp, // Store the employee object
                                        })
                                      }
                                      isInvalid={
                                        !!errors[`approver-${approver.id}`]
                                      }
                                      errorMessage={
                                        errors[`approver-${approver.id}`]
                                      }
                                    />
                                  ) : (
                                    <div className="flex items-center gap-2 p-3 bg-default-100 rounded-lg border">
                                      <Info className="h-4 w-4 text-default-500" />
                                      <span className="text-sm text-default-600">
                                        No configuration needed - automatically
                                        resolves to department head
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Need Approval Checkbox - Only show when not in single approval mode */}
                              {!form.singleApprovalMode && (
                                <div className="pt-2 border-t border-default-200">
                                  <Checkbox
                                    isSelected={approver.needApproval !== false}
                                    onValueChange={(checked) =>
                                      updateApprover(approver.id, {
                                        needApproval: checked,
                                      })
                                    }
                                    color="primary"
                                    size="sm"
                                  >
                                    <div className="text-sm">
                                      <div className="font-medium text-default-700">
                                        Requires Approval
                                      </div>
                                      <div className="text-xs text-default-500">
                                        {approver.needApproval !== false
                                          ? "Everyone in this level must approve (unanimous)"
                                          : "Single approval from this level is sufficient"}
                                      </div>
                                    </div>
                                  </Checkbox>
                                </div>
                              )}

                              {/* Single Approval Mode Indicator */}
                              {form.singleApprovalMode && (
                                <div className="pt-2 border-t border-default-200">
                                  <div className="flex items-center gap-2 p-2 bg-primary-50 rounded-lg">
                                    <Info className="h-4 w-4 text-primary-600" />
                                    <div className="text-sm text-primary-700">
                                      <div className="font-medium">
                                        Single Approval Mode
                                      </div>
                                      <div className="text-xs text-primary-600">
                                        Any approval from this level will be
                                        sufficient
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {errors[`approver-${approver.id}`] && (
                                <div className="flex items-center gap-2 text-danger text-sm">
                                  <AlertCircle className="h-4 w-4" />
                                  {errors[`approver-${approver.id}`]}
                                </div>
                              )}
                            </div>

                            <Tooltip content="Remove approver">
                              <Button
                                isIconOnly
                                size="sm"
                                variant="flat"
                                color="danger"
                                className="flex-shrink-0"
                                onPress={() => removeApprover(approver.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </Tooltip>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </DrawerBody>

            <DrawerFooter className="border-t border-divider">
              <div className="flex gap-3 justify-end w-full">
                <Button
                  variant="bordered"
                  onPress={() => onOpenChange?.(false)}
                  isDisabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  color="primary"
                  isLoading={saving}
                  onPress={handleSave}
                  isDisabled={!form.requestType || form.approvers.length === 0}
                >
                  {isEditMode ? "Update Hierarchy" : "Create Hierarchy"}
                </Button>
              </div>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
