"use client";
import React, { useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Textarea,
  Select,
  SelectItem,
  Switch,
  Divider,
} from "@heroui/react";
import { Copy, FileText, AlertCircle } from "lucide-react";

const CloneModal = ({ isOpen, onClose, onClone, template }) => {
  const [cloneData, setCloneData] = useState({
    reportName: template ? `${template.reportName} (Copy)` : "",
    description: template?.description || "",
    category: template?.category || "general",
    includeQuestions: true,
    includeSettings: true,
    status: "draft",
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleClone = async () => {
    if (!cloneData.reportName.trim()) {
      return;
    }

    setIsLoading(true);
    try {
      await onClone({
        ...template,
        _id: undefined,
        reportName: cloneData.reportName.trim(),
        description: cloneData.description.trim(),
        category: cloneData.category,
        status: cloneData.status,
        questions: cloneData.includeQuestions ? template.questions : [],
        settings: cloneData.includeSettings ? template.settings : {},
        stats: {
          totalViews: 0,
          totalSubmissions: 0,
          completionRate: 0,
          averageTimeToComplete: 0,
        },
        clonedFrom: template._id,
        createdAt: undefined,
        updatedAt: undefined,
      });
      onClose();
      // Reset form
      setCloneData({
        reportName: template ? `${template.reportName} (Copy)` : "",
        description: template?.description || "",
        category: template?.category || "general",
        includeQuestions: true,
        includeSettings: true,
        status: "draft",
      });
    } catch (error) {
      console.error("Clone failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const categories = [
    { key: "general", label: "General" },
    { key: "hr", label: "Human Resources" },
    { key: "finance", label: "Finance" },
    { key: "operations", label: "Operations" },
    { key: "marketing", label: "Marketing" },
    { key: "sales", label: "Sales" },
    { key: "customer-service", label: "Customer Service" },
    { key: "it", label: "IT & Technology" },
    { key: "compliance", label: "Compliance" },
    { key: "feedback", label: "Feedback" },
  ];

  const statusOptions = [
    { key: "draft", label: "Draft" },
    { key: "active", label: "Active" },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      scrollBehavior="inside"
      classNames={{
        base: "max-h-[90vh]",
        body: "py-6",
      }}
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Copy className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Clone Report Template</h3>
              <p className="text-sm text-gray-500 font-normal">
                Create a copy of &quot;{template?.reportName}&quot;
              </p>
            </div>
          </div>
        </ModalHeader>

        <ModalBody>
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-gray-600" />
                <h4 className="font-medium text-gray-900">Basic Information</h4>
              </div>

              <Input
                label="Report Name"
                placeholder="Enter the name for the cloned report"
                value={cloneData.reportName}
                onChange={(e) =>
                  setCloneData({ ...cloneData, reportName: e.target.value })
                }
                isRequired
                description="This will be the name of your new report template"
              />

              <Textarea
                label="Description"
                placeholder="Enter a description for the cloned report (optional)"
                value={cloneData.description}
                onChange={(e) =>
                  setCloneData({ ...cloneData, description: e.target.value })
                }
                maxRows={3}
                description="Provide a brief description of what this report is for"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Category"
                  placeholder="Select a category"
                  selectedKeys={[cloneData.category]}
                  onSelectionChange={(keys) =>
                    setCloneData({
                      ...cloneData,
                      category: Array.from(keys)[0],
                    })
                  }
                >
                  {categories.map((category) => (
                    <SelectItem key={category.key} value={category.key}>
                      {category.label}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label="Initial Status"
                  placeholder="Select initial status"
                  selectedKeys={[cloneData.status]}
                  onSelectionChange={(keys) =>
                    setCloneData({ ...cloneData, status: Array.from(keys)[0] })
                  }
                >
                  {statusOptions.map((status) => (
                    <SelectItem key={status.key} value={status.key}>
                      {status.label}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            </div>

            <Divider />

            {/* Clone Options */}
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900 flex items-center gap-2">
                <Copy className="w-4 h-4 text-gray-600" />
                What to Include
              </h4>

              <div className="space-y-4">
                <div className="flex items-start justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <Switch
                        isSelected={cloneData.includeQuestions}
                        onValueChange={(value) =>
                          setCloneData({
                            ...cloneData,
                            includeQuestions: value,
                          })
                        }
                      />
                      <div>
                        <p className="font-medium text-sm">Include Questions</p>
                        <p className="text-xs text-gray-500">
                          Copy all questions from the original template
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400 bg-white px-2 py-1 rounded">
                    {template?.questions?.length || 0} questions
                  </div>
                </div>

                <div className="flex items-start justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <Switch
                        isSelected={cloneData.includeSettings}
                        onValueChange={(value) =>
                          setCloneData({ ...cloneData, includeSettings: value })
                        }
                      />
                      <div>
                        <p className="font-medium text-sm">Include Settings</p>
                        <p className="text-xs text-gray-500">
                          Copy display settings, themes, and configurations
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Warning */}
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-amber-800">Note:</p>
                <p className="text-amber-700">
                  The cloned template will be created as a new, independent
                  template. Response data and statistics will not be copied.
                </p>
              </div>
            </div>
          </div>
        </ModalBody>

        <ModalFooter>
          <Button
            color="danger"
            variant="flat"
            onPress={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            color="primary"
            onPress={handleClone}
            isLoading={isLoading}
            disabled={!cloneData.reportName.trim()}
            startContent={!isLoading && <Copy className="w-4 h-4" />}
          >
            {isLoading ? "Cloning..." : "Clone Template"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default CloneModal;
