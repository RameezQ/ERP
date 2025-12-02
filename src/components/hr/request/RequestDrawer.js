"use client";
import { PrimaryButton, SecButton } from "@/components/ui";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Input,
  Select,
  SelectItem,
  Textarea,
  Checkbox,
  Card,
  CardBody,
  Chip,
  Spinner,
  DatePicker,
} from "@heroui/react";
import {
  ClipboardPlus,
  CalendarDays,
  BadgeInfo,
  AlignLeft,
  Save,
  XCircle,
  Plane,
  X,
  Users,
  ArrowRight,
  User,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { parseDate } from "@internationalized/date";

export default function RequestDrawer({ isOpen, onClose, onSubmitSuccess }) {
  const { data: session } = useSession();
  const { selectedCompany } = useCompanyContext();
  const [loading, setLoading] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [approvalHierarchy, setApprovalHierarchy] = useState(null);
  const [loadingHierarchy, setLoadingHierarchy] = useState(false);

  const [formData, setFormData] = useState({
    type: "",
    startDate: null,
    endDate: null,
    lastDayType: "full",
    lastHalf: "",
    reason: "",
    attachment: null,
    description: "",
  });

  const [errors, setErrors] = useState({});
  const [calculatedDays, setCalculatedDays] = useState(0);

  // Fetch leave types
  useEffect(() => {
    if (!isOpen || !selectedCompany) return;

    async function fetchLeaveTypes() {
      try {
        const response = await fetch(
          `/api/leave-types?companyId=${selectedCompany}`
        );
        const data = await response.json();
        if (data.success) {
          setLeaveTypes(data.data || []);
        }
      } catch (error) {
        console.error("Error fetching leave types:", error);
        toast.error("Failed to fetch leave types");
      }
    }

    fetchLeaveTypes();
  }, [isOpen, selectedCompany]);

  // Fetch approval hierarchy for leave requests
  useEffect(() => {
    if (!isOpen) return;

    async function fetchHierarchy() {
      setLoadingHierarchy(true);
      try {
        const response = await fetch(
          `/api/settings/request-hierarchy?requestType=leave&companyId=${selectedCompany}`
        );
        const data = await response.json();
        const hierarchies = data?.hierarchies || data?.data || [];
        setApprovalHierarchy(hierarchies[0] || null);
      } catch (error) {
        console.error("Error fetching approval hierarchy:", error);
      } finally {
        setLoadingHierarchy(false);
      }
    }

    fetchHierarchy();
  }, [isOpen, selectedCompany]);

  // Calculate leave days
  useEffect(() => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diffTime = Math.abs(end - start);
      let days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      // Adjust for last day type
      if (formData.lastDayType === "half") {
        days -= 0.5;
      } else if (formData.lastDayType === "non-working") {
        days -= 1;
      }

      setCalculatedDays(days);
    } else {
      setCalculatedDays(0);
    }
  }, [formData.startDate, formData.endDate, formData.lastDayType]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.type) newErrors.type = "Leave type is required";
    if (!formData.startDate) newErrors.startDate = "Start date is required";
    if (!formData.endDate) newErrors.endDate = "End date is required";
    if (!formData.reason) newErrors.reason = "Reason is required";

    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      if (end < start) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    if (formData.lastDayType === "half" && !formData.lastHalf) {
      newErrors.lastHalf = "Please select which half of the last day";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error("Please correct the errors in the form");
      return;
    }

    setLoading(true);
    try {
      const requestData = {
        category: "leave",
        employee: session?.user?.id,
        type: formData.type,
        startDate: formData.startDate,
        endDate: formData.endDate,
        lastDayType: formData.lastDayType,
        lastHalf: formData.lastHalf,
        reason: formData.reason,
        description: formData.description,
        attachment: formData.attachment,
        reminderSettings: {
          inApp: true,
          email: false,
          whatsapp: false,
        },
      };

      const response = await fetch("/api/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Leave request submitted successfully");
        onSubmitSuccess?.();
        handleClose();
      } else {
        throw new Error(
          result.message || result.error || "Failed to submit request"
        );
      }
    } catch (error) {
      console.error("Error submitting leave request:", error);
      toast.error(error.message || "Failed to submit leave request");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      type: "",
      startDate: null,
      endDate: null,
      lastDayType: "full",
      lastHalf: "",
      reason: "",
      attachment: null,
      description: "",
    });
    setErrors({});
    setCalculatedDays(0);
    onClose();
  };

  const renderApprovalFlow = () => {
    if (!approvalHierarchy || loadingHierarchy) {
      return (
        <Card className="mb-4">
          <CardBody>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              {loadingHierarchy ? (
                <>
                  <Spinner size="sm" />
                  Loading approval flow...
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4" />
                  No approval hierarchy configured
                </>
              )}
            </div>
          </CardBody>
        </Card>
      );
    }

    return (
      <Card className="mb-4">
        <CardBody>
          <h4 className="font-medium text-sm text-gray-800 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Approval Flow
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <Chip size="sm" variant="flat" color="primary">
              You
            </Chip>
            {approvalHierarchy.approvers?.map((approver, index) => (
              <div key={index} className="flex items-center gap-2">
                <ArrowRight className="w-3 h-3 text-gray-400" />
                <Chip
                  size="sm"
                  variant="flat"
                  color="default"
                  startContent={<User className="w-3 h-3" />}
                >
                  {approver.label || approver.type}
                </Chip>
              </div>
            ))}
            <ArrowRight className="w-3 h-3 text-gray-400" />
            <Chip
              size="sm"
              variant="flat"
              color="success"
              startContent={<CheckCircle className="w-3 h-3" />}
            >
              Approved
            </Chip>
          </div>
        </CardBody>
      </Card>
    );
  };

  const selectedLeaveType = leaveTypes.find((lt) => lt._id === formData.type);

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={handleClose}
      hideCloseButton
      size="lg"
    >
      <DrawerContent className="w-full max-w-2xl mx-auto bg-white rounded-t-lg">
        {(onClose) => (
          <>
            <DrawerHeader className="flex items-center justify-between gap-3 p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <ClipboardPlus className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Submit Leave Request
                  </h3>
                  <p className="text-sm text-gray-600">
                    Fill out the form to request time off
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                title="Close"
                onClick={handleClose}
                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </DrawerHeader>

            <DrawerBody className="flex flex-col gap-6 p-6 max-h-[70vh] overflow-y-auto">
              {renderApprovalFlow()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Leave Type"
                  placeholder="Select leave type"
                  selectedKeys={formData.type ? [formData.type] : []}
                  onSelectionChange={(keys) =>
                    handleInputChange("type", Array.from(keys)[0])
                  }
                  startContent={<Plane className="w-4 h-4 text-gray-400" />}
                  className="w-full"
                  isInvalid={!!errors.type}
                  errorMessage={errors.type}
                  isRequired
                >
                  {leaveTypes.map((leaveType) => (
                    <SelectItem key={leaveType._id} value={leaveType._id}>
                      <div className="flex flex-col">
                        <span>{leaveType.title}</span>
                        <span className="text-xs text-gray-500">
                          {leaveType.totalDays} days available
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </Select>

                {selectedLeaveType && (
                  <Card className="md:col-span-2">
                    <CardBody className="p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Available Leave:</span>
                        <span className="font-medium text-blue-600">
                          {selectedLeaveType.totalDays} days
                        </span>
                      </div>
                    </CardBody>
                  </Card>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DatePicker
                  label="Start Date"
                  value={
                    formData.startDate ? parseDate(formData.startDate) : null
                  }
                  onChange={(date) =>
                    handleInputChange("startDate", date?.toString())
                  }
                  startContent={
                    <CalendarDays className="w-4 h-4 text-gray-400" />
                  }
                  className="w-full"
                  isInvalid={!!errors.startDate}
                  errorMessage={errors.startDate}
                  isRequired
                />

                <DatePicker
                  label="End Date"
                  value={formData.endDate ? parseDate(formData.endDate) : null}
                  onChange={(date) =>
                    handleInputChange("endDate", date?.toString())
                  }
                  startContent={
                    <CalendarDays className="w-4 h-4 text-gray-400" />
                  }
                  className="w-full"
                  isInvalid={!!errors.endDate}
                  errorMessage={errors.endDate}
                  isRequired
                />
              </div>

              {calculatedDays > 0 && (
                <Card>
                  <CardBody className="p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Total Leave Days:</span>
                      <span className="font-medium text-green-600">
                        {calculatedDays} day{calculatedDays !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </CardBody>
                </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Last Day Type"
                  selectedKeys={[formData.lastDayType]}
                  onSelectionChange={(keys) =>
                    handleInputChange("lastDayType", Array.from(keys)[0])
                  }
                  className="w-full"
                >
                  <SelectItem key="full" value="full">
                    Full Day
                  </SelectItem>
                  <SelectItem key="half" value="half">
                    Half Day
                  </SelectItem>
                  <SelectItem key="non-working" value="non-working">
                    Non-Working Day
                  </SelectItem>
                </Select>

                {formData.lastDayType === "half" && (
                  <Select
                    label="Which Half"
                    selectedKeys={formData.lastHalf ? [formData.lastHalf] : []}
                    onSelectionChange={(keys) =>
                      handleInputChange("lastHalf", Array.from(keys)[0])
                    }
                    className="w-full"
                    isInvalid={!!errors.lastHalf}
                    errorMessage={errors.lastHalf}
                    isRequired
                  >
                    <SelectItem key="first" value="first">
                      First Half
                    </SelectItem>
                    <SelectItem key="second" value="second">
                      Second Half
                    </SelectItem>
                  </Select>
                )}
              </div>

              <Textarea
                label="Reason"
                placeholder="Enter reason for leave"
                value={formData.reason}
                onValueChange={(value) => handleInputChange("reason", value)}
                startContent={<FileText className="w-4 h-4 text-gray-400" />}
                className="w-full"
                rows={3}
                isInvalid={!!errors.reason}
                errorMessage={errors.reason}
                isRequired
              />

              <Textarea
                label="Additional Notes (Optional)"
                placeholder="Any additional information"
                value={formData.description}
                onValueChange={(value) =>
                  handleInputChange("description", value)
                }
                startContent={<AlignLeft className="w-4 h-4 text-gray-400" />}
                className="w-full"
                rows={2}
              />
            </DrawerBody>

            <DrawerFooter className="flex justify-end gap-3 p-6 border-t border-gray-200">
              <SecButton
                onPress={handleClose}
                startContent={<XCircle className="w-4 h-4" />}
                isDisabled={loading}
              >
                Cancel
              </SecButton>

              <PrimaryButton
                onPress={handleSubmit}
                startContent={
                  loading ? <Spinner size="sm" /> : <Save className="w-4 h-4" />
                }
                isDisabled={loading}
                isLoading={loading}
              >
                {loading ? "Submitting..." : "Submit Request"}
              </PrimaryButton>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
