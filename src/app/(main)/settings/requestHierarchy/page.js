"use client";

import React, { useMemo, useState } from "react";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Chip,
  Divider,
  Tooltip,
  Skeleton,
  Card,
  CardBody,
  Badge,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
} from "@heroui/react";
import {
  Plus,
  Trash2,
  Users,
  User,
  GitBranch,
  Eye,
  Edit,
  AlertTriangle,
  CheckCircle,
  Clock,
  ArrowRight,
  CreditCardIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ListLayout } from "@/components/layouts";
import { requestHierarchyMetaData } from "@/utils/metaData";
import { useTeams, useRequestHierarchies } from "@/hooks/useCrud";
import { requestCategory } from "@/utils/Enums";
import { PrimaryButton } from "@/components/ui";
import HierarchyDrawer from "./HierarchyDrawer";

// Helper to format request category labels
const REQUEST_TYPE_LABELS = {
  [requestCategory.LEAVE]: {
    label: "Leave Request",
    color: "primary",
    icon: Clock,
  },
  [requestCategory.ADVANCE]: {
    label: "Advance Request",
    color: "warning",
    icon: CheckCircle,
  },
  [requestCategory.RESIGNATION]: {
    label: "Resignation Request",
    color: "danger",
    icon: AlertTriangle,
  },
  [requestCategory.LOAN]: {
    label: "Loan Request",
    color: "success",
    icon: CreditCardIcon,
  },
};

export default function RequestHierarchyPage() {
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedHierarchy, setSelectedHierarchy] = useState(null);
  const [editingHierarchy, setEditingHierarchy] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [querry, setquerry] = useState(0);
  const {
    isOpen: isViewOpen,
    onOpen: onViewOpen,
    onClose: onViewClose,
  } = useDisclosure();
  const {
    isOpen: isDeleteOpen,
    onOpen: onDeleteOpen,
    onClose: onDeleteClose,
  } = useDisclosure();
  const [hierarchyToDelete, setHierarchyToDelete] = useState(null);

  const { useGetAll: useGetTeams } = useTeams({ autoFetch: true });
  const { data: teamsResp, isLoading: teamsLoading } = useGetTeams();

  const teams = useMemo(() => {
    // teamsApi returns raw array in `data` due to transformResponse
    return teamsResp?.data || [];
  }, [teamsResp]);

  // Hierarchies CRUD
  const {
    useGetAll: useGetHierarchies,
    useCreate: useCreateHierarchy,
    useUpdate: useUpdateHierarchy,
    useDelete: useDeleteHierarchy,
  } = useRequestHierarchies();
  const {
    data: hierarchyResp,
    isLoading: hierarchyLoading,
    refetch: refetchHierarchies,
    isFetching: hierarchyFetching,
  } = useGetHierarchies();
  const createHierarchy = useCreateHierarchy();
  const updateHierarchy = useUpdateHierarchy();
  const deleteHierarchy = useDeleteHierarchy();

  const openNew = () => {
    setIsEditMode(false);
    setEditingHierarchy(null);
    setIsOpen(true);
  };

  const openEdit = (hierarchy) => {
    setIsEditMode(true);
    setEditingHierarchy(hierarchy);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setIsEditMode(false);
    setEditingHierarchy(null);
  };

  const handleSave = async (payload) => {
    try {
      setSaving(true);
      if (isEditMode && editingHierarchy) {
        // Update existing hierarchy
        await updateHierarchy.mutateAsync({
          id: editingHierarchy._id,
          data: payload,
        });
        toast.success("Request hierarchy updated successfully!");
      } else {
        // Create new hierarchy
        await createHierarchy.mutateAsync(payload);
        toast.success("Request hierarchy created successfully!");
      }
      closeModal();
    } catch (error) {
      console.error("Failed to save hierarchy:", error);
      toast.error(error.message || "Failed to save hierarchy");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (hierarchy) => {
    setHierarchyToDelete(hierarchy);
    onDeleteOpen();
  };

  const confirmDelete = async () => {
    if (!hierarchyToDelete) return;

    try {
      await deleteHierarchy.mutateAsync(hierarchyToDelete._id);
      toast.success("Hierarchy deleted successfully!");
      onDeleteClose();
      setHierarchyToDelete(null);
    } catch (error) {
      console.error("Failed to delete hierarchy:", error);
      toast.error(error.message || "Failed to delete hierarchy");
    }
  };

  const handleView = (hierarchy) => {
    setSelectedHierarchy(hierarchy);
    onViewOpen();
  };

  // Helper maps for display
  const teamMap = useMemo(() => {
    const map = new Map();
    teams.forEach((t) => map.set(String(t._id || t.id), t));
    return map;
  }, [teams]);

  const renderApproverChip = (appr, idx, isLast = false) => {
    if (!appr) return null;

    const chipContent = (() => {
      if (appr.type === "departmentHead") {
        return {
          icon: <Users className="h-3 w-3" />,
          label: "Department Head",
          color: "primary",
        };
      }

      if (appr.type === "team" && appr.refId) {
        // Use populated team data or fallback to teamMap
        const teamName =
          appr.team?.teamName ||
          appr.label ||
          teamMap.get(String(appr.refId))?.teamName ||
          "Unknown Team";
        return {
          icon: <Users className="h-3 w-3" />,
          label: `${teamName} (${
            appr.scope === "hod" ? "HOD Only" : "All Members"
          })`,
          color: "secondary",
        };
      }

      if (appr.type === "user") {
        // Use populated employee data or the stored label
        const name =
          appr.label ||
          (appr.employee
            ? `${appr.employee.firstName || ""} ${
                appr.employee.lastName || ""
              }`.trim() ||
              appr.employee.email ||
              appr.employee.empNo ||
              "Unknown User"
            : "Unknown User");

        return {
          icon: <User className="h-3 w-3" />,
          label: name,
          color: "success",
        };
      }

      return null;
    })();

    if (!chipContent) return null;

    return (
      <div key={`${appr.id}-${idx}`} className="flex items-center gap-2">
        <Chip
          size="sm"
          color={chipContent.color}
          variant="flat"
          startContent={chipContent.icon}
          className="text-xs"
        >
          {chipContent.label}
        </Chip>
        {!isLast && <ArrowRight className="h-3 w-3 text-default-400" />}
      </div>
    );
  };

  const loadingAny = teamsLoading || hierarchyLoading;

  const hierarchies = useMemo(
    () => hierarchyResp?.hierarchies || hierarchyResp?.data || [],
    [hierarchyResp]
  );
  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };
  return (
    <>
      <ListLayout
        metaData={requestHierarchyMetaData}
        showBack={true}
        showHome={true}
        handleRefresh={handleRefresh}
        actions={
          <PrimaryButton
            size="sm"
            startContent={<Plus className="h-4 w-4" />}
            onPress={openNew}
            className="bg-gradient-to-r from-primary to-primary-600"
          >
            Create Hierarchy
          </PrimaryButton>
        }
      >
        <Card className="border-0 shadow-sm">
          <CardBody className="p-0">
            <Table
              aria-label="Request approval hierarchies"
              removeWrapper
              shadow="none"
              className="border-0"
              classNames={{
                table: "border-0",
                thead: "border-0",
                th: "bg-default-50 text-xs font-semibold text-default-700 uppercase tracking-wider border-0 first:rounded-l-lg last:rounded-r-lg",
                td: "text-sm border-0 py-4",
                tr: "border-b border-divider last:border-b-0 hover:bg-default-50/50 transition-colors",
              }}
            >
              <TableHeader>
                <TableColumn key="requestType" className="w-1/4">
                  Request Type
                </TableColumn>
                <TableColumn key="workflow" className="w-1/2">
                  Approval Workflow
                </TableColumn>
                <TableColumn key="stats" className="w-1/6">
                  Approvers
                </TableColumn>
                <TableColumn key="actions" className="w-1/6 text-center">
                  Actions
                </TableColumn>
              </TableHeader>

              <TableBody
                items={hierarchies}
                isLoading={loadingAny}
                loadingContent={
                  <div className="flex justify-center items-center py-8">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex gap-2">
                        <Skeleton className="h-4 w-20 rounded" />
                        <Skeleton className="h-4 w-20 rounded" />
                        <Skeleton className="h-4 w-20 rounded" />
                      </div>
                      <Skeleton className="h-3 w-32 rounded" />
                    </div>
                  </div>
                }
                emptyContent={
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 mx-auto mb-4 text-default-300" />
                    <h3 className="text-lg font-medium text-default-600 mb-2">
                      No Request Hierarchies
                    </h3>
                    <p className="text-sm text-default-400 mb-4">
                      Create your first approval workflow to get started
                    </p>
                    <Button
                      color="primary"
                      variant="flat"
                      startContent={<Plus className="h-4 w-4" />}
                      onPress={openNew}
                    >
                      Create Hierarchy
                    </Button>
                  </div>
                }
              >
                {(item) => {
                  const requestTypeInfo = REQUEST_TYPE_LABELS[item.requestType];
                  const approversCount = item.approvers?.length || 0;

                  return (
                    <TableRow key={item._id || item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {requestTypeInfo?.icon && (
                            <div
                              className={`p-2 rounded-lg bg-${requestTypeInfo.color}-100`}
                            >
                              <requestTypeInfo.icon
                                className={`h-4 w-4 text-${requestTypeInfo.color}`}
                              />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-sm">
                              {requestTypeInfo?.label || item.requestType}
                            </p>
                            <p className="text-xs text-default-400">
                              {item.requestType}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.approvers?.map((approver, idx) =>
                            renderApproverChip(
                              approver,
                              idx,
                              idx === item.approvers.length - 1
                            )
                          )}
                          {approversCount === 0 && (
                            <span className="text-default-400 text-xs italic">
                              No approvers configured
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge
                            content={approversCount}
                            color={approversCount > 0 ? "success" : "default"}
                            variant="flat"
                            size="sm"
                          >
                            <Users className="h-4 w-4 text-default-500" />
                          </Badge>
                          <span className="text-xs text-default-400">
                            {approversCount} step
                            {approversCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Tooltip content="View workflow">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              color="primary"
                              onPress={() => handleView(item)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Tooltip>

                          <Tooltip content="Edit hierarchy">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              color="warning"
                              onPress={() => openEdit(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Tooltip>

                          <Tooltip content="Delete hierarchy" color="danger">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              color="danger"
                              onPress={() => handleDelete(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                }}
              </TableBody>
            </Table>
          </CardBody>
        </Card>
        <HierarchyDrawer
          isOpen={isOpen}
          onOpenChange={closeModal}
          onSave={handleSave}
          teams={teams}
          teamsLoading={teamsLoading}
          saving={saving}
          existingHierarchies={hierarchies}
          isEditMode={isEditMode}
          editingHierarchy={editingHierarchy}
        />
      </ListLayout>

      {/* View Hierarchy Modal */}
      <Modal
        isOpen={isViewOpen}
        onClose={onViewClose}
        size="2xl"
        backdrop="blur"
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">Approval Workflow Details</h2>
            <p className="text-sm text-default-500">
              {REQUEST_TYPE_LABELS[selectedHierarchy?.requestType]?.label ||
                selectedHierarchy?.requestType}
            </p>
          </ModalHeader>
          <ModalBody>
            {selectedHierarchy && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-default-600">
                  <Users className="h-4 w-4" />
                  <span>
                    {selectedHierarchy.approvers?.length || 0} approval steps
                  </span>
                </div>

                <Card>
                  <CardBody className="space-y-3">
                    <h3 className="font-medium text-sm">Workflow Steps:</h3>
                    {selectedHierarchy.approvers?.length > 0 ? (
                      selectedHierarchy.approvers.map((approver, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 bg-default-50 rounded-lg"
                        >
                          <div className="flex-shrink-0 w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-xs font-semibold">
                            {index + 1}
                          </div>
                          {renderApproverChip(approver, index, true)}
                        </div>
                      ))
                    ) : (
                      <p className="text-default-400 text-sm italic">
                        No approvers configured
                      </p>
                    )}
                  </CardBody>
                </Card>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onViewClose}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={onDeleteClose}
        size="md"
        backdrop="blur"
      >
        <ModalContent>
          <ModalHeader className="text-danger">
            Delete Request Hierarchy
          </ModalHeader>
          <ModalBody>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 bg-danger-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-danger" />
              </div>
              <div className="space-y-2">
                <p className="text-sm">
                  Are you sure you want to delete this request hierarchy?
                </p>
                {hierarchyToDelete && (
                  <div className="p-3 bg-default-50 rounded-lg">
                    <p className="font-medium text-sm">
                      {REQUEST_TYPE_LABELS[hierarchyToDelete.requestType]
                        ?.label || hierarchyToDelete.requestType}
                    </p>
                    <p className="text-xs text-default-500">
                      {hierarchyToDelete.approvers?.length || 0} approval steps
                    </p>
                  </div>
                )}
                <p className="text-xs text-danger">
                  This action cannot be undone. All related approval workflows
                  will be affected.
                </p>
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onDeleteClose}>
              Cancel
            </Button>
            <Button
              color="danger"
              isLoading={deleteHierarchy.isLoading}
              onPress={confirmDelete}
            >
              Delete Hierarchy
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}
