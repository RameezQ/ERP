// src/components/hr/EmailServicesTab.js
"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Switch,
  Button,
  Chip,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Textarea,
  Divider,
  Spinner,
  Progress,
} from "@heroui/react";
import {
  Mail,
  Plus,
  Trash2,
  Edit,
  Star,
  Settings,
  TestTube,
  Shield,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Building,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { PrimaryButton, SecButton } from "../ui";
import { useAuth } from "@/lib/useAuth";

const EmailServicesTab = ({ companyId }) => {
  const [selectedService, setSelectedService] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const {
    isOpen: isModalOpen,
    onOpen: onModalOpen,
    onClose: onModalClose,
  } = useDisclosure();

  const {
    isOpen: isTestModalOpen,
    onOpen: onTestModalOpen,
    onClose: onTestModalClose,
  } = useDisclosure();

  // Get company ID from props - don't make API calls without valid company ID
  const currentCompanyId = companyId;

  // Fetch email services - only if we have a valid company ID
  const {
    data: emailServices,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["emailServices", currentCompanyId],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-services?companyId=${currentCompanyId}`
      );
      if (!response.ok) throw new Error("Failed to fetch email services");
      const result = await response.json();
      return result.data;
    },
    enabled: !!currentCompanyId, // Only run query if we have a valid company ID
  });

  // Create email service mutation
  const createServiceMutation = useMutation({
    mutationFn: async (serviceData) => {
      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      const response = await fetch("/api/email-services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...serviceData,
          companyId: currentCompanyId,
          createdBy: user.id,
        }),
      });
      if (!response.ok) throw new Error("Failed to create email service");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices"]);
      toast.success("Email service created successfully");
      onModalClose();
      setSelectedService(null);
      setIsEditing(false);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Update email service mutation
  const updateServiceMutation = useMutation({
    mutationFn: async ({ serviceId, serviceData }) => {
      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      const response = await fetch(`/api/email-services/${serviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...serviceData,
          companyId: currentCompanyId,
          updatedBy: user.id,
        }),
      });
      if (!response.ok) throw new Error("Failed to update email service");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices"]);
      toast.success("Email service updated successfully");
      onModalClose();
      setSelectedService(null);
      setIsEditing(false);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Delete email service mutation
  const deleteServiceMutation = useMutation({
    mutationFn: async (serviceId) => {
      const response = await fetch(
        `/api/email-services/${serviceId}?companyId=${companyId}`,
        {
          method: "DELETE",
        }
      );
      if (!response.ok) throw new Error("Failed to delete email service");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["emailServices"]);
      toast.success("Email service deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Test email service mutation
  const testServiceMutation = useMutation({
    mutationFn: async ({ serviceId, testEmail }) => {
      const response = await fetch("/api/email-services/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, serviceId, testEmail }),
      });
      if (!response.ok) throw new Error("Failed to test email service");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(["emailServices"]);
      toast.success("Email service test completed successfully");
      onTestModalClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const serviceTypes = [
    { key: "smtp", label: "SMTP", icon: "🔧" },
    { key: "gmail", label: "Gmail", icon: "📧" },
    { key: "outlook", label: "Outlook", icon: "📮" },
    { key: "aws-ses", label: "AWS SES", icon: "☁️" },
    { key: "sendgrid", label: "SendGrid", icon: "📨" },
    { key: "mailgun", label: "Mailgun", icon: "🔫" },
    { key: "custom", label: "Custom SMTP", icon: "⚙️" },
  ];

  const openCreateModal = () => {
    setSelectedService({
      serviceName: "",
      description: "",
      serviceType: "smtp",
      emailConfig: {
        fromName: "",
        fromEmail: "",
        replyTo: "",
        templates: { header: "", footer: "", signature: "" },
        rateLimit: { perMinute: 60, perHour: 1000, perDay: 10000 },
      },
      smtpConfig: {
        host: "",
        port: 587,
        secure: false,
        requireTLS: true,
        user: "",
        password: "",
      },
      gmailConfig: {
        user: "",
        password: "",
      },
      outlookConfig: {
        user: "",
        password: "",
      },
      awsSesConfig: {
        region: "",
        accessKeyId: "",
        secretAccessKey: "",
        sourceArn: "",
      },
      sendGridConfig: {
        apiKey: "",
      },
      mailgunConfig: {
        apiKey: "",
        domain: "",
        host: "api.mailgun.net",
      },
      isDefault: false,
      isActive: true,
    });
    setIsEditing(false);
    onModalOpen();
  };

  const openEditModal = (service) => {
    setSelectedService(service);
    setIsEditing(true);
    onModalOpen();
  };

  const openTestModal = (service) => {
    setSelectedService(service);
    setTestEmail("");
    onTestModalOpen();
  };

  const handleSave = () => {
    // Clean up the service data before sending
    const cleanedService = {
      serviceName: selectedService.serviceName,
      description: selectedService.description,
      serviceType: selectedService.serviceType,
      emailConfig: {
        ...selectedService.emailConfig,
        // Only include replyTo if it's not empty
        replyTo: selectedService.emailConfig?.replyTo?.trim() || undefined,
      },
      isDefault: selectedService.isDefault,
      isActive: selectedService.isActive,
    };

    // Only include the relevant configuration based on service type
    switch (selectedService.serviceType) {
      case "smtp":
      case "custom":
        if (selectedService.smtpConfig) {
          cleanedService.smtpConfig = selectedService.smtpConfig;
        }
        break;
      case "gmail":
        if (selectedService.gmailConfig) {
          cleanedService.gmailConfig = selectedService.gmailConfig;
        }
        break;
      case "outlook":
        if (selectedService.outlookConfig) {
          cleanedService.outlookConfig = selectedService.outlookConfig;
        }
        break;
      case "aws-ses":
        if (selectedService.awsSesConfig) {
          cleanedService.awsSesConfig = selectedService.awsSesConfig;
        }
        break;
      case "sendgrid":
        if (selectedService.sendGridConfig) {
          cleanedService.sendGridConfig = selectedService.sendGridConfig;
        }
        break;
      case "mailgun":
        if (selectedService.mailgunConfig) {
          cleanedService.mailgunConfig = selectedService.mailgunConfig;
        }
        break;
    }

    if (isEditing) {
      updateServiceMutation.mutate({
        serviceId: selectedService._id,
        serviceData: cleanedService,
      });
    } else {
      createServiceMutation.mutate(cleanedService);
    }
  };

  const handleDelete = (serviceId) => {
    if (confirm("Are you sure you want to delete this email service?")) {
      deleteServiceMutation.mutate(serviceId);
    }
  };

  const handleTest = () => {
    testServiceMutation.mutate({
      serviceId: selectedService._id,
      testEmail,
    });
  };

  const getStatusColor = (service) => {
    if (!service.status.isActive) return "default";
    if (!service.status.isVerified) return "warning";
    return "success";
  };

  const getStatusIcon = (service) => {
    if (!service.status.isActive) return <XCircle className="h-4 w-4" />;
    if (!service.status.isVerified)
      return <AlertTriangle className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  // Show message if no company ID is provided
  if (!currentCompanyId) {
    return (
      <Card>
        <CardBody className="text-center py-8">
          <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Company Selected</h3>
          <p className="text-gray-600">
            Please select a company to configure email services.
          </p>
        </CardBody>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardBody className="text-center py-8">
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600">Failed to load email services</p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}

      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Email Service Configuration</h3>
          <p className="text-sm text-gray-600">
            Configure multiple email services for your organization
          </p>
        </div>
        <Button
          color="primary"
          startContent={<Plus className="h-4 w-4" />}
          onPress={openCreateModal}
        >
          Add Email Service
        </Button>
      </div>

      {/* Services List */}
      <div className="space-y-4">
        {(!emailServices || emailServices.length === 0) && (
          <div>
            <div className="text-center py-8">
              <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="font-medium mb-2">No Email Services Configured</h4>
              <p className="text-gray-600 mb-4">
                Add your first email service to start sending notifications
              </p>
              <Button color="primary" onPress={openCreateModal}>
                Add Email Service
              </Button>
            </div>
          </div>
        )}

        {emailServices?.map((service) => (
          <Card
            key={service._id}
            className={service.status.isDefault ? "border-primary" : ""}
          >
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {service.status.isDefault && (
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                )}

                <div>
                  <h4 className="font-semibold flex items-center gap-2">
                    {service.serviceName}
                    <span className="text-lg">
                      {
                        serviceTypes.find((t) => t.key === service.serviceType)
                          ?.icon
                      }
                    </span>
                  </h4>
                  <p className="text-sm text-gray-600">{service.description}</p>
                </div>

                <div className="flex gap-2">
                  <Chip
                    size="sm"
                    color={getStatusColor(service)}
                    variant="flat"
                    startContent={getStatusIcon(service)}
                  >
                    {service.status.isActive
                      ? service.status.isVerified
                        ? "Verified"
                        : "Unverified"
                      : "Inactive"}
                  </Chip>

                  <Chip size="sm" color="secondary" variant="flat">
                    {
                      serviceTypes.find((t) => t.key === service.serviceType)
                        ?.label
                    }
                  </Chip>

                  {service.status.isDefault && (
                    <Chip size="sm" color="primary" variant="flat">
                      Default
                    </Chip>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  color="secondary"
                  variant="light"
                  isIconOnly
                  onPress={() => openTestModal(service)}
                >
                  <TestTube className="h-4 w-4" />
                </Button>

                <Button
                  size="sm"
                  color="primary"
                  variant="light"
                  isIconOnly
                  onPress={() => openEditModal(service)}
                >
                  <Edit className="h-4 w-4" />
                </Button>

                <Button
                  size="sm"
                  color="danger"
                  variant="light"
                  isIconOnly
                  onPress={() => handleDelete(service._id)}
                  isDisabled={service.status.isDefault}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>

            <CardBody className="space-y-4">
              {/* Service Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">From Email:</span>
                  <p className="text-gray-600">
                    {service.emailConfig.fromEmail}
                  </p>
                </div>

                <div>
                  <span className="font-medium">From Name:</span>
                  <p className="text-gray-600">
                    {service.emailConfig.fromName}
                  </p>
                </div>

                <div>
                  <span className="font-medium">Last Used:</span>
                  <p className="text-gray-600">
                    {service.status.lastUsed
                      ? new Date(service.status.lastUsed).toLocaleString()
                      : "Never"}
                  </p>
                </div>

                <div>
                  <span className="font-medium">Success Rate:</span>
                  <p className="text-gray-600">{service.successRate || 0}%</p>
                </div>
              </div>

              {/* Statistics */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h5 className="font-medium mb-3 flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Usage Statistics
                </h5>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <p className="font-semibold text-green-600">
                      {service.stats.totalEmailsSent}
                    </p>
                    <p className="text-gray-600">Emails Sent</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-red-600">
                      {service.stats.totalEmailsFailed}
                    </p>
                    <p className="text-gray-600">Failed</p>
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-blue-600">
                      {service.stats.thisMonthSent}
                    </p>
                    <p className="text-gray-600">This Month</p>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Email Service Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={onModalClose}
        size="3xl"
        placement="center"
        backdrop="blur"
        scrollBehavior="outside"
        classNames={{
          base: "bg-transparent max-w-5xl mx-2 sm:mx-4", // ✅ smaller margin on mobile
          backdrop:
            "bg-gradient-to-br from-slate-900/50 via-blue-900/30 to-indigo-900/50 backdrop-blur-md",
        }}
      >
        <ModalContent className="max-h-fit min-h-[500px] sm:min-h-[650px] bg-gradient-to-br from-white/95 via-blue-50/80 to-indigo-100/70 backdrop-blur-xl border border-white/20 shadow-2xl rounded-2xl overflow-hidden">
          <ModalHeader className="border-b border-white/30 bg-gradient-to-r from-white/60 via-blue-50/70 to-indigo-100/60 backdrop-blur-lg px-4 sm:px-8 py-4 sm:py-6">
            <div className="flex items-center gap-2">
              <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg ring-2 ring-white/20">
                <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                  {" "}
                  {isEditing ? "Edit Email Service" : "Add Email Service"}
                </h1>
              </div>
            </div>
          </ModalHeader>

          <ModalBody className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 bg-transparent">
            {selectedService && (
              <div className="space-y-6 sm:space-y-8">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h4 className="text-xl sm:text-2xl font-bold ">
                    Basic Information
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ">
                    <Input
                      label="Service Name"
                      value={selectedService.serviceName || ""}
                      onChange={(e) =>
                        setSelectedService({
                          ...selectedService,
                          serviceName: e.target.value,
                        })
                      }
                      classNames={{
                        input: "text-sm font-medium text-gray-800",
                        inputWrapper:
                          "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                      }}
                    />

                    <Select
                      label="Service Type"
                      selectedKeys={[selectedService.serviceType]}
                      onSelectionChange={(keys) =>
                        setSelectedService({
                          ...selectedService,
                          serviceType: Array.from(keys)[0],
                        })
                      }
                      classNames={{
                        trigger:
                          "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                        value: "font-medium text-gray-800",
                      }}
                    >
                      {serviceTypes.map((type) => (
                        <SelectItem
                          key={type.key}
                          value={type.key}
                          startContent={<span>{type.icon}</span>}
                        >
                          {type.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  <Textarea
                    label="Description"
                    value={selectedService.description || ""}
                    onChange={(e) =>
                      setSelectedService({
                        ...selectedService,
                        description: e.target.value,
                      })
                    }
                    classNames={{
                      input: "text-sm font-medium text-gray-800",
                      inputWrapper:
                        "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                    }}
                  />
                </div>

                {/* Email Configuration */}
                <div className="space-y-4">
                  <h4 className="text-xl sm:text-2xl font-bold ">
                    Email Configuration
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="From Name"
                      value={selectedService.emailConfig?.fromName || ""}
                      onChange={(e) =>
                        setSelectedService({
                          ...selectedService,
                          emailConfig: {
                            ...selectedService.emailConfig,
                            fromName: e.target.value,
                          },
                        })
                      }
                      classNames={{
                        input: "text-sm font-medium text-gray-800",
                        inputWrapper:
                          "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                      }}
                    />

                    <Input
                      label="From Email"
                      type="email"
                      value={selectedService.emailConfig?.fromEmail || ""}
                      onChange={(e) =>
                        setSelectedService({
                          ...selectedService,
                          emailConfig: {
                            ...selectedService.emailConfig,
                            fromEmail: e.target.value,
                          },
                        })
                      }
                      classNames={{
                        input: "text-sm font-medium text-gray-800",
                        inputWrapper:
                          "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                      }}
                    />
                  </div>

                  <Input
                    label="Reply To Email (Optional)"
                    type="email"
                    value={selectedService.emailConfig?.replyTo || ""}
                    onChange={(e) =>
                      setSelectedService({
                        ...selectedService,
                        emailConfig: {
                          ...selectedService.emailConfig,
                          replyTo: e.target.value,
                        },
                      })
                    }
                    classNames={{
                      input: "text-sm font-medium text-gray-800",
                      inputWrapper:
                        "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
                    }}
                  />
                </div>

                {/* Service-specific Configuration */}
                <div>
                  <EmailServiceConfig
                    serviceType={selectedService.serviceType}
                    config={selectedService}
                    updateConfig={setSelectedService}
                  />
                </div>

                {/* Settings */}
                <div className="flex items-center justify-between">
                  <div className="space-y-2 space-x-5">
                    <Switch
                      isSelected={selectedService.isDefault || false}
                      onValueChange={(value) =>
                        setSelectedService({
                          ...selectedService,
                          isDefault: value,
                        })
                      }
                    >
                      Set as Default Service
                    </Switch>

                    <Switch
                      isSelected={selectedService.isActive !== false}
                      onValueChange={(value) =>
                        setSelectedService({
                          ...selectedService,
                          isActive: value,
                        })
                      }
                    >
                      Active
                    </Switch>
                  </div>
                </div>
              </div>
            )}
          </ModalBody>

          <ModalFooter className="border-t border-white/30 bg-gradient-to-r from-white/70 via-blue-50/60 to-indigo-100/50 backdrop-blur-lg px-4 sm:px-8 py-4 sm:py-6">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full">
              <SecButton onPress={onModalClose}>Cancel</SecButton>
              <PrimaryButton
                onPress={handleSave}
                isLoading={
                  createServiceMutation.isPending ||
                  updateServiceMutation.isPending
                }
              >
                {isEditing ? "Update Service" : "Create Service"}
              </PrimaryButton>
            </div>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Test Modal */}
      <Modal isOpen={isTestModalOpen} onClose={onTestModalClose}>
        <ModalContent>
          <ModalHeader>Test Email Service</ModalHeader>
          <ModalBody>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Test the email service configuration by sending a test email.
              </p>

              <Input
                label="Test Email Address"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter email to send test message"
              />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onTestModalClose}>
              Cancel
            </Button>
            <Button
              color="primary"
              onPress={handleTest}
              isLoading={testServiceMutation.isPending}
              isDisabled={!testEmail}
            >
              Send Test Email
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

// Service-specific configuration component
const EmailServiceConfig = ({ serviceType, config, updateConfig }) => {
  const updateField = (path, value) => {
    const newConfig = { ...config };
    const keys = path.split(".");
    let current = newConfig;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }

    current[keys[keys.length - 1]] = value;
    updateConfig(newConfig);
  };

  switch (serviceType) {
    case "smtp":
    case "custom":
      return (
        <div className="space-y-4">
          <h4 className="text-xl sm:text-2xl font-bold ">SMTP Configuration</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="SMTP Host"
              value={config.smtpConfig?.host || ""}
              onChange={(e) => updateField("smtpConfig.host", e.target.value)}
              placeholder="smtp.gmail.com"
              classNames={{
                input: "text-sm font-medium text-gray-800",
                inputWrapper:
                  "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
              }}
            />

            <Input
              label="Port"
              type="number"
              value={config.smtpConfig?.port || 587}
              onChange={(e) =>
                updateField("smtpConfig.port", parseInt(e.target.value))
              }
              classNames={{
                input: "text-sm font-medium text-gray-800",
                inputWrapper:
                  "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Username/Email"
              type="email"
              value={config.smtpConfig?.user || ""}
              onChange={(e) => updateField("smtpConfig.user", e.target.value)}
              classNames={{
                input: "text-sm font-medium text-gray-800",
                inputWrapper:
                  "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
              }}
            />

            <Input
              label="Password"
              type="password"
              value={config.smtpConfig?.password || ""}
              onChange={(e) =>
                updateField("smtpConfig.password", e.target.value)
              }
              classNames={{
                input: "text-sm font-medium text-gray-800",
                inputWrapper:
                  "bg-white/80 backdrop-blur-md border-white/40 shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-white/90 ring-1 ring-blue-100/50",
              }}
            />
          </div>

          <div className="flex gap-4">
            <Switch
              isSelected={config.smtpConfig?.secure || false}
              onValueChange={(value) => updateField("smtpConfig.secure", value)}
            >
              Secure Connection (SSL)
            </Switch>

            <Switch
              isSelected={config.smtpConfig?.requireTLS !== false}
              onValueChange={(value) =>
                updateField("smtpConfig.requireTLS", value)
              }
            >
              Require TLS
            </Switch>
          </div>
        </div>
      );

    case "gmail":
      return (
        <div className="space-y-4">
          <h4 className="font-medium">Gmail Configuration</h4>
          <div className="bg-blue-50 p-4 rounded-lg mb-4">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Use an App Password instead of your regular
              Gmail password. Enable 2FA and generate an App Password from
              Google Account settings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Gmail Address"
              type="email"
              value={config.gmailConfig?.user || ""}
              onChange={(e) => updateField("gmailConfig.user", e.target.value)}
              placeholder="your-email@gmail.com"
            />

            <Input
              label="App Password"
              type="password"
              value={config.gmailConfig?.password || ""}
              onChange={(e) =>
                updateField("gmailConfig.password", e.target.value)
              }
              placeholder="16-character app password"
            />
          </div>
        </div>
      );

    case "aws-ses":
      return (
        <div className="space-y-4">
          <h4 className="font-medium">AWS SES Configuration</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="AWS Region"
              value={config.awsSesConfig?.region || ""}
              onChange={(e) =>
                updateField("awsSesConfig.region", e.target.value)
              }
              placeholder="us-east-1"
            />

            <Input
              label="Source ARN (Optional)"
              value={config.awsSesConfig?.sourceArn || ""}
              onChange={(e) =>
                updateField("awsSesConfig.sourceArn", e.target.value)
              }
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Access Key ID"
              value={config.awsSesConfig?.accessKeyId || ""}
              onChange={(e) =>
                updateField("awsSesConfig.accessKeyId", e.target.value)
              }
            />

            <Input
              label="Secret Access Key"
              type="password"
              value={config.awsSesConfig?.secretAccessKey || ""}
              onChange={(e) =>
                updateField("awsSesConfig.secretAccessKey", e.target.value)
              }
            />
          </div>
        </div>
      );

    case "sendgrid":
      return (
        <div className="space-y-4">
          <h4 className="font-medium">SendGrid Configuration</h4>

          <Input
            label="SendGrid API Key"
            type="password"
            value={config.sendGridConfig?.apiKey || ""}
            onChange={(e) =>
              updateField("sendGridConfig.apiKey", e.target.value)
            }
            placeholder="SG.xxxxxxxxxxxxx"
          />
        </div>
      );

    case "mailgun":
      return (
        <div className="space-y-4">
          <h4 className="font-medium">Mailgun Configuration</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="API Key"
              type="password"
              value={config.mailgunConfig?.apiKey || ""}
              onChange={(e) =>
                updateField("mailgunConfig.apiKey", e.target.value)
              }
            />

            <Input
              label="Domain"
              value={config.mailgunConfig?.domain || ""}
              onChange={(e) =>
                updateField("mailgunConfig.domain", e.target.value)
              }
              placeholder="mg.yourdomain.com"
            />
          </div>
        </div>
      );

    default:
      return null;
  }
};

export default EmailServicesTab;
