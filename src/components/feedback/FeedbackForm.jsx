"use client";
import React, { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { createFeedbackTemplate } from "@/utils/metaData";
import { useAuth } from "@/lib/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import apiClient from "@/lib/api/apiClient";
import { toast } from "sonner";
import {
  Button,
  Spinner,
  Card,
  CardBody,
  CardHeader,
  Input,
  Textarea,
  Select,
  SelectItem,
  Chip,
  Switch,
  Divider,
} from "@heroui/react";
import {
  Save,
  Plus,
  Trash2,
  Eye,
  Settings,
  FileText,
  Tag,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  Type,
  AlignLeft,
  ChevronDown,
  List,
  RadioIcon as Circle,
  CheckSquare,
  Star,
  Hash,
  Percent,
  CalendarDays,
  Timer,
  Upload,
  PenTool,
  MapPin,
} from "lucide-react";

import {
  QUESTION_TYPES,
  validateReportTemplate,
  sanitizeTemplate,
  getErrorMessages,
  cleanValidationForType,
} from "@/utils/reportValidation";

// Disable scroll wheel on number inputs
const handleNumberInputWheel = (e) => {
  e.target.blur();
};

// Enhanced question types with specific icons
const QUESTION_TYPE_ICONS = {
  text: Type,
  textarea: AlignLeft,
  select: ChevronDown,
  multiselect: List,
  radio: Circle,
  checkbox: CheckSquare,
  rating: Star,
  number: Hash,
  percentage: Percent,
  date: Calendar,
  time: Clock,
  datetime: CalendarDays,
  file: Upload,
  signature: PenTool,
  location: MapPin,
};

// Helper function to get clean validation object for question type
const getCleanValidation = (questionType, currentValidation = {}) => {
  return cleanValidationForType(questionType, currentValidation);
};

// Question form component
const QuestionForm = ({ question, onUpdate, onDelete, index }) => {
  const [isExpanded, setIsExpanded] = useState(question.isNew || false);
  const [selectedFileTypes, setSelectedFileTypes] = useState(
    new Set(question.validation?.allowedFileTypes || [])
  );

  // Sync local state when question changes (for editing existing questions)
  React.useEffect(() => {
    const allowedTypes = question.validation?.allowedFileTypes || [];
    setSelectedFileTypes(new Set(allowedTypes));
  }, [question.validation?.allowedFileTypes]);

  // Clean up validation when question type changes
  React.useEffect(() => {
    if (question.validation && Object.keys(question.validation).length > 0) {
      const cleanValidation = getCleanValidation(
        question.type,
        question.validation
      );

      // Only update if the validation actually changed
      const currentValidationStr = JSON.stringify(question.validation);
      const cleanValidationStr = JSON.stringify(cleanValidation);

      if (currentValidationStr !== cleanValidationStr) {
        console.log(
          `Cleaning validation for type change to "${question.type}":`,
          {
            before: question.validation,
            after: cleanValidation,
          }
        );
        handleFieldChange("validation", cleanValidation);
      }
    }
  }, [question.type]);

  const handleFieldChange = (field, value) => {
    console.log(`Question ${question.id} - Updating field "${field}":`, value);

    // Handle numeric fields properly
    let processedValue = value;
    if (field === "target" || field === "marks") {
      // Convert to number if it's a valid number, otherwise keep as undefined
      processedValue =
        value === "" || value === undefined ? undefined : parseFloat(value);
      if (isNaN(processedValue)) {
        processedValue = undefined;
      }
    }

    onUpdate(question.id, { ...question, [field]: processedValue });
  };

  const handleValidationChange = (updates) => {
    // Get current validation and merge with updates
    const newValidation = { ...question.validation, ...updates };

    // Clean validation to only include fields valid for this question type
    const cleanValidation = getCleanValidation(question.type, newValidation);

    console.log(
      `Question ${question.id} - Updating validation for type "${question.type}":`,
      cleanValidation
    );
    handleFieldChange("validation", cleanValidation);
  };

  const handleOptionChange = (optIndex, value) => {
    const newOptions = [...(question.options || [])];
    newOptions[optIndex] = {
      label: value,
      value: value.toLowerCase().replace(/\s+/g, "_"),
    };
    handleFieldChange("options", newOptions);
  };

  const addOption = () => {
    const newOptions = [...(question.options || []), { label: "", value: "" }];
    handleFieldChange("options", newOptions);
  };

  const removeOption = (optIndex) => {
    const newOptions = question.options.filter((_, i) => i !== optIndex);
    handleFieldChange("options", newOptions);
  };

  const questionType = QUESTION_TYPES[question.type];
  const Icon = QUESTION_TYPE_ICONS[question.type] || FileText;
  console.log(question);
  return (
    <Card className="w-full">
      <CardHeader
        className="cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-lg">
              <span className="text-sm font-medium text-primary">
                {index + 1}
              </span>
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                {question.title || `Question ${index + 1}`}
              </h3>
              <p className="text-sm text-gray-600 flex items-center gap-2">
                <Icon size={14} />
                {questionType?.label || "Unknown Type"}
                {question.required && (
                  <Chip size="sm" color="warning" variant="flat">
                    Required
                  </Chip>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="light"
              color="danger"
              onPress={() => onDelete(question.id)}
              isIconOnly>
              <Trash2 size={16} />
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Question Title"
              placeholder="Enter your question"
              value={question.title || ""}
              onChange={(e) => handleFieldChange("title", e.target.value)}
              isRequired
            />

            <Select
              label="Question Type"
              placeholder="Select question type"
              selectedKeys={question.type ? [question.type] : []}
              onSelectionChange={(keys) =>
                handleFieldChange("type", Array.from(keys)[0])
              }
              isRequired>
              {Object.entries(QUESTION_TYPES).map(([key, config]) => {
                const IconComponent = QUESTION_TYPE_ICONS[key] || FileText;
                return (
                  <SelectItem
                    key={key}
                    value={key}
                    startContent={<IconComponent size={16} />}>
                    {config.label}
                  </SelectItem>
                );
              })}
            </Select>
          </div>

          <Textarea
            label="Description (Optional)"
            placeholder="Add a description for this question"
            value={question.description || ""}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            minRows={2}
          />

          <Input
            label="Placeholder Text (Optional)"
            placeholder="Enter placeholder text"
            value={question.placeholder || ""}
            onChange={(e) => handleFieldChange("placeholder", e.target.value)}
          />

          <div className="flex items-center gap-4">
            <Switch
              isSelected={question.required || false}
              onValueChange={(value) => handleFieldChange("required", value)}>
              Required Field
            </Switch>
          </div>

          {questionType?.hasOptions && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Options</h4>
                <Button
                  size="sm"
                  variant="flat"
                  onPress={addOption}
                  startContent={<Plus size={16} />}>
                  Add Option
                </Button>
              </div>

              {(question.options || []).map((option, optIndex) => (
                <div key={optIndex} className="flex items-center gap-2">
                  <Input
                    placeholder="Option text"
                    value={option.label || ""}
                    onChange={(e) =>
                      handleOptionChange(optIndex, e.target.value)
                    }
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="light"
                    color="danger"
                    onPress={() => removeOption(optIndex)}
                    isIconOnly>
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Validation Settings */}
          {questionType?.validation && questionType.validation.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium">Validation Settings</h4>

              {/* Rating Scale Validation */}
              {question.type === "rating" && (
                <Input
                  type="number"
                  label="Rating Scale (Number of Stars)"
                  placeholder="5"
                  value={question.validation?.ratingScale || ""}
                  onChange={(e) =>
                    handleValidationChange({
                      ratingScale: parseInt(e.target.value) || 5,
                    })
                  }
                  onWheel={handleNumberInputWheel}
                  min={2}
                  max={10}
                />
              )}

              {/* Number Field Validation */}
              {question.type === "number" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Input
                    type="number"
                    label="Minimum Value"
                    placeholder="0"
                    value={question.validation?.min || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        min: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                  />
                  <Input
                    type="number"
                    label="Maximum Value"
                    placeholder="100"
                    value={question.validation?.max || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        max: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                  />
                  <Input
                    type="number"
                    label="Step"
                    placeholder="1"
                    value={question.validation?.step || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        step: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                  />
                </div>
              )}

              {/* Percentage Field Validation */}
              {question.type === "percentage" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Input
                      type="number"
                      label="Minimum Percentage"
                      placeholder="0"
                      value={question.validation?.min || ""}
                      onChange={(e) =>
                        handleValidationChange({
                          min: e.target.value
                            ? Math.max(
                                0,
                                Math.min(100, parseFloat(e.target.value))
                              )
                            : undefined,
                        })
                      }
                      onWheel={handleNumberInputWheel}
                      min={0}
                      max={100}
                      endContent={<span className="text-gray-500">%</span>}
                    />
                    <Input
                      type="number"
                      label="Maximum Percentage"
                      placeholder="100"
                      value={question.validation?.max || ""}
                      onChange={(e) =>
                        handleValidationChange({
                          max: e.target.value
                            ? Math.max(
                                0,
                                Math.min(100, parseFloat(e.target.value))
                              )
                            : undefined,
                        })
                      }
                      onWheel={handleNumberInputWheel}
                      min={0}
                      max={100}
                      endContent={<span className="text-gray-500">%</span>}
                    />
                    <Input
                      type="number"
                      label="Step"
                      placeholder="1"
                      value={question.validation?.step || ""}
                      onChange={(e) =>
                        handleValidationChange({
                          step: e.target.value
                            ? Math.max(0.01, parseFloat(e.target.value))
                            : undefined,
                        })
                      }
                      onWheel={handleNumberInputWheel}
                      min={0.01}
                      max={100}
                    />
                  </div>
                  <Switch
                    isSelected={question.validation?.allowDecimals !== false}
                    onValueChange={(value) =>
                      handleValidationChange({
                        allowDecimals: value,
                      })
                    }>
                    Allow Decimal Values
                  </Switch>
                </div>
              )}

              {/* Date/DateTime Validation */}
              {(question.type === "date" || question.type === "datetime") && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    type="date"
                    label="Minimum Date"
                    value={question.validation?.minDate || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        minDate: e.target.value,
                      })
                    }
                  />
                  <Input
                    type="date"
                    label="Maximum Date"
                    value={question.validation?.maxDate || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        maxDate: e.target.value,
                      })
                    }
                  />
                </div>
              )}

              {/* Text/Textarea Length Validation */}
              {(question.type === "text" || question.type === "textarea") && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    type="number"
                    label="Minimum Length"
                    placeholder="0"
                    value={question.validation?.minLength || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        minLength: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                    min={0}
                  />
                  <Input
                    type="number"
                    label="Maximum Length"
                    placeholder={question.type === "text" ? "500" : "2000"}
                    value={question.validation?.maxLength || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        maxLength: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                    min={1}
                  />
                </div>
              )}

              {/* File Upload Validation */}
              {question.type === "file" && (
                <div className="space-y-3">
                  <Input
                    type="number"
                    label="Maximum File Size (MB)"
                    placeholder="10"
                    value={question.validation?.maxFileSize || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        maxFileSize: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                    min={1}
                  />
                  <Select
                    label="Allowed File Types"
                    placeholder="Select allowed file types"
                    selectionMode="multiple"
                    selectedKeys={selectedFileTypes}
                    onSelectionChange={(keys) => {
                      const selectedArray = Array.from(keys);
                      setSelectedFileTypes(new Set(selectedArray));

                      // Update validation with selected types
                      handleValidationChange({
                        allowedFileTypes: selectedArray,
                      });

                      console.log("File types updated:", selectedArray);
                    }}
                    description="Select one or more file types that users can upload"
                    className="max-w-xs">
                    {QUESTION_TYPES.file.allowedTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.toUpperCase()}
                      </SelectItem>
                    ))}
                  </Select>
                  <Switch
                    isSelected={question.validation?.allowMultiple || false}
                    onValueChange={(value) =>
                      handleValidationChange({
                        allowMultiple: value,
                      })
                    }>
                    Allow Multiple Files
                  </Switch>
                </div>
              )}

              {/* Multi-selection Validation */}
              {(question.type === "multiselect" ||
                question.type === "checkbox") && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    type="number"
                    label="Minimum Selections"
                    placeholder="1"
                    value={question.validation?.minSelections || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        minSelections: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                    min={0}
                  />
                  <Input
                    type="number"
                    label="Maximum Selections"
                    placeholder="5"
                    value={question.validation?.maxSelections || ""}
                    onChange={(e) =>
                      handleValidationChange({
                        maxSelections: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                    onWheel={handleNumberInputWheel}
                    min={1}
                  />
                </div>
              )}

              {/* Text Pattern Validation */}
              {question.type === "text" && (
                <Input
                  label="Pattern (Regex)"
                  placeholder="^[a-zA-Z0-9]+$"
                  value={question.validation?.pattern || ""}
                  onChange={(e) =>
                    handleValidationChange({
                      pattern: e.target.value,
                    })
                  }
                />
              )}
            </div>
          )}

          {/* Question Scoring Section */}
          <div className="space-y-3">
            <h4 className="font-medium">Question Scoring & Targets</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="number"
                label="Target (optional)"
                placeholder={
                  question.type === "percentage" ? "%" : "Numeric target"
                }
                value={
                  question.target !== undefined ? String(question.target) : ""
                }
                onChange={(e) => handleFieldChange("target", e.target.value)}
                onWheel={handleNumberInputWheel}
                min={question.type === "percentage" ? 0 : undefined}
                max={question.type === "percentage" ? 100 : undefined}
                endContent={
                  question.type === "percentage" ? (
                    <span className="text-gray-500">%</span>
                  ) : null
                }
                description={
                  question.type === "percentage"
                    ? "Target percentage (0-100%)"
                    : "Numeric target or goal for this question"
                }
              />
              <Input
                type="number"
                label="Marks / Weight (optional)"
                placeholder="e.g. 10"
                value={
                  question.marks !== undefined
                    ? String(question.marks)
                    : question.weight !== undefined
                    ? String(question.weight)
                    : ""
                }
                onChange={(e) => handleFieldChange("marks", e.target.value)}
                onWheel={handleNumberInputWheel}
                min={0}
                description="Points or weight assigned to this question"
              />
            </div>
          </div>

          <Divider />
        </CardBody>
      )}
    </Card>
  );
};

// Main ReportForm component
const FeedbackForm = ({ id }) => {
  const router = useRouter();
  const { permissions, user } = useAuth();

  console.log("ReportForm rendered with ID:", id);

  const [formData, setFormData] = useState({
    feedbackName: "",
    description: "",
    status: "draft",
    tags: [],
    questions: [],
  });

  const [tagInput, setTagInput] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  // Debug current form data
  React.useEffect(() => {
    console.log("Current form data:", formData);
  }, [formData]);

  // Fetch single template for editing
  const {
    data: reportTemplate,
    isLoading: isLoadingData,
    error: templateError,
  } = useQuery({
    queryKey: ["feedback-template", id],
    queryFn: async () => {
      if (!id) return null;
      console.log("Fetching template with ID:", id);
      const response = await apiClient.get(`feedback-templates/${id}`);
      console.log("Template API response:", response.data);
      return response.data.result;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
  console.log(reportTemplate, "feebackTemplate add data");

  const createTemplateMutation = useMutation({
    mutationFn: async (templateData) => {
      const payload = {
        ...templateData,
        createdBy: templateData.createdBy || user?._id || user?.id,
      };
      const response = await apiClient.post("feedback-templates", payload);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Feedback template created successfully!", {
        description: data?.result?.feedbackName
          ? `Template "${data.result.feedbackName}" has been created.`
          : undefined,
      });
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to create feedback template";
      toast.error("Failed to create feedback template", {
        description: message,
      });
    },
  });

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: async (templateData) => {
      const payload = {
        ...templateData,
        updatedBy: user?._id || user?.id,
      };
      const response = await apiClient.put(`feedback-templates/${id}`, payload);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Feedback template updated successfully!");
    },
    onError: (error) => {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Failed to update template";
      toast.error("Failed to update feedback template", {
        description: message,
      });
    },
  });

  const createTemplate = createTemplateMutation.mutateAsync;
  const updateTemplate = updateTemplateMutation.mutateAsync;

  const isLoading =
    createTemplateMutation.isPending || updateTemplateMutation.isPending;
  const canCreate = permissions?.hasPermission?.("feedback-template.create");
  const canUpdate = permissions?.hasPermission?.("feedback-template.edit");

  // Enhanced form validation using comprehensive validation system
  const validation = useMemo(() => {
    const templateForValidation = {
      ...formData,
      reportName: formData.feedbackName,
    };

    const validationResult = validateReportTemplate(templateForValidation);
    const mappedErrors = validationResult.errors.map((error) => ({
      ...error,
      field: error.field === "reportName" ? "feedbackName" : error.field,
      message:
        error.message === "Report title is required"
          ? "Feedback title is required"
          : error.message,
    }));

    return {
      isValid: validationResult.isValid,
      errors: getErrorMessages(mappedErrors),
      fieldErrors: mappedErrors.reduce((acc, error) => {
        const field = error.field || "general";
        if (!acc[field]) acc[field] = [];
        acc[field].push(error.message);
        return acc;
      }, {}),
    };
  }, [formData]);

  // Handle form field changes
  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  // Question management
  const addQuestion = useCallback(() => {
    const newQuestion = {
      id: `question_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: "",
      type: "text",
      required: false,
      options: [],
      validation: {}, // Initialize empty validation object
      metadata: {}, // Initialize empty metadata object
      target: undefined,
      marks: undefined,
      order: formData.questions.length,
      isNew: true,
    };

    handleFieldChange("questions", [...formData.questions, newQuestion]);
  }, [formData.questions, handleFieldChange]);

  const updateQuestion = useCallback(
    (questionId, updatedQuestion) => {
      console.log(`Updating question ${questionId}:`, updatedQuestion);
      const newQuestions = formData.questions.map((q) =>
        q.id === questionId ? { ...updatedQuestion, isNew: false } : q
      );
      console.log("New questions array:", newQuestions);
      handleFieldChange("questions", newQuestions);
    },
    [formData.questions, handleFieldChange]
  );

  const deleteQuestion = useCallback(
    (questionId) => {
      const newQuestions = formData.questions.filter(
        (q) => q.id !== questionId
      );
      handleFieldChange("questions", newQuestions);
    },
    [formData.questions, handleFieldChange]
  );

  // Tag management
  const addTag = useCallback(() => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      handleFieldChange("tags", [...formData.tags, tagInput.trim()]);
      setTagInput("");
    }
  }, [tagInput, formData.tags, handleFieldChange]);

  const removeTag = useCallback(
    (tagToRemove) => {
      handleFieldChange(
        "tags",
        formData.tags.filter((tag) => tag !== tagToRemove)
      );
    },
    [formData.tags, handleFieldChange]
  );

  // Handle save/update
  const handleSave = useCallback(async () => {
    if (!validation.isValid) {
      toast.error("Please fix the following errors:", {
        description: validation.errors.join(", "),
      });
      return;
    }

    // Clean up questions data structure before saving
    const cleanedQuestions = formData.questions.map((q, index) => ({
      ...q,
      order: index,
      isNew: undefined, // Remove UI-specific field
      // Ensure target and marks are included and properly typed
      target:
        q.target !== undefined && q.target !== ""
          ? parseFloat(q.target)
          : undefined,
      marks:
        q.marks !== undefined && q.marks !== ""
          ? parseFloat(q.marks)
          : undefined,
    }));

    // Sanitize and prepare payload
    const sanitizedData = sanitizeTemplate({
      ...formData,
      questions: cleanedQuestions,
    });

    // Debug: Log the questions with validation data
    console.log("=== SAVE DEBUG ===");
    console.log("Form data questions before sanitization:", formData.questions);

    // Check validation data specifically
    formData.questions.forEach((q, idx) => {
      console.log(`Question ${idx + 1} (${q.title || "Untitled"}):`, {
        type: q.type,
        target: q.target,
        marks: q.marks,
        validation: q.validation,
      });
    });

    // Check sanitized validation data
    sanitizedData.questions.forEach((q, idx) => {
      if (q.validation && Object.keys(q.validation).length > 0) {
        console.log(
          `Sanitized Question ${idx + 1} (${q.title}) validation:`,
          q.validation
        );
      }
    });

    const payload = {
      ...sanitizedData,
      createdBy: user?._id || user?.id,
      updatedBy: user?._id || user?.id,
    };

    console.log(
      "Payload questions with target and marks:",
      payload.questions?.map((q) => ({
        title: q.title,
        type: q.type,
        target: q.target,
        marks: q.marks,
        validation: q.validation,
      }))
    );

    try {
      if (id) {
        await updateTemplate(payload);
      } else {
        await createTemplate(payload);

        // Reset form after successful creation
        setFormData({
          feedbackName: "",
          description: "",
          status: "draft",
          tags: [],
          questions: [],
        });
      }
    } catch (error) {
      // Error handling is done in the hook
      console.error("Save error:", error);
    }
  }, [validation, formData, id, user, createTemplate, updateTemplate]);

  // Load existing data for editing
  React.useEffect(() => {
    if (id && reportTemplate) {
      console.log("Loading template data for editing:", reportTemplate);

      const loadedFormData = {
        feedbackName: reportTemplate.feedbackName || "",
        description: reportTemplate.description || "",
        status: reportTemplate.status || "draft",
        tags: reportTemplate.tags || [],
        questions: (reportTemplate.questions || []).map((q) => {
          let validation = q.validation || {};
          let metadata = q.metadata || {};

          if (q.type === "file" && q.metadata) {
            const hasLegacyValidation =
              q.metadata.maxFileSize ||
              q.metadata.allowedFileTypes ||
              q.metadata.allowMultiple;

            if (hasLegacyValidation) {
              console.log(
                "Migrating legacy file validation for question:",
                q.title
              );

              // Move validation from metadata to validation
              validation = {
                ...validation,
                ...(q.metadata.maxFileSize && {
                  maxFileSize: q.metadata.maxFileSize,
                }),
                ...(q.metadata.allowedFileTypes && {
                  allowedFileTypes: q.metadata.allowedFileTypes,
                }),
                ...(q.metadata.allowMultiple !== undefined && {
                  allowMultiple: q.metadata.allowMultiple,
                }),
              };

              // Clean metadata
              metadata = { ...q.metadata };
              delete metadata.maxFileSize;
              delete metadata.allowedFileTypes;
              delete metadata.allowMultiple;
            }
          }

          return {
            ...q,
            id:
              q._id ||
              q.id ||
              `question_${Date.now()}_${Math.random()
                .toString(36)
                .substr(2, 9)}`,
            validation,
            metadata,
            options: q.options || [],
            isNew: false,
          };
        }),
      };

      console.log("Setting form data:", loadedFormData);
      setFormData(loadedFormData);
    }
  }, [id, reportTemplate]);

  // Handle template loading error
  React.useEffect(() => {
    if (templateError) {
      console.error("Template loading error:", templateError);
      toast.error("Failed to load template", {
        description:
          templateError.message || "Could not fetch report template data",
      });
    }
  }, [templateError]);

  if (isLoadingData) {
    return (
      <ListLayout
        metaData={createFeedbackTemplate}
        showBack={true}
        showHome={true}>
        <div className="flex justify-center items-center py-12">
          <Spinner size="lg" />
          <p className="ml-4 text-gray-600">Loading template...</p>
        </div>
      </ListLayout>
    );
  }

  return (
    <ListLayout
      metaData={createFeedbackTemplate}
      isForm={true}
      isEdit={id}
      showBack={true}
      showHome={true}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <Card>
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Feedback Title"
                placeholder="Enter feedback title"
                value={formData.feedbackName}
                onChange={(e) =>
                  handleFieldChange("feedbackName", e.target.value)
                }
                isRequired
                errorMessage={
                  !formData.feedbackName.trim() ? "Title is required" : ""
                }
                isInvalid={!formData.feedbackName.trim()}
              />

              <Select
                label="Status"
                placeholder="Select status"
                selectedKeys={[formData.status]}
                onSelectionChange={(keys) =>
                  handleFieldChange("status", Array.from(keys)[0])
                }>
                <SelectItem key="draft">Draft</SelectItem>
                <SelectItem key="active">Active</SelectItem>
                <SelectItem key="archived">Archived</SelectItem>
              </Select>
            </div>

            <Textarea
              label="Description (Optional)"
              placeholder="Describe what this feedback template is for"
              value={formData.description}
              onChange={(e) => handleFieldChange("description", e.target.value)}
              minRows={3}
            />

            {/* Tags Section */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Input
                  label="Tags"
                  placeholder="Add tags to categorize this template"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addTag()}
                />
                <Button
                  onPress={addTag}
                  variant="flat"
                  startContent={<Plus size={16} />}>
                  Add
                </Button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag) => (
                    <Chip
                      key={tag}
                      onClose={() => removeTag(tag)}
                      variant="flat"
                      color="primary">
                      {tag}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Questions Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <h2 className="text-xl font-semibold">Questions</h2>
              <div className="flex items-center gap-2">
                <Button
                  onPress={() => setPreviewMode(!previewMode)}
                  variant="flat"
                  startContent={<Eye size={16} />}>
                  {previewMode ? "Edit Mode" : "Preview"}
                </Button>
                <Button
                  onPress={() => {
                    console.log("=== CURRENT FORM DATA ===");
                    console.log(JSON.stringify(formData, null, 2));
                    console.log("=== QUESTIONS WITH VALIDATION ===");
                    formData.questions.forEach((q, idx) => {
                      console.log(
                        `Question ${idx + 1} (${q.title || "Untitled"}):`,
                        {
                          type: q.type,
                          validation: q.validation,
                          metadata: q.metadata,
                        }
                      );
                    });
                  }}
                  variant="flat"
                  color="secondary"
                  size="sm">
                  Debug
                </Button>
                <Button
                  onPress={addQuestion}
                  color="primary"
                  startContent={<Plus size={16} />}>
                  Add Question
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            {formData.questions.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertCircle size={48} className="mx-auto mb-4 opacity-50" />
                <p>
                  No questions added yet. Click Add Question to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {formData.questions.map((question, index) => (
                  <QuestionForm
                    key={question.id}
                    question={question}
                    onUpdate={updateQuestion}
                    onDelete={deleteQuestion}
                    index={index}
                  />
                ))}

                {/* Add Question Button at Bottom */}
                <div className="flex justify-center pt-4 border-t border-gray-200">
                  <Button
                    onPress={addQuestion}
                    color="primary"
                    variant="flat"
                    startContent={<Plus size={16} />}
                    className="w-full max-w-sm">
                    Add Another Question
                  </Button>
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Form Validation Summary */}
        {!validation.isValid && validation.errors.length > 0 && (
          <Card className="border-danger">
            <CardBody>
              <div className="flex items-start gap-3">
                <AlertCircle size={20} className="text-danger mt-0.5" />
                <div>
                  <h3 className="font-medium text-danger mb-2">
                    Please fix the following issues:
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-danger">
                    {validation.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-4 pt-6">
          <Button
            variant="flat"
            onPress={() => router.back()}
            isDisabled={isLoading}>
            Cancel
          </Button>

          <Button
            onPress={handleSave}
            disabled={
              isLoading ||
              !validation.isValid ||
              (!canCreate && !id) ||
              (!canUpdate && id)
            }
            color="primary"
            size="lg"
            variant="solid"
            isLoading={isLoading}
            startContent={!isLoading && <Save size={20} />}
            className="font-medium">
            {isLoading
              ? id
                ? "Updating..."
                : "Saving..."
              : id
              ? "Update Template"
              : "Save Template"}
          </Button>
        </div>
      </div>
    </ListLayout>
  );
};

export default FeedbackForm;
