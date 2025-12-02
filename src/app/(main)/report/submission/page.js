"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  CheckCircle,
  Calendar,
  Clock,
  Check,
  X,
  CalendarDays,
  Filter,
  Building2,
  Edit,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Card,
  CardBody,
  Divider,
  Input,
  Select,
  SelectItem,
  Textarea,
  Radio,
  RadioGroup,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Tabs,
  Tab,
  Avatar,
  Tooltip,
} from "@heroui/react";
import { useAuth } from "@/lib/useAuth";
import { ListLayout } from "@/components/layouts";
import { PrimaryButton, SecButton } from "@/components/ui";
import { useReportsDueToday } from "@/hooks/useReportAssignments";
import { getColorFromName } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { useCompanyContext } from "@/providers/CompanyProvider";

const ReportSubmissionPage = () => {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  // Filter states for submitted reports
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    status: "",
    companyId: "",
    templateId: "",
    startDate: "",
    endDate: "",
    dayOfWeek: "",
  });
  const [companies, setCompanies] = useState([]);
  const [templates, setTemplates] = useState([]);

  // Helper function to check if there's a draft report for today
  const getTodaysDraftReport = (assignment) => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const todayDayOfWeek = today.getDay();

    return submittedReports.find((report) => {
      const assignmentMatch =
        report.assignmentId?._id === assignment._id ||
        report.assignmentId === assignment._id;
      const dateMatch = report.dateOfResponse === todayStr;
      const dayMatch = report.dayOfWeek === todayDayOfWeek;
      const isDraft = report.status === "draft";

      return assignmentMatch && dateMatch && dayMatch && isDraft;
    });
  };

  const getWeeklySubmissionStatus = (assignment) => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dayOfWeek = date.getDay();

      const isRequired = assignment.daysOfWeek?.includes(dayOfWeek);

      const submittedReport = submittedReports.find((report) => {
        const reportDateStr = date.toISOString().split("T")[0];
        const assignmentMatch =
          report.assignmentId?._id === assignment._id ||
          report.assignmentId === assignment._id;
        const dateMatch = report.dateOfResponse === reportDateStr;
        const dayMatch = report.dayOfWeek === dayOfWeek;

        return assignmentMatch && dateMatch && dayMatch;
      });

      const isSubmitted = submittedReport && submittedReport.status !== "draft";
      const hasDraft = submittedReport && submittedReport.status === "draft";
      const isToday = date.toDateString() === today.toDateString();

      days.push({
        date,
        dayName: dayNames[dayOfWeek],
        dayOfWeek,
        isRequired,
        isSubmitted,
        hasDraft,
        isToday,
        isPast: date < today && !isToday,
        dateStr: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        reportId: submittedReport?._id,
      });
    }

    return days;
  };

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [responses, setResponses] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReports, setSubmittedReports] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const { currentCompany } = useCompanyContext();
  const {
    loading: isLoading,
    error,
    refetch,
    hasDueToday,
    assignments,
    summary,
  } = useReportsDueToday(user?.id);
  console.log(assignments, "assignments");
  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Clear all filters
  const handleClearFilters = () => {
    setFilters({
      status: "",
      companyId: "",
      templateId: "",
      startDate: "",
      endDate: "",
      dayOfWeek: "",
    });
  };

  // Clear individual filter
  const handleClearFilter = (key) => {
    setFilters((prev) => ({
      ...prev,
      [key]: "",
    }));
  };

  // Check if any filter is active
  const hasActiveFilters = Object.values(filters).some((value) => value !== "");
  const activeFilterCount = Object.values(filters).filter((v) => v).length;

  // Fetch companies for filter
  const fetchCompanies = async () => {
    try {
      const response = await fetch("/api/companies?limit=100");
      if (response.ok) {
        const data = await response.json();
        setCompanies(data.result || []);
      }
    } catch (error) {
      console.error("Error fetching companies:", error);
    }
  };

  // Fetch templates for filter
  const fetchTemplates = async () => {
    try {
      const response = await fetch(
        "/api/report-templates?status=active&limit=100"
      );
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.result || []);
      }
    } catch (error) {
      console.error("Error fetching templates:", error);
    }
  };

  // Fetch submitted reports with filters
  const fetchSubmittedReports = async () => {
    if (!user?.id) return;

    try {
      const params = new URLSearchParams({
        respondentId: user.id,
      });

      // Add filters
      if (filters.status) params.append("status", filters.status);
      if (filters.companyId) params.append("companyId", filters.companyId);
      if (filters.templateId) params.append("templateId", filters.templateId);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.dayOfWeek) params.append("dayOfWeek", filters.dayOfWeek);

      const response = await fetch(
        `/api/report-responses?${params.toString()}`
      );
      if (response.ok) {
        const data = await response.json();
        setSubmittedReports(data.result || []);
      }
    } catch (error) {
      setSubmittedReports([]);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchCompanies();
    fetchTemplates();
  }, []);

  // Fetch submitted reports when user or filters change
  useEffect(() => {
    if (user?.id) {
      fetchSubmittedReports();
    }
  }, [user?.id, filters]);

  const handleSubmitReport = (assignment, date = new Date()) => {
    const dateParam = date.toISOString().split("T")[0];
    router.push(`/report/submission/${assignment._id}?date=${dateParam}`);
  };

  const handleDayClick = (assignment, day) => {
    if (day.isRequired && (day.isToday || day.isPast || day.hasDraft)) {
      if (day.isSubmitted) {
        toast.info(`Report already submitted for ${day.dateStr}`);
        return;
      }

      setSelectedDate(day.date);
      setSelectedAssignment(assignment);

      if (day.hasDraft) {
        toast.info(
          `You have a draft report for ${day.dateStr}. Click "Update Report" to continue editing.`
        );
      } else if (day.isPast) {
        toast.warning(`Past or future day reports cannot be submitted.`);
      } else {
        toast.success(
          `You can submit today's report. Click "Fill Report" to proceed.`
        );
      }
    }
  };

  const templateOptions = React.useMemo(() => {
    const map = new Map();
    assignments.forEach((assignment) => {
      const templateId =
        assignment.reportTemplate?._id || assignment.reportTemplate;
      const templateName =
        assignment.reportTemplate?.reportName ||
        assignment.template?.reportName ||
        "Untitled Report";

      if (templateId && !map.has(templateId)) {
        map.set(templateId, {
          _id: templateId,
          reportName: templateName,
        });
      }
    });
    return Array.from(map.values());
  }, [assignments]);
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedAssignment(null);
    setSelectedDate(new Date());
    setResponses({});
  };

  const handleResponseChange = (questionId, value) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const handleSubmit = async () => {
    if (!selectedAssignment) return;

    try {
      setIsSubmitting(true);

      const submissionDate = new Date(selectedDate);
      if (selectedDate.toDateString() !== new Date().toDateString()) {
        submissionDate.setHours(23, 59, 59, 999);
      }

      const responseData = {
        assignmentId: selectedAssignment._id,
        content: responses,
        submittedAt: submissionDate.toISOString(),
        submissionDate: selectedDate.toISOString(),
      };

      const response = await fetch("/api/report-responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(responseData),
      });

      if (response.ok) {
        toast.success("Report submitted successfully!");
        handleCloseModal();
        refetch();
        fetchSubmittedReports();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to submit report");
      }
    } catch (error) {
      toast.error(error.message || "Failed to submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestionInput = (question) => {
    const currentValue = responses[question._id] || "";

    if (["text", "short_text", "shorttext", "short"].includes(question.type)) {
      return (
        <Input
          placeholder={question.placeholder || "Enter your answer"}
          value={currentValue}
          onChange={(e) => handleResponseChange(question._id, e.target.value)}
          aria-label={question.title}
          maxLength={question.validation?.maxLength}
        />
      );
    }

    if (
      ["textarea", "long_text", "longtext", "paragraph"].includes(question.type)
    ) {
      return (
        <Textarea
          placeholder={question.placeholder || "Enter your answer"}
          value={currentValue}
          onChange={(e) => handleResponseChange(question._id, e.target.value)}
          minRows={4}
          aria-label={question.title}
          maxLength={question.validation?.maxLength}
        />
      );
    }

    if (["select", "dropdown"].includes(question.type)) {
      return (
        <Select
          placeholder="Choose an option"
          selectedKeys={currentValue ? [currentValue] : []}
          onSelectionChange={(keys) => {
            const value = Array.from(keys)[0];
            handleResponseChange(question._id, value);
          }}
          variant="bordered"
          aria-label={question.title}
        >
          {question.options?.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
      );
    }

    if (question.type === "radio") {
      return (
        <RadioGroup
          value={currentValue || ""}
          onValueChange={(value) => handleResponseChange(question._id, value)}
          color="primary"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options?.map((option) => (
              <Radio key={option.value} value={option.value} size="sm">
                {option.label}
              </Radio>
            ))}
          </div>
        </RadioGroup>
      );
    }

    if (question.type === "number") {
      return (
        <Input
          type="number"
          placeholder={question.placeholder || "Enter a number"}
          value={currentValue}
          onChange={(e) => handleResponseChange(question._id, e.target.value)}
          min={question.validation?.min}
          max={question.validation?.max}
          step={question.validation?.step}
          aria-label={question.title}
        />
      );
    }

    return (
      <Input
        placeholder={question.placeholder || "Enter your answer"}
        value={currentValue}
        onChange={(e) => handleResponseChange(question._id, e.target.value)}
        aria-label={question.title}
      />
    );
  };

  if (authLoading || isLoading) {
    return (
      <ListLayout title="Report Submissions" showBack={true} showHome={true}>
        <div className="flex justify-center items-center h-64">
          <div className="animate-pulse">
            {authLoading ? "Loading user..." : "Loading assignments..."}
          </div>
        </div>
      </ListLayout>
    );
  }

  return (
    <ListLayout
      title="Report Submissions"
      showBack={true}
      showHome={true}
      actions={
        activeTab === "pending" ? (
          <Button
            size="sm"
            variant={showFilters ? "solid" : "bordered"}
            color={hasActiveFilters ? "primary" : "default"}
            onClick={() => setShowFilters(!showFilters)}
            startContent={<Filter className="w-4 h-4" />}
          >
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </Button>
        ) : null
      }
    >
      <div className="max-w-6xl mx-auto">
        {hasDueToday && summary && (
          <Card className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-l-blue-500">
            <CardBody className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Today&apos;s Reports
                  </h3>
                  <p className="text-sm text-gray-600">
                    You have {summary.totalDue} report
                    {summary.totalDue !== 1 ? "s" : ""} due today
                    {summary.pastDue > 0 && (
                      <span className="text-red-600 font-medium">
                        {" "}
                        ({summary.pastDue} overdue)
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {summary.pastDue > 0 && (
                    <Chip color="danger" size="sm" variant="flat">
                      {summary.pastDue} Overdue
                    </Chip>
                  )}
                  {summary.upcoming > 0 && (
                    <Chip color="warning" size="sm" variant="flat">
                      {summary.upcoming} Pending
                    </Chip>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        <Tabs
          selectedKey={activeTab}
          onSelectionChange={setActiveTab}
          color="primary"
          variant="underlined"
        >
          <Tab key="pending" title={`Pending Reports (${assignments.length})`}>
            {/* Filter Section */}
            <div className="flex items-center justify-between">
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="flat"
                  color="danger"
                  onClick={handleClearFilters}
                  startContent={<X className="w-4 h-4" />}
                >
                  Clear All
                </Button>
              )}
            </div>
            {/* Filter Panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 rounded-xl p-6 shadow-sm"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                        classNames={{
                          trigger: "h-10 bg-white",
                        }}
                      >
                        <SelectItem key="draft">Draft</SelectItem>
                        <SelectItem key="submitted">Submitted</SelectItem>
                        <SelectItem key="approved">Approved</SelectItem>
                        <SelectItem key="rejected">Rejected</SelectItem>
                        <SelectItem key="reviewed">Reviewed</SelectItem>
                      </Select>
                    </div>

                    {/* Company Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        Company
                      </label>
                      <Select
                        placeholder="All Companies"
                        selectedKeys={
                          filters.companyId ? [filters.companyId] : []
                        }
                        onChange={(e) =>
                          handleFilterChange("companyId", e.target.value)
                        }
                        size="sm"
                        classNames={{
                          trigger: "h-10 bg-white",
                        }}
                      >
                        {companies.map((company) => (
                          <SelectItem key={company._id} value={company._id}>
                            {company.name}
                          </SelectItem>
                        ))}
                      </Select>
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
                        onSelectionChange={(keys) => {
                          const value = Array.from(keys)[0] || "";
                          handleFilterChange("templateId", value);
                        }}
                        size="sm"
                        classNames={{ trigger: "h-10 bg-white" }}
                      >
                        {templateOptions.map((template) => (
                          <SelectItem key={template._id} value={template._id}>
                            {template.reportName}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>

                    {/* Day of Week Filter */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-2">
                        Day of Week
                      </label>
                      <Select
                        placeholder="All Days"
                        selectedKeys={
                          filters.dayOfWeek ? [filters.dayOfWeek] : []
                        }
                        onChange={(e) =>
                          handleFilterChange("dayOfWeek", e.target.value)
                        }
                        size="sm"
                        classNames={{
                          trigger: "h-10 bg-white",
                        }}
                      >
                        <SelectItem key="0">Sunday</SelectItem>
                        <SelectItem key="1">Monday</SelectItem>
                        <SelectItem key="2">Tuesday</SelectItem>
                        <SelectItem key="3">Wednesday</SelectItem>
                        <SelectItem key="4">Thursday</SelectItem>
                        <SelectItem key="5">Friday</SelectItem>
                        <SelectItem key="6">Saturday</SelectItem>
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
                        className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                        className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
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
                            onClose={() => handleClearFilter("status")}
                          >
                            Status: {filters.status}
                          </Chip>
                        )}
                        {filters.companyId && (
                          <Chip
                            size="sm"
                            color="primary"
                            variant="flat"
                            onClose={() => handleClearFilter("companyId")}
                          >
                            Company:{" "}
                            {companies.find((c) => c._id === filters.companyId)
                              ?.name || "Selected"}
                          </Chip>
                        )}
                        {filters.templateId && (
                          <Chip
                            size="sm"
                            color="primary"
                            variant="flat"
                            onClose={() => handleClearFilter("templateId")}
                          >
                            Template:{" "}
                            {templates.find((t) => t._id === filters.templateId)
                              ?.reportName || "Selected"}
                          </Chip>
                        )}
                        {filters.dayOfWeek && (
                          <Chip
                            size="sm"
                            color="primary"
                            variant="flat"
                            onClose={() => handleClearFilter("dayOfWeek")}
                          >
                            Day:{" "}
                            {
                              ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
                                parseInt(filters.dayOfWeek)
                              ]
                            }
                          </Chip>
                        )}
                        {filters.startDate && (
                          <Chip
                            size="sm"
                            color="primary"
                            variant="flat"
                            onClose={() => handleClearFilter("startDate")}
                          >
                            From: {filters.startDate}
                          </Chip>
                        )}
                        {filters.endDate && (
                          <Chip
                            size="sm"
                            color="primary"
                            variant="flat"
                            onClose={() => handleClearFilter("endDate")}
                          >
                            To: {filters.endDate}
                          </Chip>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {/* Pending reports content remains the same */}
            <div className="mt-2">
              {assignments.length === 0 ? (
                <Card className="p-8 text-center bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200">
                  <CardBody>
                    <div className="flex justify-center mb-4">
                      <div className="bg-green-100 p-4 rounded-full">
                        <CheckCircle size={48} className="text-green-500" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-green-800 mb-2">
                      All Caught Up! 🎉
                    </h3>
                    <p className="text-green-600 mb-4">
                      You don&apos;t have any reports due today.
                    </p>
                  </CardBody>
                </Card>
              ) : (
                <div className="grid gap-6 grid-cols-1">
                  {assignments.map((assignment) => {
                    const weeklyStatus = getWeeklySubmissionStatus(assignment);
                    return (
                      <Card
                        key={assignment._id}
                        className="w-full hover:shadow-lg transition-shadow border-l-4 border-l-blue-500"
                      >
                        <CardBody className="p-6">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start">
                                <div>
                                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                    {assignment.reportTemplate?.reportName ||
                                      assignment.template?.reportName ||
                                      "Untitled Report"}
                                  </h3>
                                  <p className="text-sm text-gray-500">
                                    {assignment.reportTemplate?.description ||
                                      assignment.template?.description ||
                                      "No description available"}
                                  </p>
                                  {/* Company Badge */}
                                  <div className="flex items-center gap-2 mt-2">
                                    <Building2 className="w-4 h-4 text-gray-500" />
                                    <Chip
                                      size="sm"
                                      variant="flat"
                                      color="default"
                                    >
                                      {currentCompany?.companyName ||
                                        "No company selected"}
                                    </Chip>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 ml-4">
                                  <Chip
                                    size="sm"
                                    color={
                                      assignment.isPastDue
                                        ? "danger"
                                        : "warning"
                                    }
                                    variant="flat"
                                    startContent={<Clock className="w-3 h-3" />}
                                  >
                                    {assignment.isPastDue
                                      ? "Overdue"
                                      : "Due Today"}
                                  </Chip>
                                </div>
                              </div>
                              <div className="flex flex-col justify-end items-end gap-2 ml-4">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-4">
                                    <div className="flex items-center">
                                      <span className="text-gray-500">
                                        Due Time:
                                      </span>
                                      <span className="font-medium">
                                        {assignment.formattedDueTime ||
                                          assignment.dueTime ||
                                          "17:00"}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <div>
                                      {assignment.timeUntilDue && (
                                        <div className="flex items-center">
                                          <span className="text-gray-500">
                                            Time Left:
                                          </span>
                                          <span className="font-medium text-orange-600">
                                            {assignment.timeUntilDue}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      <span className="text-gray-500">
                                        Priority:
                                      </span>
                                      <Chip
                                        size="sm"
                                        color="default"
                                        variant="flat"
                                      >
                                        {assignment.priority || "Medium"}
                                      </Chip>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center -space-x-2">
                                  <span className="text-blue-500 pr-3">
                                    Reporting To:
                                  </span>
                                  {assignment?.reportingTo &&
                                  assignment.reportingTo?.length > 0 ? (
                                    assignment?.reportingTo?.map((user) => (
                                      <Tooltip
                                        key={user.userId}
                                        content={`${user.firstName} ${
                                          user.lastName || ""
                                        }`.trim()}
                                        placement="top"
                                        showArrow
                                      >
                                        <div className="flex items-center cursor-pointer gap-2 px-2 py-1 mx-1 bg-gray-100 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
                                          <Avatar
                                            size="sm"
                                            className="border-2 border-white hover:z-10 cursor-pointer transition-transform hover:scale-110"
                                            style={{
                                              backgroundColor: getColorFromName(
                                                user.firstName
                                              ),
                                              color: "white",
                                            }}
                                          >
                                            {user.firstName
                                              ?.charAt(0)
                                              ?.toUpperCase() || "?"}
                                          </Avatar>

                                          <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
                                            {user.firstName}
                                            {user.lastName || ""}
                                          </span>
                                        </div>
                                      </Tooltip>
                                    ))
                                  ) : (
                                    <span className="text-gray-500">
                                      No Reporting To
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center gap-2 mb-3">
                                <CalendarDays className="w-4 h-4 text-gray-600" />
                                <span className="text-sm font-medium text-gray-700">
                                  Weekly Schedule
                                </span>
                              </div>
                              <div className="grid grid-cols-7 gap-2">
                                {weeklyStatus.map((day, index) => {
                                  const isClickable =
                                    day.isRequired &&
                                    (day.isToday ||
                                      day.isPast ||
                                      day.hasDraft) &&
                                    !day.isSubmitted;
                                  const isSelected =
                                    selectedAssignment &&
                                    selectedAssignment._id === assignment._id &&
                                    selectedDate.toDateString() ===
                                      day.date.toDateString();
                                  return (
                                    <div
                                      key={index}
                                      onClick={() =>
                                        isClickable &&
                                        handleDayClick(assignment, day)
                                      }
                                      className={`
                                        relative p-2 rounded-lg text-center text-xs transition-all duration-200
                                        ${
                                          isClickable || day.hasDraft
                                            ? "cursor-pointer hover:scale-105 hover:shadow-md"
                                            : "cursor-default"
                                        }
                                        ${
                                          isSelected
                                            ? "bg-purple-500 text-white shadow-lg ring-2 ring-purple-300"
                                            : day.isToday
                                            ? day.hasDraft
                                              ? "bg-orange-500 text-white shadow-md"
                                              : "bg-blue-500 text-white shadow-md"
                                            : day.isRequired
                                            ? day.isSubmitted
                                              ? "bg-green-100 text-green-800 border border-green-200"
                                              : day.hasDraft
                                              ? "bg-orange-100 text-orange-800 border border-orange-200 hover:bg-orange-200"
                                              : day.isPast
                                              ? "bg-red-100 text-red-800 border border-red-200 hover:bg-red-200"
                                              : "bg-yellow-100 text-yellow-800 border border-yellow-200 hover:bg-yellow-200"
                                            : "bg-gray-100 text-gray-500"
                                        }
                                      `}
                                    >
                                      <div className="font-medium">
                                        {day.dayName}
                                      </div>
                                      <div className="text-xs opacity-75">
                                        {day.dateStr}
                                      </div>
                                      {day.isRequired && (
                                        <div className="absolute -top-1 -right-1">
                                          {day.isSubmitted ? (
                                            <div className="bg-green-500 rounded-full p-0.5">
                                              <Check className="w-2 h-2 text-white" />
                                            </div>
                                          ) : day.hasDraft ? (
                                            <div className="bg-orange-500 rounded-full p-0.5">
                                              <Edit className="w-2 h-2 text-white" />
                                            </div>
                                          ) : day.isPast ? (
                                            <div className="bg-red-500 rounded-full p-0.5">
                                              <X className="w-2 h-2 text-white" />
                                            </div>
                                          ) : day.isToday ? (
                                            <div className="bg-blue-500 rounded-full p-0.5">
                                              <Clock className="w-2 h-2 text-white" />
                                            </div>
                                          ) : null}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap gap-3 mt-3 text-xs">
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Submitted
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Draft (Click to update)
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Missed (Click to select)
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Today (Click to select)
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Selected Date
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                                  <span className="text-gray-600">
                                    Not Required
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-3">
                              {(() => {
                                const targetAssignment =
                                  selectedAssignment &&
                                  selectedAssignment._id === assignment._id
                                    ? selectedAssignment
                                    : assignment;
                                const targetDate =
                                  selectedAssignment &&
                                  selectedAssignment._id === assignment._id
                                    ? selectedDate
                                    : new Date();
                                const isCurrentDate =
                                  targetDate.toDateString() ===
                                  new Date().toDateString();

                                // Check if there's a draft report for today
                                const todaysDraft =
                                  getTodaysDraftReport(assignment);
                                const weeklyStatus =
                                  getWeeklySubmissionStatus(assignment);
                                const todayStatus = weeklyStatus.find(
                                  (day) => day.isToday
                                );

                                // Determine button text and action
                                let buttonText = "Fill Report";
                                let buttonIcon = <Send className="w-4 h-4" />;
                                let buttonColor = "primary";

                                if (todaysDraft && isCurrentDate) {
                                  buttonText = "Update Report";
                                  buttonIcon = <Edit className="w-4 h-4" />;
                                  buttonColor = "warning";
                                } else if (
                                  selectedAssignment &&
                                  selectedAssignment._id === assignment._id
                                ) {
                                  buttonText = `Fill Report (${selectedDate.toLocaleDateString(
                                    "en-US",
                                    { month: "short", day: "numeric" }
                                  )})`;
                                }

                                return (
                                  <PrimaryButton
                                    className="flex-1"
                                    isDisabled={!isCurrentDate}
                                    onPress={() => {
                                      if (todaysDraft && isCurrentDate) {
                                        // Navigate to edit the draft report
                                        router.push(
                                          `/report/submission/${
                                            assignment._id
                                          }?date=${
                                            new Date()
                                              .toISOString()
                                              .split("T")[0]
                                          }&reportId=${todaysDraft._id}`
                                        );
                                      } else {
                                        handleSubmitReport(
                                          targetAssignment,
                                          targetDate
                                        );
                                      }
                                    }}
                                    startContent={buttonIcon}
                                    color={buttonColor}
                                  >
                                    {buttonText}
                                  </PrimaryButton>
                                );
                              })()}
                              <Button
                                variant="flat"
                                size="md"
                                startContent={<Calendar className="w-4 h-4" />}
                                onPress={() => {
                                  router.push(
                                    `/report/view/${
                                      assignment.reportTemplate?._id ||
                                      assignment.reportTemplate
                                    }`
                                  );
                                }}
                              >
                                View Report
                              </Button>
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </Tab>

          <Tab
            key="submitted"
            title={`Submitted Reports (${submittedReports.length})`}
          >
            <div className="mt-4 space-y-4">
              {/* Filter Section */}
              <div className="flex items-center justify-between">
                <Button
                  size="sm"
                  variant={showFilters ? "solid" : "bordered"}
                  color={hasActiveFilters ? "primary" : "default"}
                  onClick={() => setShowFilters(!showFilters)}
                  startContent={<Filter className="w-4 h-4" />}
                >
                  Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
                </Button>

                {hasActiveFilters && (
                  <Button
                    size="sm"
                    variant="flat"
                    color="danger"
                    onClick={handleClearFilters}
                    startContent={<X className="w-4 h-4" />}
                  >
                    Clear All
                  </Button>
                )}
              </div>

              {/* Filter Panel */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 rounded-xl p-6 shadow-sm"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                          classNames={{
                            trigger: "h-10 bg-white",
                          }}
                        >
                          <SelectItem key="draft">Draft</SelectItem>
                          <SelectItem key="submitted">Submitted</SelectItem>
                          <SelectItem key="approved">Approved</SelectItem>
                          <SelectItem key="rejected">Rejected</SelectItem>
                          <SelectItem key="reviewed">Reviewed</SelectItem>
                        </Select>
                      </div>

                      {/* Company Filter */}
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-2">
                          Company
                        </label>
                        <Select
                          placeholder="All Companies"
                          selectedKeys={
                            filters.companyId ? [filters.companyId] : []
                          }
                          onChange={(e) =>
                            handleFilterChange("companyId", e.target.value)
                          }
                          size="sm"
                          classNames={{
                            trigger: "h-10 bg-white",
                          }}
                        >
                          {companies.map((company) => (
                            <SelectItem key={company._id} value={company._id}>
                              {company.name}
                            </SelectItem>
                          ))}
                        </Select>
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
                          classNames={{
                            trigger: "h-10 bg-white",
                          }}
                        >
                          {templates.map((template) => (
                            <SelectItem key={template._id} value={template._id}>
                              {template.reportName}
                            </SelectItem>
                          ))}
                        </Select>
                      </div>

                      {/* Day of Week Filter */}
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-2">
                          Day of Week
                        </label>
                        <Select
                          placeholder="All Days"
                          selectedKeys={
                            filters.dayOfWeek ? [filters.dayOfWeek] : []
                          }
                          onChange={(e) =>
                            handleFilterChange("dayOfWeek", e.target.value)
                          }
                          size="sm"
                          classNames={{
                            trigger: "h-10 bg-white",
                          }}
                        >
                          <SelectItem key="0">Sunday</SelectItem>
                          <SelectItem key="1">Monday</SelectItem>
                          <SelectItem key="2">Tuesday</SelectItem>
                          <SelectItem key="3">Wednesday</SelectItem>
                          <SelectItem key="4">Thursday</SelectItem>
                          <SelectItem key="5">Friday</SelectItem>
                          <SelectItem key="6">Saturday</SelectItem>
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
                          className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                          className="w-full h-10 px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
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
                              onClose={() => handleClearFilter("status")}
                            >
                              Status: {filters.status}
                            </Chip>
                          )}
                          {filters.companyId && (
                            <Chip
                              size="sm"
                              color="primary"
                              variant="flat"
                              onClose={() => handleClearFilter("companyId")}
                            >
                              Company:{" "}
                              {companies.find(
                                (c) => c._id === filters.companyId
                              )?.name || "Selected"}
                            </Chip>
                          )}
                          {filters.templateId && (
                            <Chip
                              size="sm"
                              color="primary"
                              variant="flat"
                              onClose={() => handleClearFilter("templateId")}
                            >
                              Template:{" "}
                              {templates.find(
                                (t) => t._id === filters.templateId
                              )?.reportName || "Selected"}
                            </Chip>
                          )}
                          {filters.dayOfWeek && (
                            <Chip
                              size="sm"
                              color="primary"
                              variant="flat"
                              onClose={() => handleClearFilter("dayOfWeek")}
                            >
                              Day:{" "}
                              {
                                [
                                  "Sun",
                                  "Mon",
                                  "Tue",
                                  "Wed",
                                  "Thu",
                                  "Fri",
                                  "Sat",
                                ][parseInt(filters.dayOfWeek)]
                              }
                            </Chip>
                          )}
                          {filters.startDate && (
                            <Chip
                              size="sm"
                              color="primary"
                              variant="flat"
                              onClose={() => handleClearFilter("startDate")}
                            >
                              From: {filters.startDate}
                            </Chip>
                          )}
                          {filters.endDate && (
                            <Chip
                              size="sm"
                              color="primary"
                              variant="flat"
                              onClose={() => handleClearFilter("endDate")}
                            >
                              To: {filters.endDate}
                            </Chip>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submitted Reports List */}
              {submittedReports.length === 0 ? (
                <Card className="p-8 text-center">
                  <CardBody>
                    <CheckCircle
                      size={48}
                      className="mx-auto mb-4 text-gray-400"
                    />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      No Submitted Reports
                    </h3>
                    <p className="text-gray-500">
                      {hasActiveFilters
                        ? "No reports found matching your filters"
                        : "You haven't submitted any reports yet."}
                    </p>
                    {hasActiveFilters && (
                      <Button
                        size="sm"
                        color="primary"
                        variant="flat"
                        onClick={handleClearFilters}
                        className="mt-4"
                      >
                        Clear Filters
                      </Button>
                    )}
                  </CardBody>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {submittedReports.map((report) => (
                    <Card
                      key={report._id}
                      className="hover:shadow-lg transition-shadow"
                    >
                      <CardBody className="p-6">
                        <div className="space-y-4">
                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {report.templateId?.reportName ||
                                  report.templateName ||
                                  "Untitled Report"}
                              </h3>
                              {report.comments &&
                                report.comments.length > 0 && (
                                  <Chip
                                    size="sm"
                                    color="primary"
                                    variant="flat"
                                    className="ml-2"
                                  >
                                    {report.comments.length} Comment
                                    {report.comments.length !== 1 ? "s" : ""}
                                  </Chip>
                                )}
                            </div>

                            {/* Company Display */}
                            {report.companyId && (
                              <div className="flex items-center gap-2 mt-2">
                                <Building2 className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600">
                                  {report.companyId?.name || "Unknown Company"}
                                </span>
                              </div>
                            )}

                            <p className="text-sm text-gray-500 mt-1">
                              Submitted on{" "}
                              {new Date(
                                report.submittedAt
                              ).toLocaleDateString()}
                            </p>

                            {/* Day of Week Display */}
                            {report.dayOfWeek !== undefined && (
                              <p className="text-sm text-gray-500">
                                Day:{" "}
                                {
                                  [
                                    "Sunday",
                                    "Monday",
                                    "Tuesday",
                                    "Wednesday",
                                    "Thursday",
                                    "Friday",
                                    "Saturday",
                                  ][report.dayOfWeek]
                                }
                              </p>
                            )}
                          </div>

                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-500">Status:</span>
                              <Chip
                                size="sm"
                                color={
                                  report.status === "approved"
                                    ? "success"
                                    : report.status === "rejected"
                                    ? "danger"
                                    : report.status === "reviewed"
                                    ? "primary"
                                    : "default"
                                }
                                variant="flat"
                              >
                                {report.status || "Submitted"}
                              </Chip>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500">
                                Submitted At:
                              </span>
                              <span className="font-medium">
                                {new Date(report.submittedAt).toLocaleString()}
                              </span>
                            </div>

                            {report.reportingTo &&
                              report.reportingTo.length > 0 && (
                                <div className="space-y-2">
                                  <span className="text-gray-500">
                                    Reporting To:
                                  </span>
                                  <div className="flex flex-wrap gap-2">
                                    {report.reportingTo.map((user) => (
                                      <div
                                        key={user.userId}
                                        className="flex items-center gap-2 px-2 py-1 bg-gray-100 rounded-lg border border-gray-200 relative"
                                      >
                                        <Avatar
                                          size="sm"
                                          className="border-2 border-white"
                                          style={{
                                            backgroundColor: getColorFromName(
                                              user.firstName
                                            ),
                                            color: "white",
                                          }}
                                        >
                                          {user.firstName
                                            ?.charAt(0)
                                            ?.toUpperCase() || "?"}
                                        </Avatar>
                                        <span className="text-xs font-medium text-gray-700">
                                          {user.firstName} {user.lastName || ""}
                                        </span>

                                        {user.status === "reviewed" && (
                                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border-2 border-white">
                                            <Check className="w-2 h-2 text-white" />
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                          </div>

                          <Divider />

                          <div className="flex gap-2">
                            <SecButton
                              className="flex-1"
                              onPress={() =>
                                router.push(
                                  `/report/submission/view/${
                                    report?._id || report.templateId
                                  }`
                                )
                              }
                            >
                              View
                            </SecButton>
                          </div>
                        </div>
                      </CardBody>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </Tab>
        </Tabs>

        {/* Submit Report Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          size="3xl"
          scrollBehavior="inside"
        >
          <ModalContent>
            <ModalHeader>
              <div className="flex flex-col">
                <span>
                  Submit Report:{" "}
                  {selectedAssignment?.reportTemplate?.reportName ||
                    selectedAssignment?.template?.reportName}
                </span>
                {selectedDate && (
                  <span className="text-sm text-gray-500 font-normal">
                    For:{" "}
                    {selectedDate.toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                    {selectedDate.toDateString() !==
                      new Date().toDateString() && (
                      <Chip
                        size="sm"
                        color="warning"
                        variant="flat"
                        className="ml-2"
                      >
                        Previous Day Submission
                      </Chip>
                    )}
                  </span>
                )}
              </div>
            </ModalHeader>
            <ModalBody>
              {(
                selectedAssignment?.reportTemplate?.questions ||
                selectedAssignment?.template?.questions ||
                []
              ).map((question, index) => (
                <div key={question._id} className="mb-4">
                  <div className="mb-2">
                    <h4 className="font-semibold text-gray-900">
                      {index + 1}. {question.title}
                      {question.required && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </h4>
                    {question.description && (
                      <p className="text-sm text-gray-500 mt-1">
                        {question.description}
                      </p>
                    )}
                  </div>

                  {renderQuestionInput(question)}

                  {question.helpText && (
                    <p className="text-xs text-gray-500 mt-1 bg-gray-50 p-2 rounded">
                      {question.helpText}
                    </p>
                  )}
                </div>
              ))}
            </ModalBody>
            <ModalFooter>
              <SecButton onPress={handleCloseModal}>Cancel</SecButton>
              <PrimaryButton onPress={handleSubmit} isLoading={isSubmitting}>
                Submit Report
              </PrimaryButton>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    </ListLayout>
  );
};

export default ReportSubmissionPage;
