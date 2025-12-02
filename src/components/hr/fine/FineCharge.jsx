"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Input,
  Select,
  SelectItem,
  Card,
  CardBody,
  CardHeader,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Chip,
  Pagination,
  Spinner,
  useDisclosure,
  Textarea,
} from "@heroui/react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  Filter,
  RefreshCcw,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Layers, // New Icon for stats
  Loader, // New Icon for Pending count
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { useAuth } from "@/lib/useAuth";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import { toast } from "sonner";
import ConfirmModal from "@/components/ui/ConfirmModal";

// --- Utility Functions (Kept as is - they are already professional) ---

const statusColor = (status) => {
  switch (status?.toLowerCase()) {
    case "paid":
      return "success";
    case "approved":
      return "primary";
    case "pending":
      return "warning";
    case "cancelled":
    case "rejected": // Added rejected for completeness
      return "danger";
    default:
      return "default";
  }
};

const statusIcon = (status) => {
  switch (status?.toLowerCase()) {
    case "paid":
    case "approved":
      return <CheckCircle2 className="w-4 h-4" />;
    case "pending":
      return <Clock className="w-4 h-4" />;
    case "cancelled":
    case "rejected":
      return <XCircle className="w-4 h-4" />;
    default:
      return null;
  }
};

const fineCategories = [
  "Late Arrival",
  "Early Departure",
  "Absenteeism",
  "Misconduct",
  "Equipment Damage",
  "Policy Violation",
  "Other",
];

// --- Stats Component for Professional Dashboard Feel ---
const StatCard = ({ title, value, icon, color = "default" }) => (
  <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
    <CardBody className="flex items-center justify-between p-4">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className={`text-2xl font-semibold text-${color}`}>{value}</p>
      </div>
      <div className={`p-2 rounded-full bg-${color}/10 text-${color}`}>
        {icon}
      </div>
    </CardBody>
  </Card>
);

const FineCharge = () => {
  const { data: session } = useSession();
  const { currentCompanyId } = useCompanyContext();
  const { permissions } = useAuth();

  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currency, setCurrency] = useState("PKR");
  const [currencyFormat, setCurrencyFormat] = useState("symbol");
  const [isConfirmModalOpen, setisConfirmModalOpen] = useState(false);
  const [fineToDelete, setFineToDelete] = useState(null);
  // New state for calculated stats
  const [summaryStats, setSummaryStats] = useState({
    totalCount: 0,
    totalAmount: 0,
    pendingCount: 0,
  });

  // Filters and pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFines, setTotalFines] = useState(0);

  // Modal states
  const {
    isOpen: isCreateOpen,
    onOpen: onCreateOpen,
    onClose: onCreateClose,
  } = useDisclosure();
  const {
    isOpen: isEditOpen,
    onOpen: onEditOpen,
    onClose: onEditClose,
  } = useDisclosure();
  const {
    isOpen: isViewOpen,
    onOpen: onViewOpen,
    onClose: onViewClose,
  } = useDisclosure();

  // Form states
  const [selectedFine, setSelectedFine] = useState(null);
  const [formData, setFormData] = useState({
    employeeId: "",
    employeeName: "",
    employeeIdNumber: "",
    fineCategory: "",
    description: "",
    amount: "",
    currency: currency,
    fineDate: "",
    dueDate: "",
    department: "",
    designation: "",
    status: "Approved",
  });

  // Permissions
  const canView = permissions?.hasPermission?.("fine.view");
  const canManage = permissions?.hasPermission?.("fine.manage");

  // Fetch fines
  const fetchFines = useCallback(async () => {
    if (!canView || !currentCompanyId) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "10",
        status: statusFilter,
        fineCategory: categoryFilter,
        search: search,
      });

      const response = await fetch(`/api/fine?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setFines(data.fines);
        setTotalPages(data.pagination.pages);
        setTotalFines(data.pagination.total);

        // Calculate basic stats for the dashboard summary
        const totalAmount = data.fines.reduce(
          (sum, fine) => sum + parseFloat(fine.amount || 0),
          0
        );
        const pendingCount = data.fines.filter(
          (fine) => fine.status?.toLowerCase() === "pending"
        ).length;

        setSummaryStats({
          totalCount: data.pagination.total, // Use total from API
          totalAmount: "... (API Total)",
          pendingCount: "... (API Pending)",
        });
      }
    } catch (error) {
      console.error("Error fetching fines:", error);
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    statusFilter,
    categoryFilter,
    search,
    canView,
    currentCompanyId,
  ]);

  // Fetch currency from general settings
  const fetchCurrencySettings = useCallback(async () => {
    try {
      // Assuming this endpoint is correct
      const response = await fetch("/api/general-setting");
      const data = await response.json();

      if (data.success && data.setting) {
        setCurrency(data.setting.currency || "PKR");
        setCurrencyFormat(data.setting.currencyFormat || "symbol");
      }
    } catch (error) {
      console.error("Error fetching currency settings:", error);
    }
  }, []);

  useEffect(() => {
    // Reset page to 1 when filters change
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchFines();
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchFines(); // Trigger fetch on page change
  }, [currentPage]);

  useEffect(() => {
    if (isCreateOpen || isEditOpen) {
      fetchCurrencySettings();
    }
  }, [isCreateOpen, isEditOpen, fetchCurrencySettings]);

  // Handle form submission (kept as is)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = selectedFine ? `/api/fine/${selectedFine._id}` : "/api/fine";
      const method = selectedFine ? "PUT" : "POST";

      const payload = {
        ...formData,
        amount: parseFloat(formData.amount),
        fineDate: formData.fineDate,
        dueDate: formData.dueDate,
      };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(
          `Fine ${selectedFine ? "updated" : "created"} successfully.`
        );
        fetchFines();
        onCreateClose();
        onEditClose();
        setSelectedFine(null);
        resetForm();
      } else {
        toast.error(data.error || "An error occurred");
      }
    } catch (error) {
      console.error("Error saving fine:", error);
      toast.error("An error occurred while saving");
    } finally {
      setSaving(false);
    }
  };

  // Handle employee selection (kept as is)
  const handleEmployeeSelect = (employeeId, employeeData = null) => {
    if (employeeData) {
      setFormData((prev) => ({
        ...prev,
        employeeId,
        employeeName: `${employeeData.firstName} ${
          employeeData.lastName || ""
        }`,
        employeeIdNumber: employeeData.employeeId || employeeData.empNo || "",
        department: employeeData.department?.title || "",
        designation: employeeData.designation?.title || "",
      }));
    } else {
      // Fallback if no employee data provided
      setFormData((prev) => ({
        ...prev,
        employeeId,
        employeeName: "",
        employeeIdNumber: "",
        department: "",
        designation: "",
      }));
    }
  };

  // Reset form (kept as is)
  const resetForm = () => {
    setFormData({
      employeeId: "",
      employeeName: "",
      employeeIdNumber: "",
      fineCategory: "",
      description: "",
      amount: "",
      currency: currency,
      fineDate: "",
      dueDate: "",
      department: "",
      designation: "",
      status: "Approved",
    });
  };

  // Handle edit (kept as is, but improved status normalization)
  const handleEdit = (fine) => {
    setSelectedFine(fine);
    setFormData({
      employeeId: fine.employeeId,
      employeeName: fine.employeeName,
      employeeIdNumber: fine.employeeIdNumber,
      fineCategory: fine.fineCategory || "",
      description: fine.description,
      amount: fine.amount.toString(),
      currency: fine.currency,
      fineDate: fine.fineDate
        ? new Date(fine.fineDate).toISOString().split("T")[0]
        : "",
      dueDate: fine.dueDate
        ? new Date(fine.dueDate).toISOString().split("T")[0]
        : "",
      department: fine.department || "",
      designation: fine.designation || "",
      status:
        (fine.status || "Approved").charAt(0).toUpperCase() +
        (fine.status || "Approved").slice(1).toLowerCase(),
    });
    onEditOpen();
  };

  // Handle view (kept as is)
  const handleView = (fine) => {
    setSelectedFine(fine);
    onViewOpen();
  };

  // Handle delete (kept as is, with toast)
  const handleDelete = async (fineId) => {
    try {
      const response = await fetch(`/api/fine/${fineId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Fine deleted successfully.");
        fetchFines();
      } else {
        toast.error(data.error || "An error occurred during deletion.");
      }
    } catch (error) {
      console.error("Error deleting fine:", error);
      toast.error("An error occurred while deleting.");
    }
  };

  // Handle status update (kept as is, with toast)
  const handleStatusUpdate = async (fineId, newStatus) => {
    try {
      const response = await fetch(`/api/fine/${fineId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Fine status updated to ${newStatus}.`);
        fetchFines();
      } else {
        toast.error(data.error || "An error occurred while updating status.");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("An error occurred while updating status.");
    }
  };

  if (!canView) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900">Access Denied</h3>
          <p className="text-gray-500">
            You don't have permission to view fine records.
          </p>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount, curr) => {
    // In a real application, you'd use Intl.NumberFormat
    return `${amount} ${curr}`;
  };

  return (
    <div className="space-y-8 bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            💰 Fine Management
          </h1>
          <p className="text-gray-600 mt-1 ml-4">
            Track, manage, and process all employee fines and disciplinary
            charges.
          </p>
        </div>

        {canManage && (
          <Button
            color="primary"
            startContent={<Plus className="w-5 h-5" />}
            onPress={() => {
              resetForm();
              onCreateOpen();
            }}
            className="shadow-lg hover:shadow-xl transition-shadow">
            Add New Fine
          </Button>
        )}
      </div>

      {/* 📊 Quick Stats Overview */}
      {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <StatCard 
              title="Total Fines Recorded" 
              value={summaryStats.totalCount} 
              icon={<Layers className="w-6 h-6" />}
              color="primary" 
          />
          <StatCard 
              title={`Total Amount Charged (${currency})`} 
              value={summaryStats.totalAmount} 
              icon={<DollarSign className="w-6 h-6" />}
              color="success" 
          />
          <StatCard 
              title="Fines Pending Approval" 
              value={summaryStats.pendingCount} 
              icon={<Loader className="w-6 h-6 animate-spin" />}
              color="warning" 
          />
      </div> */}

      {/* 🔍 Filters and Search - Moved to CardHeader */}
      <Card className="shadow-lg">
        <CardHeader className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-700">
            Filter Records
          </h2>
          <Button
            variant="light"
            startContent={<RefreshCcw className="w-4 h-4" />}
            onPress={() => {
              setSearch("");
              setStatusFilter("ALL");
              setCategoryFilter("ALL");
              setCurrentPage(1);
            }}>
            Clear Filters
          </Button>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              placeholder="Search by employee name, ID, or description..."
              value={search}
              onValueChange={setSearch}
              startContent={<Search className="w-4 h-4 text-gray-400" />}
              className="col-span-1 lg:col-span-2" // Make search wider
            />

            <Select
              placeholder="Filter by Status"
              selectedKeys={statusFilter ? [statusFilter] : []}
              onSelectionChange={(keys) =>
                setStatusFilter(Array.from(keys)[0] || "ALL")
              }
              startContent={<Filter className="w-4 h-4 text-gray-400" />}>
              <SelectItem key="ALL">All Status</SelectItem>
              <SelectItem key="Pending">Pending</SelectItem>
              <SelectItem key="Approved">Approved</SelectItem>
              <SelectItem key="Paid">Paid</SelectItem>
              <SelectItem key="Cancelled">Cancelled</SelectItem>
            </Select>

            <Select
              placeholder="Filter by Category"
              selectedKeys={categoryFilter ? [categoryFilter] : []}
              onSelectionChange={(keys) =>
                setCategoryFilter(Array.from(keys)[0] || "ALL")
              }
              startContent={<Filter className="w-4 h-4 text-gray-400" />}>
              <SelectItem key="ALL">All Categories</SelectItem>
              {fineCategories.map((category) => (
                <SelectItem key={category}>{category}</SelectItem>
              ))}
            </Select>
          </div>
        </CardBody>
      </Card>

      {/* 📋 Table */}
      <Card className="shadow-lg">
        <CardBody className="p-0 overflow-x-auto">
          <Table aria-label="Fines table">
            <TableHeader>
              <TableColumn>EMPLOYEE</TableColumn>
              <TableColumn>CATEGORY</TableColumn>
              <TableColumn>DESCRIPTION</TableColumn>
              <TableColumn>AMOUNT</TableColumn>
              <TableColumn>STATUS</TableColumn>
              <TableColumn>DUE DATE</TableColumn>
              <TableColumn>ACTIONS</TableColumn>
            </TableHeader>
            <TableBody
              items={fines}
              isLoading={loading}
              loadingContent={<Spinner label="Loading Fines..." />}
              emptyContent="No fine records match your filters.">
              {(fine) => (
                <TableRow key={fine._id}>
                  <TableCell>
                    {/* Enhanced Cell Typography */}
                    <div className="font-semibold text-gray-800">
                      {fine.employeeName}
                    </div>
                    <div className="text-xs text-gray-500">
                      ID: **{fine.employeeIdNumber}**
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="sm"
                      variant="flat"
                      color="default"
                      className="font-medium">
                      {fine.fineCategory}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <div
                      className="text-sm text-gray-700 max-w-sm truncate"
                      title={fine.description}>
                      {fine.description}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 font-bold text-lg text-primary-600">
                      <DollarSign className="w-4 h-4" />
                      {fine.amount}
                      <span className="text-sm font-normal text-gray-500">
                        {fine.currency}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="md" // Slightly larger chip
                      color={statusColor(fine.status)}
                      variant="dot" // Use dot variant for a modern look
                      startContent={statusIcon(fine.status)}
                      className="font-semibold">
                      {(fine.status || "N/A").toUpperCase()}
                    </Chip>
                  </TableCell>
                  <TableCell className="font-medium text-gray-700">
                    {fine.dueDate
                      ? new Date(fine.dueDate).toLocaleDateString()
                      : "N/A"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost" // Use ghost for a less cluttered look
                        isIconOnly
                        aria-label="View Details"
                        onPress={() => handleView(fine)}>
                        <Eye className="w-4 h-4" />
                      </Button>

                      {canManage && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            color="primary"
                            isIconOnly
                            aria-label="Edit Fine"
                            onPress={() => handleEdit(fine)}>
                            <Edit3 className="w-4 h-4" />
                          </Button>

                          <Button
                            size="sm"
                            variant="ghost"
                            color="danger"
                            isIconOnly
                            aria-label="Delete Fine"
                            onPress={() => {
                              setFineToDelete(fine._id);
                              setisConfirmModalOpen(true);
                            }}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardBody>

        {/* Pagination as Card Footer */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t">
            <p className="text-sm text-gray-600">
              Showing **{fines.length}** of **{totalFines}** fines
            </p>
            <Pagination
              total={totalPages}
              page={currentPage}
              onChange={setCurrentPage}
              color="primary"
              showControls
            />
          </div>
        )}
      </Card>

      {/* 📝 Create/Edit Modal - Improved Layout */}
      <Modal
        isOpen={isCreateOpen || isEditOpen}
        onClose={() => {
          onCreateClose();
          onEditClose();
          setSelectedFine(null);
          resetForm();
        }}
        size="2xl"
        backdrop="blur" // Add a blur backdrop for a premium feel
      >
        <ModalContent>
          <form onSubmit={handleSubmit}>
            <ModalHeader className="text-xl font-bold border-b">
              {selectedFine ? "✏️ Edit Fine Record" : "✨ Add New Fine"}
            </ModalHeader>
            <ModalBody className="space-y-6 py-6">
              {/* Employee Selection: Primary Field, kept outside 2-col grid for emphasis */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Employee <span className="text-red-500">*</span>
                </label>
                <SearchableEmployeeSelect
                  value={formData.employeeId}
                  displayLabel={
                    formData.employeeId && formData.employeeName
                      ? `${formData.employeeName} (#${formData.employeeIdNumber})`
                      : ""
                  }
                  onSelectionChange={(employeeId, employeeData) => {
                    handleEmployeeSelect(employeeId, employeeData);
                  }}
                  placeholder="Search and select employee"
                  className="w-full"
                  isDisabled={!!selectedFine} // Disable on edit to prevent accidental change
                />
                {formData.employeeId && (
                  <p className="text-xs text-gray-500 mt-1">
                    Dept: {formData.department} | Desig: {formData.designation}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Fine Details */}
                <Select
                  label="Fine Category"
                  placeholder="Select category"
                  selectedKeys={
                    formData.fineCategory ? [formData.fineCategory] : []
                  }
                  onSelectionChange={(keys) =>
                    setFormData((prev) => ({
                      ...prev,
                      fineCategory: Array.from(keys)[0] || "",
                    }))
                  }
                  isRequired>
                  {fineCategories.map((category) => (
                    <SelectItem key={category}>{category}</SelectItem>
                  ))}
                </Select>

                {/* Financial & Status */}
                <Input
                  type="number"
                  label="Amount"
                  placeholder="0.00"
                  value={formData.amount}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, amount: value }))
                  }
                  startContent={<p className="text-gray-500">{currency}</p>}
                  isRequired
                  className=""
                />
                <Select
                  label="Status"
                  placeholder="Select status"
                  selectedKeys={formData.status ? [formData.status] : []}
                  onSelectionChange={(keys) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: Array.from(keys)[0] || "",
                    }))
                  }
                  isRequired>
                  <SelectItem key="Pending">Pending</SelectItem>
                  <SelectItem key="Approved">Approved</SelectItem>
                  <SelectItem key="Paid">Paid</SelectItem>
                  <SelectItem key="Cancelled">Cancelled</SelectItem>
                </Select>
              </div>

              <Textarea
                label="Description / Reason for Fine"
                placeholder="Provide a detailed reason for the fine (e.g., 'Late by 30 mins on 2025-11-20')"
                value={formData.description}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, description: value }))
                }
                isRequired
                rows={4}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  type="date"
                  label="Fine Issue Date"
                  value={formData.fineDate}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, fineDate: value }))
                  }
                  isRequired
                />

                <Input
                  type="date"
                  label="Payment Due Date"
                  value={formData.dueDate}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, dueDate: value }))
                  }
                  isRequired
                />
              </div>
            </ModalBody>
            <ModalFooter className="border-t">
              <Button
                variant="light"
                onPress={() => {
                  onCreateClose();
                  onEditClose();
                  setSelectedFine(null);
                  resetForm();
                }}>
                Cancel
              </Button>
              <Button color="primary" type="submit" isLoading={saving}>
                {saving
                  ? "Processing..."
                  : selectedFine
                  ? "Update Fine"
                  : "Create Fine"}
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>

      {/* 👁️ View Modal - Cleaner Data Presentation */}
      <Modal
        isOpen={isViewOpen}
        onClose={onViewClose}
        size="3xl"
        backdrop="blur">
        <ModalContent>
          <ModalHeader className="text-xl font-bold border-b">
            Fine Details: **{selectedFine?.fineCategory}**
          </ModalHeader>
          <ModalBody className="space-y-6 py-6">
            {selectedFine && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                {/* Column 1: Employee & Core Info */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Employee
                    </label>
                    <p className="text-lg font-bold text-gray-900">
                      {selectedFine.employeeName}
                    </p>
                    <p className="text-sm text-gray-500">
                      ID: **{selectedFine.employeeIdNumber}**
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Department & Designation
                    </label>
                    <p className="text-sm text-gray-900">
                      {selectedFine.department} / {selectedFine.designation}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Amount Charged
                    </label>
                    <p className="text-lg font-bold text-primary-600">
                      {selectedFine.amount} {selectedFine.currency}
                    </p>
                  </div>
                </div>

                {/* Column 2: Dates & Status */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Fine Issued
                    </label>
                    <p className="text-sm text-gray-900">
                      {new Date(selectedFine.fineDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Payment Due
                    </label>
                    <p className="text-sm font-medium text-danger-500">
                      {new Date(selectedFine.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-500 block">
                      Status
                    </label>
                    <div className="mt-1">
                      <Chip
                        size="lg"
                        color={statusColor(selectedFine.status)}
                        variant="flat"
                        startContent={statusIcon(selectedFine.status)}
                        className="font-bold">
                        {selectedFine.status?.toUpperCase()}
                      </Chip>
                    </div>
                  </div>
                </div>

                {/* Full Width: Description */}
                <div className="md:col-span-2 pt-4 border-t">
                  <label className="text-sm font-semibold text-gray-500 block">
                    Description / Reason
                  </label>
                  <blockquote className="mt-2 p-3 bg-gray-50 border-l-4 border-gray-200 text-gray-700 italic rounded">
                    {selectedFine.description}
                  </blockquote>
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter className="border-t justify-between">
            <Button variant="light" onPress={onViewClose}>
              Close Details
            </Button>
            {canManage && selectedFine && selectedFine.status === "Pending" && (
              <div className="flex gap-2">
                <Button
                  color="danger"
                  variant="ghost"
                  onPress={() => {
                    handleStatusUpdate(selectedFine._id, "Cancelled");
                    onViewClose();
                  }}>
                  Cancel Fine
                </Button>
                <Button
                  color="success"
                  onPress={() => {
                    handleStatusUpdate(selectedFine._id, "Approved");
                    onViewClose();
                  }}>
                  Approve
                </Button>
                <Button
                  color="primary"
                  onPress={() => {
                    handleStatusUpdate(selectedFine._id, "Paid");
                    onViewClose();
                  }}>
                  Mark as Paid
                </Button>
              </div>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onConfirm={() => {
          if (fineToDelete) {
            handleDelete(fineToDelete);
          }
          setisConfirmModalOpen(false);
        }}
        onOpenChange={(open) => {
          setisConfirmModalOpen(open);
          if (!open) setFineToDelete(null);
        }}
        title="Delete Fine"
        message="Are you sure you want to delete this fine? This action cannot be undone."
        confirmText="Delete Fine"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
};

export default FineCharge;
