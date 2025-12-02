"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { reportSubmitted } from "@/utils/metaData";
import {
  Plus,
  Filter,
  X,
  Building2,
  Award,
  AlertCircle,
  Clock,
  CheckCircle,
  FileText,
} from "lucide-react";
import { useAuth } from "@/lib/useAuth";
import { motion, AnimatePresence } from "framer-motion";
import ReportSubmitTable from "@/components/reports/reportSubmitted/Table";
import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import {
  Pagination,
  Select,
  SelectItem,
  Tooltip,
  Button,
  Chip,
} from "@heroui/react";
import { useDebounce } from "@/hooks/useDebounce";
import InputField from "@/components/reports/InputFiled";
import CloneModal from "@/components/reports/CloneModal";
import IconButton from "@/components/ui/IconButton";
import { useCompanies } from "@/hooks/useCrud";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";

const Page = () => {
  const [search, setSearch] = useState("");
  const router = useRouter();

  // Filter states
  const [filters, setFilters] = useState({
    status: "",
    templateId: "",
    startDate: "",
    endDate: "",
    respondentId: "",
    companyId: "",
  });
  const [showFilters, setShowFilters] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [employees, setEmployees] = useState([]);

  const handleEdit = (report) => {
    router.push(`/report/${report._id}`);
  };

  const handleRespond = (report) => {
    router.push(`/report/respond/${report._id}`);
  };

  const [query, setQuery] = useState(0);
  const { permissions } = useAuth();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const debouncedSearch = useDebounce(search, 500);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const { useGetAll: useGetAllCompanies } = useCompanies();
  const { data: companiesData, isLoading: companiesLoading } =
    useGetAllCompanies();
  const companies = companiesData?.companies || [];
  console.log(companies, "companies data");
  const canCreate = permissions?.hasPermission?.("feedback-submitted.create");
  console.log(data, "fetch all user data");

  // Stats state
  const [stats, setStats] = useState({
    totalFeedbacks: 0,
    totalTodaySubmitted: 0,
    totalTodayApproved: 0,
    totalTodayPending: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);

  const handleRefresh = () => {
    setQuery((prev) => prev + 1);
    fetchStats();
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(parseInt(newPageSize));
    setPage(1);
  };

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPage(1);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setFilters({
      status: "",
      templateId: "",
      startDate: "",
      endDate: "",
      respondentId: "",
    });
    setSelectedEmployee(null);
    setSelectedCompany("");
    setPage(1);
  };

  // Clear individual filter
  const handleClearFilter = (key) => {
    setFilters((prev) => ({
      ...prev,
      [key]: "",
    }));
    if (key === "respondentId") {
      setSelectedEmployee(null);
    }
    setPage(1);
  };

  // Check if any filter is active
  const hasActiveFilters = Object.values(filters).some((value) => value !== "");
  const activeFilterCount = Object.values(filters).filter((v) => v).length;

  // Fetch templates for filter dropdown
  const fetchTemplates = async () => {
    try {
      const response = await apiClient.get("feedback-templates", {
        params: { status: "active", limit: 100 },
      });
      if (response.data.success) {
        setTemplates(response.data.result || []);
      }
    } catch (error) {
      console.error("Error fetching templates:", error);
    }
  };

  // Fetch employees for filter dropdown
  const fetchEmployees = async () => {
    try {
      const response = await apiClient.get("users", {
        params: { limit: 1000 },
      });
      if (response.data.success) {
        setEmployees(response.data.result || []);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  // Fetch stats
  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const response = await apiClient.get("feedback-responses/stats");
      if (response.data.success) {
        setStats(response.data.result || {});
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch report responses with filters
  const fetchData = async () => {
    setLoading(true);
    try {
      let params = {
        page,
        limit: pageSize,
        sortBy: "createdAt",
        sortOrder: "desc",
      };

      // Add search
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      // Add filters
      if (filters.status) params.status = filters.status;
      if (filters.templateId) params.templateId = filters.templateId;
      if (filters.respondentId) params.respondentId = filters.respondentId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.companyId) params.companyId = filters.companyId;

      const response = await apiClient.get("feedback-responses", { params });

      console.log("API Response:", response.data);

      if (response.data.success) {
        setData(response.data.result || []);
        setTotal(response.data.pagination?.totalCount || 0);
        setTotalPages(response.data.pagination?.totalPages || 0);
      } else {
        throw new Error(response.data.error || "Failed to fetch data");
      }
    } catch (error) {
      console.error("Fetch error details:", error);
      console.error("Error response:", error.response?.data);

      // More specific error message
      const errorMessage =
        error.response?.data?.error ||
        error.message ||
        "Failed to fetch report submissions";
      toast.error(errorMessage);

      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchTemplates();
    fetchEmployees();
    fetchStats();
  }, []);

  // Fetch data when dependencies change
  useEffect(() => {
    fetchData();
  }, [query, debouncedSearch, page, pageSize, filters]);
  // Reset page when search changes
  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
  }, [debouncedSearch]);

  const handleDelete = async (report) => {
    if (!confirm(`Are you sure you want to delete this report submission?`)) {
      return;
    }

    try {
      const response = await apiClient.put("feedback-responses", {
        action: "delete",
        responseIds: [report._id],
        data: { deletedBy: report._id },
      });

      if (response.data.success) {
        toast.success("Report submission deleted successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to delete report");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Something went wrong while deleting");
    }
  };

  const handleClone = (report) => {
    setSelectedTemplate(report);
    setCloneModalOpen(true);
  };

  const handleReviewed = async (report) => {
    try {
      await apiClient.put(`feedback-responses/ViewedBy/${report._id}`);
    } catch (error) {
      console.error("Viewed error:", error);
    }
  };

  const handleConfirmClone = async (clonedData) => {
    try {
      const response = await apiClient.post("feedback-templates", clonedData);

      if (response.data.success) {
        toast.success("Report template cloned successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to clone report");
      }
    } catch (error) {
      console.error("Clone error:", error);
      toast.error("Something went wrong while cloning");
    }
  };

  const handleArchive = async (report) => {
    if (!confirm(`Are you sure you want to archive "${report.reportName}"?`)) {
      return;
    }

    try {
      const response = await apiClient.put(`feedback-templates/${report._id}`, {
        status: "archived",
        archivedAt: new Date().toISOString(),
      });

      if (response.data.success) {
        toast.success("Report template archived successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to archive report");
      }
    } catch (error) {
      console.error("Archive error:", error);
      toast.error("Something went wrong while archiving");
    }
  };

  const handlePause = async (report) => {
    try {
      const response = await apiClient.put(`report-templates/${report._id}`, {
        status: "paused",
      });

      if (response.data.success) {
        toast.success("Report template paused successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to pause report");
      }
    } catch (error) {
      console.error("Pause error:", error);
      toast.error("Something went wrong while pausing");
    }
  };

  const handleActivate = async (report) => {
    try {
      const response = await apiClient.put(`report-templates/${report._id}`, {
        status: "active",
        publishedAt: new Date().toISOString(),
      });

      if (response.data.success) {
        toast.success("Report template activated successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to activate report");
      }
    } catch (error) {
      console.error("Activate error:", error);
      toast.error("Something went wrong while activating");
    }
  };

  return (
    <ListLayout
      title="Feedback Submitted"
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-3 items-center">
          <InputField
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="sm"
          />
          <Button
            size="sm"
            variant={showFilters ? "solid" : "bordered"}
            color={hasActiveFilters ? "primary" : "default"}
            onClick={() => setShowFilters(!showFilters)}
            startContent={<Filter className="w-4 h-4" />}>
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </Button>

          <Select
            placeholder="Select"
            selectedKeys={[pageSize.toString()]}
            onChange={(e) => handlePageSizeChange(e.target.value)}
            size="sm"
            className="w-32 cursor-pointer"
            classNames={{
              trigger:
                "rounded-lg cursor-pointer border border-gray-300 bg-white h-[32px] hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
              value: "text-gray-700 text-sm",
              listbox: "rounded-lg shadow-md text-gray-800",
              item: "text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md px-2 py-1",
            }}>
            {["5", "10", "25", "50"].map((val) => (
              <SelectItem key={val} value={val}>
                {val}
              </SelectItem>
            ))}
          </Select>

          {canCreate && (
            <motion.a>
              <Tooltip content="Create Feedback Template" position="top">
                <IconButton size="sm">
                  <span
                    onClick={() =>
                      router.push("/feedbacks/feedback-template/add")
                    }>
                    <Plus />
                  </span>
                </IconButton>
              </Tooltip>
            </motion.a>
          )}
        </div>
      }>
      <div className="space-y-4">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="relative overflow-hidden rounded-xl cursor-pointer bg-white p-5 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Total Feedbacks
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsLoading ? "..." : stats.totalFeedbacks}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="relative overflow-hidden rounded-xl cursor-pointer bg-white p-5 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Today Submitted
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsLoading ? "..." : stats.totalTodaySubmitted}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="relative overflow-hidden rounded-xl cursor-pointer bg-white p-5 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Today Approved
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsLoading ? "..." : stats.totalTodayApproved}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="relative overflow-hidden rounded-xl cursor-pointer bg-white p-5 shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Today Pending
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {statsLoading ? "..." : stats.totalTodayPending}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-semibold text-gray-800 flex items-center gap-2">
                  <Filter className="w-5 h-5 text-blue-600" />
                  Filter Reports
                </h3>
                {hasActiveFilters && (
                  <Button
                    size="sm"
                    variant="flat"
                    color="danger"
                    onClick={handleClearFilters}
                    startContent={<X className="w-4 h-4" />}>
                    Clear All
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Status Filter */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <Select
                    placeholder="All Statuses"
                    selectedKeys={filters.status ? [filters.status] : []}
                    onChange={(e) =>
                      handleFilterChange("status", e.target.value)
                    }
                    size="sm"
                    className="w-full"
                    classNames={{
                      trigger:
                        "h-10 bg-white border-gray-300 text-sm shadow-sm  border border-gray-300 hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                    }}>
                    <SelectItem key="draft" value="draft">
                      Draft
                    </SelectItem>
                    <SelectItem key="submitted" value="submitted">
                      Submitted
                    </SelectItem>
                    <SelectItem key="approved" value="approved">
                      Approved
                    </SelectItem>
                    <SelectItem key="rejected" value="rejected">
                      Rejected
                    </SelectItem>
                    <SelectItem key="reviewed" value="reviewed">
                      Reviewed
                    </SelectItem>
                  </Select>
                </div>

                {/* Employee Filter */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    Employee
                  </label>
                  <SearchableEmployeeSelect
                    value={selectedEmployee?._id || filters.respondentId || ""}
                    selectedEmployee={selectedEmployee}
                    onSelectionChange={(empNo, employee) => {
                      setSelectedEmployee(employee);
                      handleFilterChange("respondentId", employee?._id || "");
                    }}
                    placeholder="select employee"
                    className="w-full"
                  />
                </div>
                {/* Template Filter */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    Report Template
                  </label>
                  <Select
                    placeholder="All Templates"
                    selectedKeys={
                      filters.templateId ? [filters.templateId] : []
                    }
                    onChange={(e) =>
                      handleFilterChange("templateId", e.target.value)
                    }
                    size="sm"
                    className="w-full"
                    classNames={{
                      trigger:
                        "h-10 bg-white border-gray-300 text-sm shadow-sm  border border-gray-300 hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                    }}>
                    {templates.map((template) => (
                      <SelectItem key={template._id} value={template._id}>
                        {template.reportName}
                      </SelectItem>
                    ))}
                  </Select>
                </div>

                {/* Start Date Filter */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={(e) =>
                      handleFilterChange("startDate", e.target.value)
                    }
                    className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg shadow-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* End Date Filter */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={(e) =>
                      handleFilterChange("endDate", e.target.value)
                    }
                    className="w-full h-10 px-3 text-sm border shadow-md border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {/* Company Filter */}
                <div className="space-y-1">
                  <label className="block text-sm font-semibold text-gray-700">
                    Select Company *
                  </label>
                  <div className="flex items-center gap-2">
                    {companiesLoading ? (
                      <span className="text-sm text-gray-500">
                        Loading companies...
                      </span>
                    ) : companies.length === 0 ? (
                      <span className="text-sm text-gray-500">
                        No companies available
                      </span>
                    ) : (
                      companies.map((company) => (
                        <Button
                          key={company._id}
                          size="sm"
                          variant={
                            selectedCompany === company._id
                              ? "solid"
                              : "bordered"
                          }
                          color={
                            selectedCompany === company._id
                              ? "primary"
                              : "default"
                          }
                          startContent={<Building2 className="h-4 w-4" />}
                          onPress={() => {
                            const newSelected =
                              selectedCompany === company._id
                                ? ""
                                : company._id;
                            setSelectedCompany(newSelected);
                            // Optional: Apply filter immediately
                            handleFilterChange("companyId", newSelected); // Only if your API uses companyId
                          }}
                          className="whitespace-nowrap min-w-fit">
                          {company.companyName}
                        </Button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Active Filters Display */}
              {hasActiveFilters && (
                <div className="mt-5 pt-5 border-t border-gray-200">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-medium text-gray-600">
                      Active Filters:
                    </span>
                    {filters.status && (
                      <Chip
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClose={() => handleClearFilter("status")}>
                        Status: {filters.status}
                      </Chip>
                    )}
                    {filters.templateId && (
                      <Chip
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClose={() => handleClearFilter("templateId")}>
                        Template:{" "}
                        {templates.find((t) => t._id === filters.templateId)
                          ?.reportName || "Selected"}
                      </Chip>
                    )}
                    {filters.respondentId && (
                      <Chip
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClose={() => handleClearFilter("respondentId")}>
                        Employee:{" "}
                        {selectedEmployee
                          ? `${selectedEmployee.firstName} ${
                              selectedEmployee.lastName || ""
                            }`
                          : employees.find(
                              (e) => e._id === filters.respondentId
                            )?.firstName || "Selected"}
                      </Chip>
                    )}
                    {filters.startDate && (
                      <Chip
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClose={() => handleClearFilter("startDate")}>
                        From: {filters.startDate}
                      </Chip>
                    )}
                    {filters.endDate && (
                      <Chip
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClose={() => handleClearFilter("endDate")}>
                        To: {filters.endDate}
                      </Chip>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Report Table */}
        <ReportSubmitTable
          query={query}
          loading={loading}
          data={data}
          onView={(feedback) => {
            router.push(`/feedbacks/feedback-submitted/${feedback._id}`);
            handleReviewed(feedback);
          }}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onRespond={handleRespond}
          onClone={handleClone}
          onArchive={handleArchive}
          onPause={handlePause}
          onActivate={handleActivate}
          employees={employees}
        />

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              Showing {(page - 1) * pageSize + 1} to{" "}
              {Math.min(page * pageSize, total)} of {total} results
            </div>
            <Pagination
              total={totalPages}
              page={page}
              onChange={handlePageChange}
              showControls
              showShadow
              color="primary"
              size="sm"
            />
          </div>
        )}

        {/* Empty State */}
        {!loading && data.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <Filter className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600 font-medium">
                {search || hasActiveFilters
                  ? "No report submissions found matching your criteria"
                  : "No report submissions found"}
              </p>
              {(search || hasActiveFilters) && (
                <Button
                  size="sm"
                  color="primary"
                  variant="flat"
                  onClick={() => {
                    setSearch("");
                    handleClearFilters();
                  }}>
                  Clear filters and search
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clone Modal */}
      <CloneModal
        isOpen={cloneModalOpen}
        onClose={() => {
          setCloneModalOpen(false);
          setSelectedTemplate(null);
        }}
        onClone={handleConfirmClone}
        template={selectedTemplate}
      />
    </ListLayout>
  );
};

export default Page;
