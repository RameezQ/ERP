// src/components/email-templates/EmailTemplateManager.js
"use client";

import React, { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Tabs,
  Tab,
  Chip,
  Input,
  Select,
  SelectItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
  Tooltip,
} from "@heroui/react";
import {
  Plus,
  Search,
  Filter,
  Mail,
  Settings,
  Eye,
  Edit,
  Trash2,
  Copy,
  Database,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useAuth } from "@/lib/useAuth";
import EmailTemplateForm from "./EmailTemplateForm";
import EmailTemplatePreview from "./EmailTemplatePreview";
import IconButton from "../ui/IconButton";

export default function EmailTemplateManager() {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const {
    isOpen: isFormOpen,
    onOpen: onFormOpen,
    onClose: onFormClose,
  } = useDisclosure();
  const {
    isOpen: isPreviewOpen,
    onOpen: onPreviewOpen,
    onClose: onPreviewClose,
  } = useDisclosure();

  // Fetch companies for company selection
  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ["companies"],
    queryFn: async () => {
      const response = await fetch("/api/setup/companies");
      if (!response.ok) throw new Error("Failed to fetch companies");
      const result = await response.json();
      return result.companies || [];
    },
  });

  const [selectedCompany, setSelectedCompany] = useState("");

  // Fetch email template categories
  const { data: categoriesData } = useQuery({
    queryKey: ["email-template-categories", selectedCompany],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-templates/categories?companyId=${selectedCompany}`
      );
      if (!response.ok) throw new Error("Failed to fetch categories");
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch email templates
  const {
    data: templatesData,
    isLoading: templatesLoading,
    refetch: refetchTemplates,
  } = useQuery({
    queryKey: [
      "email-templates",
      selectedCompany,
      selectedCategory,
      searchQuery,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        companyId: selectedCompany,
        page: "1",
        limit: "50",
      });

      if (selectedCategory !== "all") {
        params.append("category", selectedCategory);
      }

      if (searchQuery) {
        params.append("search", searchQuery);
      }

      const response = await fetch(`/api/email-templates?${params}`);
      if (!response.ok) throw new Error("Failed to fetch templates");
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!selectedCompany,
  });

  const handleCreateTemplate = () => {
    setEditingTemplate(null);
    onFormOpen();
  };

  const handleEditTemplate = (template) => {
    setEditingTemplate(template);
    onFormOpen();
  };

  const handlePreviewTemplate = (template) => {
    setSelectedTemplate(template);
    onPreviewOpen();
  };

  const handleDeleteTemplate = async (templateId) => {
    if (!confirm("Are you sure you want to delete this template?")) return;

    try {
      const response = await fetch(`/api/email-templates/${templateId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete template");

      toast.success("Template deleted successfully");
      refetchTemplates();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete template");
    }
  };

  const handleDuplicateTemplate = (template) => {
    setEditingTemplate({
      ...template,
      _id: null,
      name: `${template.name} (Copy)`,
      isDefault: false,
    });
    onFormOpen();
  };

  const handleSeedTemplates = async () => {
    if (!selectedCompany) {
      toast.error("Please select a company first");
      return;
    }

    try {
      const response = await fetch("/api/email-templates/seed", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyId: selectedCompany }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to seed templates");
      }

      const result = await response.json();
      toast.success(`${result.createdCount} templates created successfully!`);
      refetchTemplates();
    } catch (error) {
      console.error("Seed error:", error);
      toast.error(error.message || "Failed to create basic templates");
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      welcome: "primary",
      notification: "secondary",
      marketing: "success",
      transactional: "warning",
      reminder: "danger",
      announcement: "default",
      newsletter: "primary",
    };
    return colors[category] || "default";
  };

  if (companiesLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner size="lg" label="Loading companies..." />
      </div>
    );
  }

  if (!selectedCompany) {
    return (
      <Card className="max-w-md mx-auto border border-gray-200 mt-8">
        <CardHeader>
          <h3 className="text-lg font-semibold">Select Company</h3>
        </CardHeader>
        <CardBody>
          <Select
            label="Select a company"
            variant="bordered"
            placeholder="Choose a company to manage email templates"
            selectedKeys={selectedCompany ? [selectedCompany] : []}
            onSelectionChange={(keys) =>
              setSelectedCompany(Array.from(keys)[0])
            }
          >
            {companies?.map((company) => (
              <SelectItem key={company._id} value={company._id}>
                {company.companyName}
              </SelectItem>
            ))}
          </Select>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-700">Email Templates</h1>
          <p className="text-gray-600 text-sm">
            Manage your email templates and designs
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            color="secondary"
            variant="bordered"
            startContent={<Database className="w-4 h-4" />}
            onPress={handleSeedTemplates}
          >
            Add Basic Templates
          </Button>
          <Tooltip content="Create a new template">
            <IconButton
              className="h-10 w-10"
              color="primary"
              onPress={handleCreateTemplate}
            >
              <Plus className="w-4 h-4" />
            </IconButton>
          </Tooltip>
        </div>
      </div>

      {/* Company Selection & Filters */}
      <Card>
        <CardBody>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Select
                label="Company"
                variant="bordered"
                className="h-8"
                size="sm"
                selectedKeys={selectedCompany ? [selectedCompany] : []}
                onSelectionChange={(keys) =>
                  setSelectedCompany(Array.from(keys)[0])
                }
              >
                {companies?.map((company) => (
                  <SelectItem key={company._id} value={company._id}>
                    {company.companyName}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <div className="flex-1">
              <Input
                placeholder="Search templates..."
                variant="bordered"
                startContent={<Search className="w-4 h-4" />}
                value={searchQuery}
                onValueChange={setSearchQuery}
                size="lg"
              />
            </div>
            <div className="flex-1">
              <Select
                label="Category"
                size="sm"
                variant="bordered"
                selectedKeys={selectedCategory ? [selectedCategory] : []}
                onSelectionChange={(keys) =>
                  setSelectedCategory(Array.from(keys)[0])
                }
              >
                <SelectItem key="all">All Categories</SelectItem>
                {categoriesData?.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Templates Grid */}
      {templatesLoading ? (
        <div className="flex justify-center items-center h-64">
          <Spinner size="lg" label="Loading templates..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templatesData?.map((template) => (
            <Card
              key={template._id}
              className="hover:shadow-lg transition-shadow"
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between w-full items-start">
                  <div className="flex-1">
                    <h3 className="font-semibold truncate">{template.name}</h3>
                    <p className="text-sm text-gray-600 whitespace-normal">
                      {template.subject}
                    </p>
                  </div>
                  <div className="">
                    {template.isDefault && (
                      <Chip size="sm" color="primary" variant="flat">
                        Default
                      </Chip>
                    )}
                    <Chip
                      size="sm"
                      color={getCategoryColor(template.category)}
                      variant="flat"
                    >
                      {template.category}
                      {console.log(template.category, "Template category")}
                    </Chip>
                  </div>
                </div>
              </CardHeader>
              <CardBody className="pt-0">
                <div className="flex justify-between items-center">
                  <div className="text-small text-gray-500">
                    v{template.version} •{" "}
                    {new Date(template.updatedAt).toLocaleDateString()}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      onPress={() => handlePreviewTemplate(template)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      onPress={() => handleEditTemplate(template)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      onPress={() => handleDuplicateTemplate(template)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      color="danger"
                      onPress={() => handleDeleteTemplate(template._id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {templatesData && templatesData.length === 0 && (
        <Card>
          <CardBody className="text-center py-12">
            <Mail className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Templates Found</h3>
            <p className="text-gray-600 mb-4">
              {searchQuery || selectedCategory !== "all"
                ? "No templates match your current filters"
                : "Get started by creating your first email template"}
            </p>
            <Button color="primary" onPress={handleCreateTemplate}>
              Create Template
            </Button>
          </CardBody>
        </Card>
      )}

      {/* Template Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={onFormClose}
        size="5xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader>
            {editingTemplate ? "Edit Template" : "Create New Template"}
          </ModalHeader>
          <ModalBody>
            <EmailTemplateForm
              template={editingTemplate}
              companyId={selectedCompany}
              onSuccess={() => {
                onFormClose();
                refetchTemplates();
              }}
              onCancel={onFormClose}
            />
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Template Preview Modal */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={onPreviewClose}
        size="4xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader>Template Preview</ModalHeader>
          <ModalBody>
            {selectedTemplate && (
              <EmailTemplatePreview
                template={selectedTemplate}
                onClose={onPreviewClose}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
