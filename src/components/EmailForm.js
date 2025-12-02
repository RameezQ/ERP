"use client";
import { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Select,
  SelectItem,
  Textarea,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
} from "@heroui/react";
import {
  Mail,
  Send,
  Users,
  User,
  Building,
  AlertCircle,
  CheckCircle,
  Clock,
  Search,
  Filter,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/useAuth";

export default function EmailForm({ user }) {
  const [emailData, setEmailData] = useState({
    recipient: "single", // "single", "department", "all"
    to: "",
    subject: "",
    text: "",
    priority: "normal", // "low", "normal", "high"
  });

  const [selectedEmployees, setSelectedEmployees] = useState(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState(new Set());

  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  // Debug user information
  console.log("Current user:", currentUser);
  console.log("User prop:", user);

  // Get company ID for form validation
  const getCompanyId = () => {
    return (
      currentUser?.company ||
      currentUser?.companyId ||
      user?.company ||
      user?.companyId ||
      employees[0]?.company?._id ||
      employees[0]?.company
    );
  };

  // Fetch employees for recipient selection
  const {
    data: employeesData,
    isLoading: employeesLoading,
    error: employeesError,
  } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const response = await fetch("/api/employees");
      if (!response.ok) throw new Error("Failed to fetch employees");
      const result = await response.json();
      console.log("Employees API response:", result);
      return result.employees || [];
    },
  });

  const employees = employeesData || [];

  // Fetch departments for recipient selection
  const {
    data: departmentsData,
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const response = await fetch("/api/setup/departments");
      if (!response.ok) throw new Error("Failed to fetch departments");
      const result = await response.json();
      console.log("Departments API response:", result);
      return result.departments || [];
    },
  });

  const departments = departmentsData || [];

  // Helper function to get primary email for communication
  const getPrimaryEmail = (employee) => {
    return employee.officeEmail || employee.email;
  };

  // Helper function to get display email info
  const getEmailDisplay = (employee) => {
    const primary = getPrimaryEmail(employee);
    const hasOfficeEmail =
      employee.officeEmail && employee.officeEmail !== employee.email;

    if (hasOfficeEmail) {
      return {
        primary: employee.officeEmail,
        secondary: employee.email,
        displayText: `${employee.officeEmail} (Office)`,
      };
    }

    return {
      primary: employee.email,
      secondary: null,
      displayText: employee.email,
    };
  };

  // Calculate recipient count for preview
  const getRecipientCount = () => {
    if (emailData.recipient === "single" && emailData.to) {
      return 1;
    } else if (
      emailData.recipient === "department" &&
      selectedDepartments.size > 0
    ) {
      return employees.filter((emp) => {
        const deptId = emp.department?._id || emp.department;
        return (
          Array.from(selectedDepartments).includes(deptId) &&
          getPrimaryEmail(emp)
        );
      }).length;
    } else if (
      emailData.recipient === "employees" &&
      selectedEmployees.size > 0
    ) {
      return selectedEmployees.size;
    } else if (emailData.recipient === "all") {
      return employees.filter((emp) => getPrimaryEmail(emp)).length;
    }
    return 0;
  };

  // Debug logs
  console.log("Employees data:", employees);
  console.log("Departments data:", departments);
  console.log("Selected employees:", selectedEmployees);
  console.log("Selected departments:", selectedDepartments);

  // Send email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (emailPayload) => {
      const response = await fetch("/api/email-services/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emailPayload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send email");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Email sent successfully!");
      resetForm();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setEmailData({
      recipient: "single",
      to: "",
      subject: "",
      text: "",
      priority: "normal",
    });
    setSelectedEmployees(new Set());
    setSelectedDepartments(new Set());
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    if (!emailData.subject.trim()) {
      toast.error("Subject is required");
      return;
    }

    if (!emailData.text.trim()) {
      toast.error("Email content is required");
      return;
    }

    // Prepare recipients based on selection type
    let recipients = [];

    if (emailData.recipient === "single" && emailData.to) {
      recipients = [emailData.to];
    } else if (
      emailData.recipient === "department" &&
      selectedDepartments.size > 0
    ) {
      // Get employees from selected departments
      recipients = employees
        .filter((emp) => {
          const deptId = emp.department?._id || emp.department;
          return selectedDepartments.has(deptId);
        })
        .map((emp) => getPrimaryEmail(emp))
        .filter(Boolean);
    } else if (
      emailData.recipient === "employees" &&
      selectedEmployees.size > 0
    ) {
      recipients = Array.from(selectedEmployees);
    } else if (emailData.recipient === "all") {
      recipients = employees.map((emp) => getPrimaryEmail(emp)).filter(Boolean);
    }

    if (recipients.length === 0) {
      toast.error("Please select at least one recipient");
      return;
    }

    // Prepare email payload based on API schema
    let emailPayload;

    // Get companyId from currentUser, user prop, or first employee's company
    const companyId = getCompanyId();

    console.log("Email form companyId debug:", {
      companyId,
      currentUserCompany: currentUser?.company,
      currentUserCompanyId: currentUser?.companyId,
      userCompany: user?.company,
      userCompanyId: user?.companyId,
      firstEmployeeCompany: employees[0]?.company,
      recipients: recipients.length,
    });

    if (!companyId) {
      toast.error(
        "Company information not found. Please refresh and try again."
      );
      return;
    }

    if (recipients.length === 1) {
      // Single email format
      emailPayload = {
        companyId: companyId,
        to: recipients[0],
        subject: emailData.subject,
        text: emailData.text,
      };
    } else {
      // Bulk email format
      emailPayload = {
        companyId: companyId,
        emails: recipients.map((email) => ({
          to: email,
          subject: emailData.subject,
          text: emailData.text,
        })),
      };
    }

    // Show confirmation modal for bulk emails
    if (recipients.length > 1) {
      onOpen();
    } else {
      sendEmailMutation.mutate(emailPayload);
    }
  };

  const confirmSendBulkEmail = () => {
    let recipients = [];

    if (emailData.recipient === "single" && emailData.to) {
      recipients = [emailData.to];
    } else if (
      emailData.recipient === "department" &&
      selectedDepartments.size > 0
    ) {
      recipients = employees
        .filter((emp) => {
          const deptId = emp.department?._id || emp.department;
          return selectedDepartments.has(deptId);
        })
        .map((emp) => emp.email)
        .filter(Boolean);
    } else if (
      emailData.recipient === "employees" &&
      selectedEmployees.size > 0
    ) {
      recipients = Array.from(selectedEmployees);
    } else if (emailData.recipient === "all") {
      recipients = employees.map((emp) => emp.email).filter(Boolean);
    }

    // Prepare bulk email payload
    const companyId = getCompanyId();

    const emailPayload = {
      companyId: companyId,
      emails: recipients.map((email) => ({
        to: email,
        subject: emailData.subject,
        text: emailData.text,
      })),
    };

    sendEmailMutation.mutate(emailPayload);
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case "high":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "low":
        return <Clock className="h-4 w-4 text-gray-500" />;
      default:
        return <Mail className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Mail className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Send Email</h3>
            <p className="text-sm text-gray-600">
              Send emails to employees or departments
            </p>
          </div>
        </CardHeader>

        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Recipient Type */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Recipient Type</label>
              <Select
                variant="bordered"
                selectedKeys={[emailData.recipient]}
                onSelectionChange={(keys) =>
                  setEmailData({ ...emailData, recipient: Array.from(keys)[0] })
                }
              >
                <SelectItem
                  key="single"
                  startContent={<User className="h-4 w-4" />}
                >
                  Single Recipient
                </SelectItem>
                <SelectItem
                  key="employees"
                  startContent={<Users className="h-4 w-4" />}
                >
                  Select Employees
                </SelectItem>
                <SelectItem
                  key="department"
                  startContent={<Building className="h-4 w-4" />}
                >
                  Department
                </SelectItem>
                <SelectItem
                  key="all"
                  startContent={<Users className="h-4 w-4" />}
                >
                  All Employees
                </SelectItem>
              </Select>
            </div>

            {/* Single Recipient Input */}
            {emailData.recipient === "single" && (
              <Input
                variant="bordered"
                label="Email Address"
                type="email"
                value={emailData.to}
                onChange={(e) =>
                  setEmailData({ ...emailData, to: e.target.value })
                }
                placeholder="recipient@example.com"
              />
            )}

            {/* Employee Selection */}
            {emailData.recipient === "employees" && (
              <div className="space-y-4">
                <label className="text-sm font-medium">Select Employees</label>

                {employeesLoading ? (
                  <div className="p-4 text-center text-gray-500">
                    Loading employees...
                  </div>
                ) : employeesError ? (
                  <div className="p-4 text-center text-red-500">
                    Error loading employees: {employeesError.message}
                  </div>
                ) : employees.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    No employees found
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Select
                     variant="bordered"
                      placeholder="Search and select employees..."
                      selectionMode="multiple"
                      selectedKeys={selectedEmployees}
                      onSelectionChange={setSelectedEmployees}
                      className="w-full"
                      renderValue={() => {
                        if (selectedEmployees.size === 0) {
                          return "Search and select employees...";
                        }
                        return `${selectedEmployees.size} employee${
                          selectedEmployees.size > 1 ? "s" : ""
                        } selected`;
                      }}
                    >
                      {employees
                        .filter((emp) => getPrimaryEmail(emp)) // Filter employees with valid email
                        .map((employee) => {
                          const name =
                            employee.firstName && employee.lastName
                              ? `${employee.firstName} ${employee.lastName}`.trim()
                              : employee.firstName || "Unknown Employee";

                          const emailInfo = getEmailDisplay(employee);
                          console.log("emailInfo:", employee.firstName);
                          return (
                            <SelectItem
                              key={getPrimaryEmail(employee)}
                              textValue={`${name} ${emailInfo.displayText}`}
                            >
                              <div className="flex items-center justify-between w-full py-1">
                                <div className="flex flex-col">
                                  <span className="font-medium text-sm">
                                    {name}
                                  </span>
                                  <div className="flex flex-col">
                                    <span className="text-xs text-gray-700">
                                      {emailInfo.primary}
                                      {employee.officeEmail &&
                                        employee.officeEmail !==
                                          employee.email && (
                                          <span className="text-blue-600 ml-1">
                                            (Office)
                                          </span>
                                        )}
                                    </span>
                                    {emailInfo.secondary && (
                                      <span className="text-xs text-gray-400">
                                        {emailInfo.secondary} (Login)
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {employee.department?.title && (
                                  <Chip
                                    size="sm"
                                    variant="flat"
                                    className="bg-blue-50 text-blue-700"
                                  >
                                    {employee.department.title}
                                  </Chip>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                    </Select>

                    {/* Selected Employees Display */}
                    {selectedEmployees.size > 0 && (
                      <div className="bg-gray-50 border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-medium text-gray-700">
                            Selected Employees ({selectedEmployees.size})
                          </span>
                          <Button
                            size="sm"
                            variant="light"
                            color="danger"
                            onPress={() => setSelectedEmployees(new Set())}
                          >
                            Clear All
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {Array.from(selectedEmployees).map((email) => {
                            const emp = employees.find(
                              (e) => getPrimaryEmail(e) === email
                            );
                            const displayName =
                              emp?.firstName && emp?.lastName
                                ? `${emp.firstName} ${emp.lastName}`
                                : emp?.name || email;

                            return (
                              <div
                                key={email}
                                className="flex items-center justify-between bg-white p-2 rounded border"
                              >
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium">
                                    {displayName}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {email}
                                    {emp?.officeEmail &&
                                      emp?.email &&
                                      emp.officeEmail !== emp.email && (
                                        <span className="text-blue-600 ml-1">
                                          (Office)
                                        </span>
                                      )}
                                  </span>
                                  {emp?.email &&
                                    emp?.officeEmail &&
                                    emp.officeEmail !== emp.email &&
                                    email === emp.officeEmail && (
                                      <span className="text-xs text-gray-400">
                                        Login: {emp.email}
                                      </span>
                                    )}
                                </div>
                                <Button
                                  isIconOnly
                                  size="sm"
                                  variant="light"
                                  color="danger"
                                  onPress={() => {
                                    const newSelected = new Set(
                                      selectedEmployees
                                    );
                                    newSelected.delete(email);
                                    setSelectedEmployees(newSelected);
                                  }}
                                >
                                  ×
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Department Selection */}
            {emailData.recipient === "department" && (
              <div className="space-y-3">
                <label className="text-sm font-medium">
                  Select Departments
                </label>
                {departmentsLoading ? (
                  <div className="p-4 text-center text-gray-500">
                    Loading departments...
                  </div>
                ) : departmentsError ? (
                  <div className="p-4 text-center text-red-500">
                    Error loading departments: {departmentsError.message}
                  </div>
                ) : departments.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    No departments found
                  </div>
                ) : (
                  <>
                    <Select
                    variant="bordered"
                      selectionMode="multiple"
                      selectedKeys={selectedDepartments}
                      onSelectionChange={setSelectedDepartments}
                      placeholder="Choose departments..."
                      renderValue={(items) => {
                        if (items.length === 0) return "Choose departments...";
                        if (items.length === 1) {
                          const dept = departments.find(
                            (d) => d._id === items[0].key
                          );
                          return dept?.title || items[0].key;
                        }
                        return `${items.length} departments selected`;
                      }}
                    >
                      {departments.map((dept) => (
                        <SelectItem key={dept._id} value={dept._id}>
                          {dept.title}
                        </SelectItem>
                      ))}
                    </Select>
                    {selectedDepartments.size > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {Array.from(selectedDepartments).map((deptId) => {
                          const dept = departments.find(
                            (d) => d._id === deptId
                          );
                          return (
                            <Chip key={deptId} size="sm" variant="flat">
                              {dept?.title}
                            </Chip>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* All Employees Info */}
            {emailData.recipient === "all" && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  This will send the email to all {employees.length} employees
                  in the system.
                </p>
              </div>
            )}

            {/* Recipient Summary */}
            {getRecipientCount() > 0 && (
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-800 font-medium">
                    Ready to send to {getRecipientCount()} recipient
                    {getRecipientCount() !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
            )}

            {/* Priority */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Priority</label>
              <Select
              variant="bordered"
                selectedKeys={[emailData.priority]}
                onSelectionChange={(keys) =>
                  setEmailData({ ...emailData, priority: Array.from(keys)[0] })
                }
              >
                <SelectItem
                  key="low"
                  startContent={<Clock className="h-4 w-4 text-gray-500" />}
                >
                  Low Priority
                </SelectItem>
                <SelectItem
                  key="normal"
                  startContent={<Mail className="h-4 w-4 text-blue-500" />}
                >
                  Normal Priority
                </SelectItem>
                <SelectItem
                  key="high"
                  startContent={
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  }
                >
                  High Priority
                </SelectItem>
              </Select>
            </div>

            {/* Subject */}
            <Input
            variant="bordered"
              label="Subject"
              value={emailData.subject}
              onChange={(e) =>
                setEmailData({ ...emailData, subject: e.target.value })
              }
              placeholder="Enter email subject..."
              isRequired
            />

            {/* Email Content */}
            <Textarea
            variant="bordered"
              label="Message"
              value={emailData.text}
              onChange={(e) =>
                setEmailData({ ...emailData, text: e.target.value })
              }
              placeholder="Enter your email message..."
              minRows={6}
              isRequired
            />

            {/* Actions */}
            <div className="flex gap-3 justify-end">
              <Button
                variant="light"
                onPress={resetForm}
                isDisabled={sendEmailMutation.isPending}
              >
                Reset
              </Button>
              <Button
                type="submit"
                color="primary"
                startContent={<Send className="h-4 w-4" />}
                isLoading={sendEmailMutation.isPending}
              >
                Send Email
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Confirmation Modal for Bulk Emails */}
      <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                Confirm Bulk Email
              </ModalHeader>
              <ModalBody>
                <div className="space-y-3">
                  <p>
                    You are about to send this email to multiple recipients:
                  </p>

                  <div className="p-3 bg-gray-50 rounded-lg space-y-2">
                    <div>
                      <strong>Subject:</strong> {emailData.subject}
                    </div>
                    <div className="flex items-center gap-2">
                      <strong>Priority:</strong>
                      {getPriorityIcon(emailData.priority)}
                      <span className="capitalize">{emailData.priority}</span>
                    </div>
                    <div>
                      <strong>Recipients:</strong>
                      {emailData.recipient === "all" &&
                        ` All employees (${employees.length})`}
                      {emailData.recipient === "department" &&
                        ` Selected departments`}
                      {emailData.recipient === "employees" &&
                        ` ${selectedEmployees.size} selected employees`}
                    </div>
                  </div>

                  <p className="text-sm text-gray-600">
                    Are you sure you want to proceed with sending this email?
                  </p>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  Cancel
                </Button>
                <Button
                  color="primary"
                  startContent={<Send className="h-4 w-4" />}
                  onPress={() => {
                    confirmSendBulkEmail();
                    onClose();
                  }}
                  isLoading={sendEmailMutation.isPending}
                >
                  Confirm & Send
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
