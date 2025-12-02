// src/components/email-templates/EmailTemplateForm.js
"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Textarea,
  Select,
  SelectItem,
  Switch,
  Divider,
  Tabs,
  Tab,
  Chip,
  Spinner,
} from "@heroui/react";
import { Save, X, Plus, Trash2, Eye, Code, Palette } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useAuth } from "@/lib/useAuth";

export default function EmailTemplateForm({
  template,
  companyId,
  onSuccess,
  onCancel,
}) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("content");

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    subject: "",
    htmlContent: "",
    textContent: "",
    variables: [],
    isDefault: false,
    isActive: true,
    designSettings: {
      backgroundColor: "#ffffff",
      primaryColor: "#007bff",
      fontSize: "14px",
      fontFamily: "Arial, sans-serif",
    },
  });

  const [newVariable, setNewVariable] = useState({
    name: "",
    description: "",
    defaultValue: "",
  });

  // Initialize form with template data
  useEffect(() => {
    if (template) {
      setFormData({
        name: template.name || "",
        category: template.category || "",
        subject: template.subject || "",
        htmlContent: template.htmlContent || "",
        textContent: template.textContent || "",
        variables: template.variables || [],
        isDefault: template.isDefault || false,
        isActive: template.isActive !== undefined ? template.isActive : true,
        designSettings: template.designSettings || {
          backgroundColor: "#ffffff",
          primaryColor: "#007bff",
          fontSize: "14px",
          fontFamily: "Arial, sans-serif",
        },
      });
    }
  }, [template]);

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ["email-template-categories", companyId],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-templates/categories?companyId=${companyId}`
      );
      if (!response.ok) throw new Error("Failed to fetch categories");
      const result = await response.json();
      return result.data || [];
    },
    enabled: !!companyId,
  });

  // Fetch available variables based on category
  const { data: availableVariables, isLoading: variablesLoading } = useQuery({
    queryKey: ["email-template-variables", formData.category],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-templates/variables?category=${formData.category}`
      );
      if (!response.ok) throw new Error("Failed to fetch variables");
      const result = await response.json();
      return result.data?.variables || [];
    },
    enabled: !!formData.category,
  });

  // Save template mutation
  const saveTemplateMutation = useMutation({
    mutationFn: async (data) => {
      const url = template
        ? `/api/email-templates/${template._id}`
        : "/api/email-templates";
      const method = template ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          company: companyId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save template");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success(
        template
          ? "Template updated successfully"
          : "Template created successfully"
      );
      onSuccess();
    },
    onError: (error) => {
      console.error("Save error:", error);
      toast.error(error.message);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name || !formData.subject || !formData.htmlContent) {
      toast.error("Please fill in all required fields");
      return;
    }

    saveTemplateMutation.mutate(formData);
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDesignChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      designSettings: {
        ...prev.designSettings,
        [field]: value,
      },
    }));
  };

  const addVariable = () => {
    if (!newVariable.name) {
      toast.error("Variable name is required");
      return;
    }

    if (formData.variables.some((v) => v.name === newVariable.name)) {
      toast.error("Variable already exists");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      variables: [...prev.variables, { ...newVariable }],
    }));

    setNewVariable({ name: "", description: "", defaultValue: "" });
  };

  const removeVariable = (index) => {
    setFormData((prev) => ({
      ...prev,
      variables: prev.variables.filter((_, i) => i !== index),
    }));
  };

  const insertVariable = (variableName, targetField = "htmlContent") => {
    const elementId =
      targetField === "subject" ? "emailSubject" : "htmlContent";
    const textarea = document.getElementById(elementId);

    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      const before = text.substring(0, start);
      const after = text.substring(end, text.length);
      const newText = before + `{{${variableName}}}` + after;

      handleInputChange(targetField, newText);

      // Reset cursor position
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(
          start + variableName.length + 4,
          start + variableName.length + 4
        );
      }, 0);
    } else {
      // Fallback: append to end of field
      const currentValue = formData[targetField] || "";
      handleInputChange(targetField, currentValue + `{{${variableName}}}`);
      toast.success(`Variable {{${variableName}}} added to ${targetField}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs selectedKey={activeTab} onSelectionChange={setActiveTab}>
        <Tab key="content" title="Content">
          <div className="space-y-4 mt-4">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Template Name"
                placeholder="Enter template name"
                value={formData.name}
                onValueChange={(value) => handleInputChange("name", value)}
                isRequired
              />
              <Select
                label="Category"
                placeholder="Select category"
                selectedKeys={formData.category ? [formData.category] : []}
                onSelectionChange={(keys) =>
                  handleInputChange("category", Array.from(keys)[0])
                }
                isRequired
              >
                {categoriesData?.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <Input
              id="emailSubject"
              label="Email Subject"
              placeholder="Enter email subject"
              value={formData.subject}
              onValueChange={(value) => handleInputChange("subject", value)}
              isRequired
            />

            {/* Content Editor */}
            <div className="space-y-2">
              <label className="text-sm font-medium">HTML Content *</label>
              <Textarea
                id="htmlContent"
                placeholder="Enter HTML content for the email..."
                value={formData.htmlContent}
                onValueChange={(value) =>
                  handleInputChange("htmlContent", value)
                }
                minRows={12}
                classNames={{
                  input: "font-mono text-sm",
                }}
              />
            </div>

            <Textarea
              label="Plain Text Content (Optional)"
              placeholder="Enter plain text version..."
              value={formData.textContent}
              onValueChange={(value) => handleInputChange("textContent", value)}
              minRows={6}
            />

            {/* Settings */}
            <div className="flex gap-4">
              <Switch
                isSelected={formData.isDefault}
                onValueChange={(value) => handleInputChange("isDefault", value)}
              >
                Set as Default Template
              </Switch>
              <Switch
                isSelected={formData.isActive}
                onValueChange={(value) => handleInputChange("isActive", value)}
              >
                Active
              </Switch>
            </div>
          </div>
        </Tab>

        <Tab key="variables" title="Variables">
          <div className="space-y-4 mt-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Template Variables</h3>
              <p className="text-gray-600 text-sm mb-4">
                Define variables that can be replaced in your email content
                using {`{{variable_name}}`} syntax.
              </p>
            </div>

            {/* Available Variables from Database */}
            {formData.category && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">
                        📊 Available Database Variables
                      </h4>
                      <p className="text-sm text-gray-600">
                        Variables automatically populated from your database for
                        &quot;{formData.category}&quot; templates.
                      </p>
                    </div>
                    {variablesLoading && <Spinner size="sm" />}
                  </div>
                </CardHeader>
                {variablesLoading ? (
                  <CardBody>
                    <div className="flex justify-center py-4">
                      <Spinner />
                    </div>
                  </CardBody>
                ) : availableVariables && availableVariables.length > 0 ? (
                  <CardBody>
                    <div className="grid grid-cols-1 gap-3">
                      {availableVariables.map((variable) => (
                        <div
                          key={variable.name}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Chip
                                size="sm"
                                variant="flat"
                                color={
                                  variable.required ? "primary" : "default"
                                }
                                className="font-mono"
                              >
                                {`{{${variable.name}}}`}
                              </Chip>
                              {variable.required && (
                                <Chip size="tiny" color="danger" variant="flat">
                                  Required
                                </Chip>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              {variable.description}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="flat"
                              color="primary"
                              onPress={() =>
                                insertVariable(variable.name, "subject")
                              }
                            >
                              + Subject
                            </Button>
                            <Button
                              size="sm"
                              variant="flat"
                              color="secondary"
                              onPress={() =>
                                insertVariable(variable.name, "htmlContent")
                              }
                            >
                              + Content
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-700">
                        💡 <strong>Database Variables:</strong> These variables
                        are automatically populated from your database when
                        emails are sent. Click the buttons to insert them into
                        your subject or content.
                      </p>
                    </div>
                  </CardBody>
                ) : (
                  <CardBody>
                    <div className="text-center py-4 text-gray-500">
                      No database variables available for this category.
                    </div>
                  </CardBody>
                )}
              </Card>
            )}

            {/* Add Custom Variable */}
            <Card>
              <CardHeader>
                <h4 className="font-medium">Add New Variable</h4>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Variable Name"
                    placeholder="e.g., user_name"
                    value={newVariable.name}
                    onValueChange={(value) =>
                      setNewVariable((prev) => ({ ...prev, name: value }))
                    }
                  />
                  <Input
                    label="Description"
                    placeholder="What this variable represents"
                    value={newVariable.description}
                    onValueChange={(value) =>
                      setNewVariable((prev) => ({
                        ...prev,
                        description: value,
                      }))
                    }
                  />
                  <Input
                    label="Default Value"
                    placeholder="Default value"
                    value={newVariable.defaultValue}
                    onValueChange={(value) =>
                      setNewVariable((prev) => ({
                        ...prev,
                        defaultValue: value,
                      }))
                    }
                  />
                </div>
                <div className="flex justify-end mt-4">
                  <Button color="primary" size="sm" onPress={addVariable}>
                    <Plus className="w-4 h-4" />
                    Add Variable
                  </Button>
                </div>
              </CardBody>
            </Card>

            {/* Custom Variables List */}
            <div className="space-y-2">
              <h4 className="font-medium">📝 Custom Variables</h4>
              {formData.variables.map((variable, index) => (
                <Card key={index}>
                  <CardBody>
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Chip size="sm" variant="flat" className="font-mono">
                            {`{{${variable.name}}}`}
                          </Chip>
                          <span className="font-medium">{variable.name}</span>
                        </div>
                        {variable.description && (
                          <p className="text-sm text-gray-600 mt-1">
                            {variable.description}
                          </p>
                        )}
                        {variable.defaultValue && (
                          <p className="text-sm text-gray-500">
                            Default: {variable.defaultValue}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="flat"
                          color="primary"
                          onPress={() =>
                            insertVariable(variable.name, "subject")
                          }
                        >
                          + Subject
                        </Button>
                        <Button
                          size="sm"
                          variant="flat"
                          color="secondary"
                          onPress={() =>
                            insertVariable(variable.name, "htmlContent")
                          }
                        >
                          + Content
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          color="danger"
                          onPress={() => removeVariable(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}

              {formData.variables.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No custom variables defined. Add custom variables for specific
                  use cases.
                </div>
              )}
            </div>
          </div>
        </Tab>

        <Tab key="design" title="Design">
          <div className="space-y-4 mt-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">Design Settings</h3>
              <p className="text-gray-600 text-sm mb-4">
                Customize the appearance of your email template.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Background Color"
                type="color"
                value={formData.designSettings.backgroundColor}
                onValueChange={(value) =>
                  handleDesignChange("backgroundColor", value)
                }
              />
              <Input
                label="Primary Color"
                type="color"
                value={formData.designSettings.primaryColor}
                onValueChange={(value) =>
                  handleDesignChange("primaryColor", value)
                }
              />
              <Select
                label="Font Size"
                selectedKeys={[formData.designSettings.fontSize]}
                onSelectionChange={(keys) =>
                  handleDesignChange("fontSize", Array.from(keys)[0])
                }
              >
                <SelectItem key="12px">12px</SelectItem>
                <SelectItem key="14px">14px</SelectItem>
                <SelectItem key="16px">16px</SelectItem>
                <SelectItem key="18px">18px</SelectItem>
                <SelectItem key="20px">20px</SelectItem>
              </Select>
              <Select
                label="Font Family"
                selectedKeys={[formData.designSettings.fontFamily]}
                onSelectionChange={(keys) =>
                  handleDesignChange("fontFamily", Array.from(keys)[0])
                }
              >
                <SelectItem key="Arial, sans-serif">Arial</SelectItem>
                <SelectItem key="Helvetica, sans-serif">Helvetica</SelectItem>
                <SelectItem key="Georgia, serif">Georgia</SelectItem>
                <SelectItem key="Times New Roman, serif">
                  Times New Roman
                </SelectItem>
                <SelectItem key="Verdana, sans-serif">Verdana</SelectItem>
              </Select>
            </div>
          </div>
        </Tab>
      </Tabs>

      {/* Action Buttons */}
      <Divider />
      <div className="flex justify-end gap-2">
        <Button
          variant="light"
          onPress={onCancel}
          isDisabled={saveTemplateMutation.isPending}
        >
          Cancel
        </Button>
        <Button
          color="primary"
          type="submit"
          startContent={
            saveTemplateMutation.isPending ? (
              <Spinner size="sm" />
            ) : (
              <Save className="w-4 h-4" />
            )
          }
          isDisabled={saveTemplateMutation.isPending}
        >
          {template ? "Update Template" : "Create Template"}
        </Button>
      </div>
    </form>
  );
}
