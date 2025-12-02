"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { useAuth } from "@/lib/useAuth";
import { useReportResponses } from "@/hooks/useReportResponses";
import { toast } from "sonner";
import {
  Button,
  Spinner,
  Card,
  CardBody,
  CardHeader,
  Input,
  Select,
  SelectItem,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Pagination,
  Textarea,
} from "@heroui/react";
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  Download,
  Calendar,
  User,
  FileText,
  Clock,
} from "lucide-react";

const StatusChip = ({ status }) => {
  const statusConfig = {
    draft: { color: "default", label: "Draft", icon: Edit },
    submitted: { color: "primary", label: "Submitted", icon: CheckCircle2 },
    reviewed: { color: "secondary", label: "Reviewed", icon: Eye },
    approved: { color: "success", label: "Approved", icon: CheckCircle2 },
    rejected: { color: "danger", label: "Rejected", icon: XCircle },
  };

  const config = statusConfig[status] || statusConfig.draft;
  const Icon = config.icon;

  return (
    <Chip
      color={config.color}
      variant="flat"
      startContent={<Icon size={14} />}
      size="sm"
    >
      {config.label}
    </Chip>
  );
};

const ReportResponsesList = () => {
  const router = useRouter();
  const { permissions, user } = useAuth();
  const [selectedResponses, setSelectedResponses] = useState(new Set());
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [reviewComments, setReviewComments] = useState("");

  const {
    isOpen: isReviewOpen,
    onOpen: onReviewOpen,
    onOpenChange: onReviewOpenChange,
  } = useDisclosure();
  const {
    isOpen: isDeleteOpen,
    onOpen: onDeleteOpen,
    onOpenChange: onDeleteOpenChange,
  } = useDisclosure();

  const {
    responses,
    pagination,
    filters,
    isLoading,
    updateFilters,
    searchResponses,
    filterByStatus,
    sortResponses,
    changePage,
    deleteResponse,
    approveResponse,
    rejectResponse,
    bulkDelete,
    bulkApprove,
    bulkReject,
    isDeleting,
    isApproving,
    isRejecting,
  } = useReportResponses();

  const canView = permissions?.hasPermission?.("report.view");
  const canReview = permissions?.hasPermission?.("report.review");
  const canDelete = permissions?.hasPermission?.("report.delete");

  const handleSearchChange = (value) => {
    searchResponses(value);
  };

  const handleStatusFilter = (status) => {
    filterByStatus(status);
  };

  const handleSort = (sortBy) => {
    const newOrder =
      filters.sortBy === sortBy && filters.sortOrder === "desc"
        ? "asc"
        : "desc";
    sortResponses(sortBy, newOrder);
  };

  const handleViewResponse = (response) => {
    router.push(`/reports/responses/${response._id}`);
  };

  const handleEditResponse = (response) => {
    router.push(`/reports/fill/${response.templateId}/${response._id}`);
  };

  const handleReviewResponse = (response, action) => {
    setSelectedResponse(response);
    setReviewComments("");
    onReviewOpen();
  };

  const handleDeleteResponse = (response) => {
    setSelectedResponse(response);
    onDeleteOpen();
  };

  const confirmReview = async (action) => {
    if (!selectedResponse) return;

    try {
      if (action === "approve") {
        await approveResponse({
          id: selectedResponse._id,
          comments: reviewComments,
        });
      } else {
        await rejectResponse({
          id: selectedResponse._id,
          comments: reviewComments,
        });
      }
      onReviewOpenChange(false);
      setSelectedResponse(null);
      setReviewComments("");
    } catch (error) {
      console.error("Review error:", error);
    }
  };

  const confirmDelete = async () => {
    if (!selectedResponse) return;

    try {
      await deleteResponse(selectedResponse._id);
      onDeleteOpenChange(false);
      setSelectedResponse(null);
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handleBulkAction = async (action) => {
    const responseIds = Array.from(selectedResponses);
    if (responseIds.length === 0) {
      toast.error("Please select responses first");
      return;
    }

    try {
      switch (action) {
        case "approve":
          await bulkApprove({ responseIds, comments: "" });
          break;
        case "reject":
          await bulkReject({ responseIds, comments: "" });
          break;
        case "delete":
          await bulkDelete(responseIds);
          break;
      }
      setSelectedResponses(new Set());
    } catch (error) {
      console.error("Bulk action error:", error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds) => {
    if (!seconds) return "-";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  if (!canView) {
    return (
      <div className="text-center py-12">
        <XCircle size={48} className="mx-auto mb-4 text-red-500" />
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-gray-600">
          You don&apos;t have permission to view report responses.
        </p>
      </div>
    );
  }

  return (
    <ListLayout showBack={true} showHome={true}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Report Responses</h1>
            <p className="text-gray-600">
              Manage and review submitted report responses
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardBody>
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                placeholder="Search responses..."
                value={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
                startContent={<Search size={16} />}
                className="md:w-1/3"
              />

              <Select
                placeholder="Filter by status"
                selectedKeys={filters.status ? [filters.status] : []}
                onSelectionChange={(keys) =>
                  handleStatusFilter(Array.from(keys)[0] || "")
                }
                className="md:w-1/4"
              >
                <SelectItem key="">All Statuses</SelectItem>
                <SelectItem key="draft">Draft</SelectItem>
                <SelectItem key="submitted">Submitted</SelectItem>
                <SelectItem key="reviewed">Reviewed</SelectItem>
                <SelectItem key="approved">Approved</SelectItem>
                <SelectItem key="rejected">Rejected</SelectItem>
              </Select>

              {selectedResponses.size > 0 && canReview && (
                <div className="flex gap-2 md:ml-auto">
                  <Button
                    size="sm"
                    color="success"
                    variant="flat"
                    onPress={() => handleBulkAction("approve")}
                    isLoading={isApproving}
                  >
                    Approve ({selectedResponses.size})
                  </Button>
                  <Button
                    size="sm"
                    color="danger"
                    variant="flat"
                    onPress={() => handleBulkAction("reject")}
                    isLoading={isRejecting}
                  >
                    Reject ({selectedResponses.size})
                  </Button>
                  {canDelete && (
                    <Button
                      size="sm"
                      color="danger"
                      onPress={() => handleBulkAction("delete")}
                      isLoading={isDeleting}
                    >
                      Delete ({selectedResponses.size})
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Responses Table */}
        <Card>
          <CardBody className="p-0">
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <Spinner size="lg" />
              </div>
            ) : responses.length === 0 ? (
              <div className="text-center py-12">
                <FileText size={48} className="mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">
                  No Responses Found
                </h3>
                <p className="text-gray-600">
                  No report responses match your current filters.
                </p>
              </div>
            ) : (
              <Table
                selectionMode="multiple"
                selectedKeys={selectedResponses}
                onSelectionChange={setSelectedResponses}
                classNames={{
                  wrapper: "shadow-none",
                }}
              >
                <TableHeader>
                  <TableColumn key="templateName" allowsSorting>
                    <Button
                      variant="light"
                      size="sm"
                      onPress={() => handleSort("templateName")}
                    >
                      Template
                    </Button>
                  </TableColumn>
                  <TableColumn key="respondent">Respondent</TableColumn>
                  <TableColumn key="status" allowsSorting>
                    <Button
                      variant="light"
                      size="sm"
                      onPress={() => handleSort("status")}
                    >
                      Status
                    </Button>
                  </TableColumn>
                  <TableColumn key="progress">Progress</TableColumn>
                  <TableColumn key="submittedAt" allowsSorting>
                    <Button
                      variant="light"
                      size="sm"
                      onPress={() => handleSort("submittedAt")}
                    >
                      Submitted
                    </Button>
                  </TableColumn>
                  <TableColumn key="timeSpent">Time Spent</TableColumn>
                  <TableColumn key="actions">Actions</TableColumn>
                </TableHeader>
                <TableBody>
                  {responses.map((response) => (
                    <TableRow key={response._id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{response.templateName}</p>
                          <p className="text-sm text-gray-600">
                            ID: {response._id.slice(-8)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">
                            {response.respondentInfo?.name ||
                              response.respondentId?.name ||
                              "Anonymous"}
                          </p>
                          <p className="text-sm text-gray-600">
                            {response.respondentInfo?.email ||
                              response.respondentId?.email ||
                              "-"}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusChip status={response.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{
                                width: `${response.completionPercentage || 0}%`,
                              }}
                            />
                          </div>
                          <span className="text-sm">
                            {response.completionPercentage || 0}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar size={14} className="text-gray-400" />
                          <span className="text-sm">
                            {formatDate(response.submittedAt)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock size={14} className="text-gray-400" />
                          <span className="text-sm">
                            {formatDuration(response.timeSpent)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Dropdown>
                          <DropdownTrigger>
                            <Button isIconOnly size="sm" variant="light">
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownTrigger>
                          <DropdownMenu>
                            <DropdownItem
                              key="view"
                              onPress={() => handleViewResponse(response)}
                              startContent={<Eye size={16} />}
                            >
                              View Details
                            </DropdownItem>

                            {response.status === "draft" && (
                              <DropdownItem
                                key="edit"
                                onPress={() => handleEditResponse(response)}
                                startContent={<Edit size={16} />}
                              >
                                Continue Editing
                              </DropdownItem>
                            )}

                            {canReview && response.status === "submitted" && (
                              <>
                                <DropdownItem
                                  key="approve"
                                  onPress={() =>
                                    handleReviewResponse(response, "approve")
                                  }
                                  startContent={<CheckCircle2 size={16} />}
                                  className="text-success"
                                >
                                  Approve
                                </DropdownItem>
                                <DropdownItem
                                  key="reject"
                                  onPress={() =>
                                    handleReviewResponse(response, "reject")
                                  }
                                  startContent={<XCircle size={16} />}
                                  className="text-danger"
                                >
                                  Reject
                                </DropdownItem>
                              </>
                            )}

                            {canDelete && (
                              <DropdownItem
                                key="delete"
                                onPress={() => handleDeleteResponse(response)}
                                startContent={<Trash2 size={16} />}
                                className="text-danger"
                              >
                                Delete
                              </DropdownItem>
                            )}
                          </DropdownMenu>
                        </Dropdown>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardBody>
        </Card>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex justify-center">
            <Pagination
              page={pagination.currentPage}
              total={pagination.totalPages}
              onChange={changePage}
              showControls
            />
          </div>
        )}

        {/* Review Modal */}
        <Modal isOpen={isReviewOpen} onOpenChange={onReviewOpenChange}>
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader>
                  Review Response: {selectedResponse?.templateName}
                </ModalHeader>
                <ModalBody>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-600">Respondent:</p>
                      <p className="font-medium">
                        {selectedResponse?.respondentInfo?.name || "Anonymous"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Completion:</p>
                      <p className="font-medium">
                        {selectedResponse?.completionPercentage || 0}%
                      </p>
                    </div>
                    <Textarea
                      label="Review Comments (Optional)"
                      placeholder="Add your review comments..."
                      value={reviewComments}
                      onChange={(e) => setReviewComments(e.target.value)}
                      minRows={3}
                    />
                  </div>
                </ModalBody>
                <ModalFooter>
                  <Button variant="light" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button
                    color="danger"
                    variant="flat"
                    onPress={() => confirmReview("reject")}
                    isLoading={isRejecting}
                  >
                    Reject
                  </Button>
                  <Button
                    color="success"
                    onPress={() => confirmReview("approve")}
                    isLoading={isApproving}
                  >
                    Approve
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal isOpen={isDeleteOpen} onOpenChange={onDeleteOpenChange}>
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader className="text-danger">
                  Delete Response
                </ModalHeader>
                <ModalBody>
                  <p>
                    Are you sure you want to delete this response? This action
                    cannot be undone.
                  </p>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm">
                      <strong>Template:</strong>{" "}
                      {selectedResponse?.templateName}
                    </p>
                    <p className="text-sm">
                      <strong>Respondent:</strong>{" "}
                      {selectedResponse?.respondentInfo?.name || "Anonymous"}
                    </p>
                  </div>
                </ModalBody>
                <ModalFooter>
                  <Button variant="light" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button
                    color="danger"
                    onPress={confirmDelete}
                    isLoading={isDeleting}
                  >
                    Delete Response
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>
      </div>
    </ListLayout>
  );
};

export default ReportResponsesList;
