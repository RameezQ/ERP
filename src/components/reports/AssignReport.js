"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Select,
  SelectItem,
  Textarea,
  Checkbox,
  CheckboxGroup,
  RadioGroup,
  Radio,
  Chip,
  Avatar,
  Divider,
  Spinner,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  useDisclosure,
  Tooltip,
} from "@heroui/react";
import { toast } from "sonner";
import { useEmployeeAssignments } from "@/hooks/useReportAssignments";
import { useReportTemplates } from "@/hooks/useReportTemplates";
import { useData } from "@/hooks/useData";
import SearchableEmployeeMultiSelect from "@/components/ui/SearchableEmployeeMultiSelect";
import SearchableTemplateSelect from "@/components/ui/SearchableTemplateSelect";
import apiClient from "@/lib/api/apiClient";
import { Edit, Eye, Trash2 } from "lucide-react";
import ReportViewModal from "@/components/hr/employees/ReportViewModal";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { set } from "mongoose";
import IconButton from "../ui/IconButton";
import { getColorFromName } from "@/lib/utils";
import { config } from "@/utils/config";
const DAYS_OF_WEEK = [
  { label: "Sunday", value: 0 },
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Wednesday", value: 3 },
  { label: "Thursday", value: 4 },
  { label: "Friday", value: 5 },
  { label: "Saturday", value: 6 },
];

const PRIORITIES = [
  { label: "Low", value: "low", color: "default" },
  { label: "Medium", value: "medium", color: "primary" },
  { label: "High", value: "high", color: "warning" },
  { label: "Urgent", value: "urgent", color: "danger" },
];

const AssignReport = ({ id: employeeId, reportsTo = [] }) => {
  const { getUserCompanies } = useCompanyContext();
  console.log(employeeId, "employeeId in AssignReport");
  const router = useRouter();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const {
    isOpen: isSecondOpen,
    onOpen: onSecondOpen,
    onOpenChange: onSecondOpenChange,
  } = useDisclosure();
  const [companies, setCompanies] = useState([]);
  useEffect(() => {
    if (!employeeId) return;
    const fetchCompanies = async () => {
      console.log(employeeId);
      const data = await getUserCompanies(employeeId);
      setCompanies(data);
    };
    fetchCompanies();
  }, [employeeId]);

  console.log(companies);
  const dayColors = {
    Monday: "primary",
    Tuesday: "success",
    Wednesday: "warning",
    Thursday: "secondary",
    Friday: "danger",
    Saturday: "default",
    Sunday: "info",
  };

  // Data hooks
  const {
    data: assignments,
    loading: assignmentsLoading,
    refetch: fetchAssignments,
  } = useEmployeeAssignments(employeeId);
  console.log(assignments, "data in AssignReport");

  const {
    templates: reportTemplates,
    isLoading: templatesLoading,
    refetch: fetchTemplates,
  } = useReportTemplates({
    status: "active",
    defaultFilters: {
      limit: 1000,
    },
  });
  const fetchDefaultReportTo = async (reportIds) => {
    const idsToUse = reportIds || reportsTo;
    console.log("fetchDefaultReportTo called with:", {
      reportIds,
      reportsTo,
      idsToUse,
    });

    if (!idsToUse || idsToUse.length === 0) {
      console.log("No IDs to fetch, returning");
      return;
    }

    try {
      const queryParams = new URLSearchParams();
      idsToUse.forEach((id) => {
        queryParams.append("reportsTo[]", id);
      });

      console.log(
        "Making API call with URL:",
        `employees/default-report-to?${queryParams.toString()}`
      );

      const response = await apiClient.get(
        `employees/default-report-to?${queryParams.toString()}`
      );

      console.log("API response:", response.data);

      const transformedData = (response.data || []).map((employee) => ({
        userId: employee._id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        notificationSettings: {
          email: true,
          inApp: true,
          whatsapp: false,
        },
      }));
      console.log("Transformed data:", transformedData);
      setFormData((prev) => ({
        ...prev,
        reportingTo: transformedData,
      }));
    } catch (error) {
      console.error("Error in fetchDefaultReportTo:", error);
      toast.error(
        error.response?.data?.message || "Failed to fetch default supervisors"
      );
    }
  };

  useEffect(() => {
    console.log("useEffect for reportsTo triggered:", reportsTo);
    if (reportsTo && reportsTo.length > 0) {
      console.log("Calling fetchDefaultReportTo from useEffect");
      fetchDefaultReportTo(reportsTo);
    }
  }, [reportsTo]);

  // Form state
  const [formData, setFormData] = useState({
    reportTemplateId: "",
    selectedTemplate: null,
    reportingTo: [],
    daysOfWeek: [],
    dueTime: "17:00",
    startDate: "",
    endDate: "",
    allowLateSubmission: true,
    reminderSettings: {
      enabled: true,
      reminderTime: "09:00",
      reminderDaysBefore: 0,
    },
    notes: "",
    priority: "medium",
    company: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);

  // Debug: Log formData.reportTemplateId changes
  useEffect(() => {
    console.log("=== FORM DATA reportTemplateId CHANGED ===");
    console.log("formData.reportTemplateId:", formData.reportTemplateId);
    console.log("Type:", typeof formData.reportTemplateId);
    console.log("Is drawer open?", isOpen);
    console.log("Available templates count:", reportTemplates?.length);
    if (reportTemplates && formData.reportTemplateId) {
      const matchingTemplate = reportTemplates.find(
        (t) =>
          t._id.toString() === formData.reportTemplateId ||
          t._id === formData.reportTemplateId
      );
      console.log("Matching template found?", matchingTemplate?.reportName);
    }
  }, [formData.reportTemplateId, isOpen, reportTemplates]);

  // Fetch default employees when drawer opens for new assignments
  useEffect(() => {
    if (isOpen && !editingAssignment && reportsTo && reportsTo.length > 0) {
      console.log("Calling fetchDefaultReportTo from drawer useE");
      fetchDefaultReportTo(reportsTo);
    }
  }, [isOpen, editingAssignment]);

  // Fetch data when employeeId becomes available
  useEffect(() => {
    if (employeeId) {
      fetchAssignments().catch((error) => {
        toast.error("Failed to fetch Assignments");
      });
    }
  }, [employeeId]);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.reportTemplateId) {
      toast.error("Please select a report template");
      return;
    }

    if (!formData.reportingTo || formData.reportingTo.length === 0) {
      toast.error("Please selected at least one supervisor to report to");
      return;
    }

    if (formData.daysOfWeek.length === 0) {
      toast.error("please select at least one day.");
      return;
    }

    if (!formData.startDate) {
      toast.error("please select a start date");
      return;
    }

    if (
      formData.endDate &&
      formData.startDate &&
      formData.endDate <= formData.startDate
    ) {
      toast.error("End date must be after start date");
      return;
    }

    if (!formData.company) {
      toast.error("Please select a company");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        employeeId,
        ...formData,
        daysOfWeek: formData.daysOfWeek.map(Number ),
      };

      let response;
      if (editingAssignment) {
        response = await apiClient.put(
          `report-assignments/${editingAssignment._id}`,
          payload
        );
        response = response.data;
      } else {
        response = await apiClient.post("report-assignments", payload);
        response = response.data;
      }

      if (response.success) {
        toast.success(
          editingAssignment
            ? "Assignment updated successfully"
            : "Report assigned successfully"
        );
        resetForm();
        onOpenChange(false);
        fetchAssignments().catch(() => {
          toast.error("Failed to refresh assignments");
        });
      }
    } catch (error) {
      // Handle different types of errors
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else if (error.message) {
        toast.error(error.message);
      } else {
        toast.error("Failed to save assignment");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      reportTemplateId: "",
      selectedTemplate: null,
      reportingTo: [],
      daysOfWeek: [],
      dueTime: "17:00",
      startDate: "",
      endDate: "",
      allowLateSubmission: true,
      reminderSettings: {
        enabled: true,
        reminderTime: "09:00",
        reminderDaysBefore: 0,
      },
      notes: "",
      priority: "medium",
      company: "",
    });
    setEditingAssignment(null);
  };

  // Handle edit
  const handleEdit = async (assignment) => {
    console.log("handleEdit called with assignment:", assignment);
    console.log("Report template info:", {
      reportTemplate: assignment.reportTemplate,
      reportTemplateId: assignment.reportTemplateId,
      extractedId:
        assignment.reportTemplate?._id ||
        assignment.reportTemplate ||
        assignment.reportTemplateId,
    });

    setEditingAssignment(assignment);

    // Fetch companies for the employee if not already loaded
    if (companies.length === 0 && employeeId) {
      try {
        const data = await getUserCompanies(employeeId);
        setCompanies(data);
      } catch (error) {
        console.error("Error fetching companies:", error);
        toast.error("Failed to load companies");
      }
    }

    let reportingTo = [];
    if (assignment.reportingTo && Array.isArray(assignment.reportingTo)) {
      reportingTo = assignment.reportingTo;
    } else if (
      assignment.reportToUserIds &&
      Array.isArray(assignment.reportToUserIds)
    ) {
      reportingTo = assignment.reportToUserIds;
    } else if (assignment.reportToUserId) {
      reportingTo = [
        {
          userId: assignment.reportToUserId,
          firstName: assignment.reportToUser?.firstName || "",
          lastName: assignment.reportToUser?.lastName || "",
          email: assignment.reportToUser?.email || "",
          notificationSettings: {
            email: true,
            inApp: true,
            whatsapp: false,
          },
        },
      ];
    }

    // Extract template ID and ensure it's a string
    let templateId = "";
    if (assignment.reportTemplate) {
      if (
        typeof assignment.reportTemplate === "object" &&
        assignment.reportTemplate._id
      ) {
        templateId = assignment.reportTemplate._id.toString();
      } else if (typeof assignment.reportTemplate === "string") {
        templateId = assignment.reportTemplate;
      }
    } else if (assignment.reportTemplateId) {
      templateId = assignment.reportTemplateId.toString();
    }

    console.log("=== TEMPLATE ID EXTRACTION ===");
    console.log("Raw assignment.reportTemplate:", assignment.reportTemplate);
    console.log("Extracted templateId:", templateId);
    console.log(
      "Available templates:",
      reportTemplates?.map((t) => ({
        id: t._id,
        idType: typeof t._id,
        name: t.reportName,
        matches: t._id === templateId || t._id.toString() === templateId,
      }))
    );

    setFormData({
      reportTemplateId: templateId,
      selectedTemplate: assignment.reportTemplate || null, // Store the full template object
      reportingTo: reportingTo,
      daysOfWeek: assignment.daysOfWeek.map(String),
      dueTime: assignment.dueTime,
      startDate: assignment.startDate ? assignment.startDate.split("T")[0] : "",
      endDate: assignment.endDate ? assignment.endDate.split("T")[0] : "",
      allowLateSubmission: assignment.allowLateSubmission,
      reminderSettings: assignment.reminderSettings || {
        enabled: true,
        reminderTime: "09:00",
        reminderDaysBefore: 0,
      },
      notes: assignment.notes || "",
      priority: assignment.priority || "medium",
      company: assignment.company?._id || assignment.company || "",
    });
    onOpen();
  };

  // Handle delete
  const handleDelete = async (assignmentId) => {
    if (confirm("Are you sure you want to delete this assignment?")) {
      try {
        await apiClient.delete(`report-assignments/${assignmentId}`);
        toast.success("Assignment deleted successfully");
        fetchAssignments().catch(() => {
          toast.error("Failed to refresh assignments");
        });
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to delete assignment"
        );
      }
    }
  };

  // Get day labels
  const getDayLabels = (daysArray) => {
    return daysArray
      .map((day) => DAYS_OF_WEEK.find((d) => d.value === day)?.label)
      .join(", ");
  };

  // Get assigned template IDs to filter out from dropdown
  const assignedTemplateIds =
    assignments?.map((a) => a.reportTemplate._id) || [];
  const availableTemplates =
    reportTemplates?.filter((t) =>
      editingAssignment ? true : !assignedTemplateIds.includes(t._id)
    ) || [];

  console.log("=== AVAILABLE TEMPLATES CALCULATION ===");
  console.log("editingAssignment:", editingAssignment?._id);
  console.log("reportTemplates count:", reportTemplates?.length);
  console.log(
    "reportTemplates IDs:",
    reportTemplates?.map((t) => ({ id: t._id.toString(), name: t.reportName }))
  );
  console.log("availableTemplates count:", availableTemplates.length);
  console.log("formData.reportTemplateId:", formData.reportTemplateId);

  // Convert reportingTo back to employee objects for SearchableEmployeeMultiSelect
  const selectedEmployees = React.useMemo(() => {
    console.log(
      "selectedEmployees recalculating with formData.reportingTo:",
      formData.reportingTo
    );
    const result = formData.reportingTo.map((user) => ({
      _id: user.userId,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      empNo: user.empNo || user.userId,
      employeeId: user.employeeId || user.userId,
    }));
    console.log("selectedEmployees result:", result);
    return result;
  }, [formData.reportingTo]);

  // Handle employee selection for reporting to
  const handleEmployeeSelection = React.useCallback((selectedUsers) => {
    if (!selectedUsers || !Array.isArray(selectedUsers)) {
      return;
    }

    const reportToUsers = selectedUsers.map((user) => ({
      userId: user._id || user.id || user.empNo || user.employeeId,
      firstName: user.firstName,
      lastName: user.lastName || "",
      email: user.email,
      notificationSettings: {
        email: true,
        inApp: true,
        whatsapp: false,
      },
    }));

    setFormData((prev) => ({
      ...prev,
      reportingTo: reportToUsers,
    }));
  }, []);

  if (!employeeId) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
        <p className="ml-3">Loading employee data...</p>
      </div>
    );
  }

  if (assignmentsLoading && !assignments) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
        <p className="ml-3">Loading assignments...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div></div>
        <div className="flex gap-2">
          <Button
            variant="flat"
            onPress={() => {
              fetchAssignments().catch(() => {
                toast.error("Failed to refresh assignments");
              });
            }}
            startContent="🔄"
            isLoading={assignmentsLoading || templatesLoading}
          >
            Refresh
          </Button>
          <Button
            color="primary"
            onPress={() => {
              resetForm();
              onOpen();
              if (reportsTo && reportsTo.length > 0) {
                fetchDefaultReportTo(reportsTo);
              }
            }}
            startContent="+"
            isDisabled={availableTemplates.length === 0}
          >
            Assign Report
          </Button>
        </div>
      </div>

      {/* Current Assignments */}
      <Card>
        <CardHeader className="pb-3">
          <h2 className="text-xl font-semibold">Current Assignments</h2>
        </CardHeader>
        <CardBody>
          {assignments?.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <div className="mx-auto mb-4 text-4xl">📄</div>
              <p>No report assignments found</p>
              <p className="text-sm">
                Click &quot;Assign Report&quot; to get started
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {assignments?.map((assignment) => (
                <Card
                  key={assignment._id}
                  className="border border-gray-200 shadow-md hover:shadow-lg transition-shadow"
                >
                  <CardBody className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center justify-between pb-4">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="font-semibold text-lg">
                              {assignment.reportTemplate.reportName}
                            </h3>
                            <Chip
                              color={
                                PRIORITIES.find(
                                  (p) => p.value === assignment.priority
                                )?.color
                              }
                              size="sm"
                              variant="flat"
                            >
                              {assignment.priority}
                            </Chip>
                            <Chip
                              color={
                                assignment.status === "active"
                                  ? "success"
                                  : "default"
                              }
                              size="sm"
                              variant="flat"
                            >
                              {assignment.status}
                            </Chip>
                            <Chip color="default" size="sm" variant="flat">
                              {assignment.company?.companyName}
                            </Chip>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Tooltip content="View Report">
                              <Button
                                onPress={onSecondOpen}
                                size="sm"
                                variant="flat"
                                isIconOnly
                                className="rounded-lg"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Tooltip>
                            <Tooltip content="Edit Assignment">
                              <IconButton
                                size="sm"
                                variant="flat"
                                onPress={() => handleEdit(assignment)}
                              >
                                <Edit className="w-4 h-4" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip content="Delete Assignment">
                              <IconButton
                                size="sm"
                                color="danger"
                                variant="flat"
                                onPress={() => handleDelete(assignment._id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </IconButton>
                            </Tooltip>
                          </div>
                        </div>

                        <div className="flex items-center justify-between w-full gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400">📅</span>
                            <div className="flex">
                              <p className="font-medium pr-2">Days:</p>
                              <p className="text-gray-600">
                                {getDayLabels(assignment.daysOfWeek)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">🕐</span>
                              <div className="flex items-center">
                                <p className="font-medium">Due Time</p>
                                <p className="text-gray-600">
                                  {assignment.dueTime}
                                </p>
                              </div>
                            </div>

                            {(assignment.reportToUsers ||
                              assignment.reportToUser) && (
                              <div className="flex items-center gap-2">
                                <span className="text-gray-400">👤</span>
                                <div>
                                  <p className="font-medium">Reports To</p>
                                  <p className="text-gray-600">
                                    {assignment.reportToUsers
                                      ? assignment.reportToUsers
                                          .map(
                                            (user) =>
                                              `${user.firstName} ${user.lastName}`
                                          )
                                          .join(", ")
                                      : assignment.reportToUser
                                      ? `${assignment.reportToUser.firstName} ${assignment.reportToUser.lastName}`
                                      : "Not assigned"}
                                  </p>
                                </div>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-2">
                                <p className="font-medium">Completion</p>
                                <p className="text-gray-600">
                                  {assignment.stats.completedSubmissions || 0} /{" "}
                                  {assignment.stats.totalExpectedSubmissions ||
                                    0}
                                  {assignment.completionRate
                                    ? ` (${assignment.completionRate.toFixed(
                                        1
                                      )}%)`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center mt-2 gap-2">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">Reporting to:</p>
                            <p className="text-gray-600 flex items-center gap-2">
                              <Avatar
                                size="sm"
                                className="border-2 border-white hover:z-10 cursor-pointer  transition-transform hover:scale-110"
                                style={{
                                  backgroundColor: getColorFromName(
                                    assignment.reportingTo?.[0]?.firstName
                                  ),
                                  color: "white",
                                }}
                              >
                                {assignment.reportingTo?.[0]?.firstName}
                                {assignment.reportingTo?.[0]?.lastName}
                              </Avatar>
                              {assignment.reportingTo?.[0]?.firstName}
                              {assignment.reportingTo?.[0]?.lastName}
                            </p>
                          </div>
                        </div>

                        {assignment.notes && (
                          <div className="mt-3 p-2 bg-gray-50 rounded">
                            <p className="text-sm text-gray-600">
                              {assignment.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Assignment Drawer */}
      <Drawer
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        size="5xl"
        placement="right"
      >
        <DrawerContent>
          {(onClose) => (
            <>
              <DrawerHeader className="flex flex-col gap-1">
                {editingAssignment ? "Edit Assignment" : "Assign Report"}
              </DrawerHeader>
              <form onSubmit={handleSubmit}>
                <DrawerBody className="">
                  <div className="space-y-3 px-1">
                    {/* Report Template Selection */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <label className="block text-sm font-medium mb-2">
                          Report Template *
                        </label>
                        <SearchableTemplateSelect
                          selected={formData.selectedTemplate}
                          onChange={(template) => {
                            console.log("Template selected:", template);
                            setFormData((prev) => ({
                              ...prev,
                              reportTemplateId: template?._id || "",
                              selectedTemplate: template,
                            }));
                          }}
                          placeholder="Search and select a report template..."
                          status="active"
                        />
                      </div>
                      {formData.reportTemplateId && (
                        <Tooltip content="View Report">
                          <Button
                            onPress={onSecondOpen}
                            size="sm"
                            variant="flat"
                            isIconOnly
                            className="rounded-lg mt-7"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Tooltip>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        label="Select Company"
                        variant="bordered"
                        placeholder="Select a company"
                        selectedKeys={
                          formData.company
                            ? new Set([formData.company])
                            : new Set([])
                        }
                        onSelectionChange={(keys) => {
                          const selectedKey = Array.from(keys)[0];
                          setFormData((prev) => ({
                            ...prev,
                            company: selectedKey || "",
                          }));
                        }}
                        isRequired
                        isDisabled={companies.length === 0}
                        description="User Assigned Companies"
                      >
                        {companies.map((template) => (
                          <SelectItem key={template._id} value={template._id}>
                            {template.companyName}
                          </SelectItem>
                        ))}
                      </Select>
                    </div>
                    <hr className="my-3 text-gray-300" />
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4">
                        📅 Schedule Configuration
                      </h4>

                      {/* Report To Selection */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Reports To *
                          </label>
                          <p className="text-xs text-gray-500 mb-3">
                            Select multiple supervisors or managers who will
                            receive reports from this employee
                          </p>
                          <SearchableEmployeeMultiSelect
                            key={`employee-select-${
                              formData.reportingTo.length
                            }-${selectedEmployees.map((e) => e._id).join(",")}`}
                            selected={selectedEmployees}
                            className="h-14"
                            onChange={handleEmployeeSelection}
                            placeholder="Search and select supervisors..."
                          />
                        </div>

                        {/* Individual Notification Settings for Each Supervisor */}
                        {formData.reportingTo &&
                          formData.reportingTo.length > 0 && (
                            <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
                              <CardBody className="p-6">
                                <h5 className="text-lg font-semibold text-blue-800 mb-4 flex items-center gap-2">
                                  🔔 Individual Notification Settings
                                  <Chip
                                    size="sm"
                                    color="primary"
                                    variant="flat"
                                  >
                                    {formData.reportingTo.length} supervisor
                                    {formData.reportingTo.length > 1 ? "s" : ""}
                                  </Chip>
                                </h5>

                                <p className="text-sm text-blue-700 mb-6">
                                  Configure notification preferences for each
                                  supervisor individually.
                                </p>

                                <div className="space-y-4">
                                  {formData.reportingTo.map((user, index) => (
                                    <Card
                                      key={user.userId}
                                      className="bg-white border border-blue-200"
                                    >
                                      <CardBody className="p-4">
                                        <div className="flex items-center gap-3 mb-4">
                                          <Avatar
                                            name={`${user.firstName} ${user.lastName}`}
                                            size="sm"
                                            className="bg-blue-500 text-white"
                                          />
                                          <div>
                                            <h6 className="font-semibold text-gray-800">
                                              {user.firstName} {user.lastName}
                                            </h6>
                                            <p className="text-xs text-gray-500">
                                              {user.email}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                          <Checkbox
                                            isSelected={true}
                                            isDisabled={true}
                                            onValueChange={(isSelected) => {
                                              setFormData((prev) => ({
                                                ...prev,
                                                reportingTo:
                                                  prev.reportingTo.map((u, i) =>
                                                    i === index
                                                      ? {
                                                          ...u,
                                                          notificationSettings:
                                                            {
                                                              ...u.notificationSettings,
                                                              inApp: isSelected,
                                                            },
                                                        }
                                                      : u
                                                  ),
                                              }));
                                            }}
                                            size="sm"
                                          >
                                            <div className="flex items-center gap-2">
                                              <span className="text-lg">
                                                🔔
                                              </span>
                                              <span className="text-sm">
                                                In-App
                                              </span>
                                            </div>
                                          </Checkbox>
                                          <Checkbox
                                            isSelected={
                                              user.notificationSettings.email
                                            }
                                            onValueChange={(isSelected) => {
                                              setFormData((prev) => ({
                                                ...prev,
                                                reportingTo:
                                                  prev.reportingTo.map((u, i) =>
                                                    i === index
                                                      ? {
                                                          ...u,
                                                          notificationSettings:
                                                            {
                                                              ...u.notificationSettings,
                                                              email: isSelected,
                                                            },
                                                        }
                                                      : u
                                                  ),
                                              }));
                                            }}
                                            size="sm"
                                          >
                                            <div className="flex items-center gap-2">
                                              <span className="text-lg">
                                                📧
                                              </span>
                                              <span className="text-sm">
                                                Email
                                              </span>
                                            </div>
                                          </Checkbox>

                                          <Checkbox
                                            isSelected={
                                              user.notificationSettings.whatsapp
                                            }
                                            onValueChange={(isSelected) => {
                                              setFormData((prev) => ({
                                                ...prev,
                                                reportingTo:
                                                  prev.reportingTo.map((u, i) =>
                                                    i === index
                                                      ? {
                                                          ...u,
                                                          notificationSettings:
                                                            {
                                                              ...u.notificationSettings,
                                                              whatsapp:
                                                                isSelected,
                                                            },
                                                        }
                                                      : u
                                                  ),
                                              }));
                                            }}
                                            size="sm"
                                          >
                                            <div className="flex items-center gap-2">
                                              <span className="text-lg">
                                                📱
                                              </span>
                                              <span className="text-sm">
                                                WhatsApp
                                              </span>
                                            </div>
                                          </Checkbox>
                                        </div>
                                      </CardBody>
                                    </Card>
                                  ))}
                                </div>
                              </CardBody>
                            </Card>
                          )}
                      </div>

                      {/* Days Selection */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">
                            Select Days *
                          </label>
                          <p className="text-xs text-gray-500 mb-3">
                            Choose which days of the week this report should be
                            submitted
                          </p>
                          <CheckboxGroup
                            value={formData.daysOfWeek}
                            onValueChange={(value) => {
                              setFormData((prev) => ({
                                ...prev,
                                daysOfWeek: value,
                              }));
                            }}
                            orientation="horizontal"
                            className="gap-4"
                          >
                            {DAYS_OF_WEEK.map((day) => (
                              <Checkbox
                                key={day.value}
                                value={day.value.toString()}
                              >
                                {day.label}
                              </Checkbox>
                            ))}
                          </CheckboxGroup>
                        </div>
                      </div>
                      {/* Date Range */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                          type="date"
                          label="Start Date"
                          variant="bordered"
                          value={formData.startDate}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              startDate: e.target.value,
                            }))
                          }
                        />
                        <Input
                          type="date"
                          variant="bordered"
                          label="End Date (Optional)"
                          value={formData.endDate}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              endDate: e.target.value,
                            }))
                          }
                        />
                      </div>
                      {/* Time and Date Settings */}
                      <div className="space-y-4">
                        <Input
                          type="time"
                          label="Due Time"
                          variant="bordered"
                          description="What time should reports be submitted by?"
                          value={formData.dueTime}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              dueTime: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        {/* Notes */}
                        <Textarea
                          label="Notes (Optional)"
                          variant="bordered"
                          placeholder="Add any notes or instructions for this assignment"
                          value={formData.notes}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              notes: e.target.value,
                            }))
                          }
                          maxRows={3}
                        />
                      </div>
                    </div>

                    {/* Assignment Settings */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4">
                        ⚙️ Assignment Settings
                      </h4>
                      <div className="flex items-start justify-between">
                        <div className=" flex gap-2 whitespace-nowrap">
                          <Checkbox
                            isSelected={formData.allowLateSubmission}
                            className=""
                            onValueChange={(isSelected) =>
                              setFormData((prev) => ({
                                ...prev,
                                allowLateSubmission: isSelected,
                              }))
                            }
                          >
                            Allow late submissions
                          </Checkbox>

                          <Checkbox
                            isSelected={formData.reminderSettings.enabled}
                            onValueChange={(isSelected) =>
                              setFormData((prev) => ({
                                ...prev,
                                reminderSettings: {
                                  ...prev.reminderSettings,
                                  enabled: isSelected,
                                },
                              }))
                            }
                          >
                            Enable reminders
                          </Checkbox>
                          {formData.reminderSettings.enabled && (
                            <Input
                              type="time"
                              label="Reminder Time"
                              variant="bordered"
                              value={formData.reminderSettings.reminderTime}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  reminderSettings: {
                                    ...prev.reminderSettings,
                                    reminderTime: e.target.value,
                                  },
                                }))
                              }
                              className="max-w-[200px]"
                            />
                          )}
                        </div>

                        {/* Priority */}
                        <RadioGroup
                          label="Priority"
                          orientation="horizontal"
                          value={formData.priority}
                          onValueChange={(value) =>
                            setFormData((prev) => ({
                              ...prev,
                              priority: value,
                            }))
                          }
                        >
                          {PRIORITIES.map((priority) => (
                            <Radio key={priority.value} value={priority.value}>
                              {priority.label}
                            </Radio>
                          ))}
                        </RadioGroup>
                      </div>
                    </div>
                  </div>
                  {/* Global Notification Method */}

                </DrawerBody>

                <DrawerFooter>
                  <Button color="danger" variant="light" onPress={onClose}>
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    type="submit"
                    isLoading={isSubmitting}
                  >
                    {editingAssignment ? "Update Assignments" : "Assign Report"}
                  </Button>
                </DrawerFooter>
              </form>
            </>
          )}
        </DrawerContent>
      </Drawer>
      <ReportViewModal
        isOpen={isSecondOpen}
        onOpenChange={onSecondOpenChange}
        Id={formData.reportTemplateId}
      />
    </div>
  );
};

export default AssignReport;
