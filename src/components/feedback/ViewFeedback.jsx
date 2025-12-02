"use client";
import React, { useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { reportTemplate as reportMeta } from "@/utils/metaData";
import { useReportTemplates } from "@/hooks/useReportTemplates";
import { useAuth } from "@/lib/useAuth";
import { QUESTION_TYPES } from "@/utils/reportValidation";
import { format } from "date-fns";
import { PrimaryButton } from "@/components/ui";
import {
  Card,
  CardBody,
  CardHeader,
  Chip,
  Divider,
  Spinner,
  Badge,
  Avatar,
  Progress,
} from "@heroui/react";
import {
  FileText,
  Calendar,
  User,
  MessageSquare,
  Edit,
  Eye,
  CheckCircle,
  AlertTriangle,
  Clock,
  Hash,
  Type,
  List,
  ChevronDown,
  Star,
  Upload,
  MapPin,
  PenTool,
} from "lucide-react";
import { nullable } from "zod";

// Question type icons mapping
const QUESTION_TYPE_ICONS = {
  text: Type,
  textarea: FileText,
  select: ChevronDown,
  multiselect: List,
  radio: CheckCircle,
  checkbox: CheckCircle,
  rating: Star,
  number: Hash,
  date: Calendar,
  time: Clock,
  datetime: Calendar,
  file: Upload,
  signature: PenTool,
  location: MapPin,
};

// Status colors mapping
const STATUS_COLORS = {
  draft: "warning",
  active: "success",
  paused: "secondary",
  archived: "default",
  deleted: "danger",
};

// Define which validation fields are allowed for each question type (same as backend)
const QUESTION_TYPE_VALIDATION_FIELDS = {
  text: ["minLength", "maxLength", "pattern", "errorMessage"],
  textarea: ["minLength", "maxLength", "errorMessage"],
  select: ["errorMessage"],
  multiselect: ["minSelections", "maxSelections", "errorMessage"],
  radio: ["errorMessage"],
  checkbox: ["minSelections", "maxSelections", "errorMessage"],
  rating: ["ratingScale", "ratingLabels", "errorMessage"],
  number: ["min", "max", "step", "errorMessage"],
  date: ["minDate", "maxDate", "errorMessage"],
  time: ["errorMessage"],
  datetime: ["minDate", "maxDate", "errorMessage"],
  file: ["maxFileSize", "allowedFileTypes", "allowMultiple", "errorMessage"],
  signature: ["errorMessage"],
  location: ["errorMessage"],
};

const ViewFeedback = ({ Id = null, isHeaderShow }) => {
  const router = useRouter();
  const { id } = useParams();
  const { permissions, user } = useAuth();
  const { useTemplate } = useReportTemplates({
    resource: "feedback-templates",
  });

  const { data: template, isLoading, error, refetch } = useTemplate(Id || id);

  const groupedQuestions = useMemo(() => {
    if (!template?.questions) return [];
    const groups = [];
    let current = { title: "", items: [] };
    template.questions.forEach((q) => {
      const sec = (q.section || "").trim();
      if (sec !== current.title) {
        if (current.items.length) groups.push(current);
        current = { title: sec, items: [] };
      }
      current.items.push(q);
    });
    if (current.items.length) groups.push(current);
    return groups;
  }, [template]);

  const userId = user?._id || user?.id;
  const createdById = useMemo(() => {
    const owner = template?.createdBy;
    if (!owner) return null;
    if (typeof owner === "object") return owner._id || owner.id || null;
    return owner;
  }, [template]);

  const isCreator = Boolean(
    userId && createdById && String(userId) === String(createdById)
  );
  const canEdit =
    isCreator || permissions?.hasPermission?.("feedback-template.update");

  const actions = (
    <div className="flex items-center gap-3">
      {/* <PrimaryButton
        size="sm"
        onPress={() => router.push(`/report/respond/${id}`)}
        startContent={<Edit className="w-4 h-4" />}
        className="font-medium"
      >
        Fill Report
      </PrimaryButton> */}
      {/* {canEdit && (
        <PrimaryButton
          size="sm"
          variant="flat"
          onPress={() => router.push(`/report/${id}`)}
          startContent={<Eye className="w-4 h-4" />}
          className="font-medium"
        >
          Edit Template
        </PrimaryButton>
      )} */}
    </div>
  );

  return (
    <ListLayout
      metaData={reportMeta}
      showBack={true}
      showHome={true}
      handleRefresh={refetch}
      actions={actions}
      isHeaderShow={isHeaderShow}
      title={
        template?.feedbackName ? `View: ${template.feedbackName}` : undefined
      }>
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-danger text-sm">
            Failed to load feedback template.
          </p>
        </div>
      ) : !template ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Feedback template not found.</p>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto space-y-6 px-3 sm:px-4">
          {/* Template Summary */}
          <Card className="shadow-lg border-0">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Avatar
                  icon={<FileText className="w-6 h-6" />}
                  className="bg-primary/10 text-primary"
                />
                <div className="flex flex-col">
                  <h1 className="text-2xl font-bold text-gray-900">
                    {template.feedbackName}
                  </h1>
                  <p className="text-sm text-gray-500">Feedback Template</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {template.status && (
                    <Badge
                      content=""
                      color={STATUS_COLORS[template.status] || "default"}
                      className="border-none">
                      <Chip
                        size="md"
                        variant="flat"
                        color={STATUS_COLORS[template.status] || "default"}
                        className="capitalize">
                        {template.status}
                      </Chip>
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardBody className="space-y-6 pt-0">
              {template.description && (
                <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-primary">
                  <p className="text-gray-700 leading-relaxed">
                    {template.description}
                  </p>
                </div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-600 font-medium">
                        Questions
                      </p>
                      <p className="text-xl font-bold text-blue-800">
                        {template.questions?.length || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Calendar className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-green-600 font-medium">
                        Created
                      </p>
                      <p className="text-sm font-semibold text-green-800">
                        {template.createdAt
                          ? format(new Date(template.createdAt), "MMM dd, yyyy")
                          : "-"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Edit className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-purple-600 font-medium">
                        Updated
                      </p>
                      <p className="text-sm font-semibold text-purple-800">
                        {template.updatedAt
                          ? format(new Date(template.updatedAt), "MMM dd, yyyy")
                          : "-"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <User className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-orange-600 font-medium">
                        Creator
                      </p>
                      <p className="text-sm font-semibold text-orange-800">
                        {template.createdBy?.name ||
                          template.createdBy?.email ||
                          "System"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tags */}
              {Array.isArray(template.tags) && template.tags.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <Hash className="w-4 h-4" />
                    Tags
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {template.tags.map((tag, index) => (
                      <Chip
                        key={`${tag}-${index}`}
                        size="sm"
                        variant="flat"
                        color="secondary"
                        className="bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                        {tag}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Questions */}
          <Card className="shadow-lg border-0">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    icon={<MessageSquare className="w-5 h-5" />}
                    className="bg-blue-50 text-blue-600"
                    size="sm"
                  />
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Questions
                    </h2>
                    <p className="text-sm text-gray-500">
                      {template.questions?.length || 0} questions configured
                    </p>
                  </div>
                </div>
                {(template.questions?.length || 0) > 0 && (
                  <div className="flex items-center gap-2">
                    <Progress
                      size="sm"
                      value={100}
                      className="max-w-20"
                      color="success"
                    />
                    <span className="text-sm text-gray-500">Complete</span>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardBody className="space-y-6 pt-0">
              {groupedQuestions.length === 0 ? (
                <div className="text-center py-16">
                  <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <MessageSquare className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Questions Yet
                  </h3>
                  <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                    This template doesn&apos;t have any questions configured.
                    Add some questions to get started.
                  </p>
                  {canEdit && (
                    <PrimaryButton
                      onPress={() => router.push(`/feedbacks/${id}`)}>
                      Add Questions
                    </PrimaryButton>
                  )}
                </div>
              ) : (
                <div className="space-y-8">
                  {groupedQuestions.map((group, gIdx) => (
                    <div key={`group_${gIdx}`} className="space-y-6">
                      {group.title && (
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-3 bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-2 rounded-lg border-l-4 border-primary">
                            <div className="w-2 h-2 bg-primary rounded-full"></div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {group.title}
                            </h3>
                          </div>
                          <Divider className="flex-1" />
                        </div>
                      )}

                      <div className="grid gap-4">
                        {group.items.map((q, idx) => {
                          const typeLabel =
                            QUESTION_TYPES[q.type]?.label || q.type;
                          const IconComponent =
                            QUESTION_TYPE_ICONS[q.type] || MessageSquare;
                          const questionNumber =
                            q.order != null ? q.order + 1 : idx + 1;

                          return (
                            <Card
                              key={q._id || `${gIdx}_${idx}`}
                              className="shadow-sm hover:shadow-md transition-shadow border border-gray-200 hover:border-primary/30">
                              <CardBody className="p-6">
                                <div className="flex items-start gap-4">
                                  {/* Question Number & Icon */}
                                  <div className="flex flex-col items-center gap-2">
                                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-semibold text-sm">
                                      {questionNumber}
                                    </div>
                                    <div className="p-2 bg-gray-50 rounded-lg">
                                      <IconComponent className="w-4 h-4 text-gray-600" />
                                    </div>
                                  </div>

                                  {/* Question Content */}
                                  <div className="flex-1 space-y-3">
                                    <div className="flex items-start justify-between gap-4 ">
                                      <div className="flex-1">
                                        <h4 className="font-semibold text-gray-900 text-lg leading-6">
                                          {q.title}
                                        </h4>
                                        {q.description && (
                                          <p className="text-gray-600 mt-2 leading-relaxed">
                                            {q.description}
                                          </p>
                                        )}
                                        {q.helpText && (
                                          <div className="mt-2 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-200">
                                            <p className="text-sm text-blue-800 flex items-start gap-2">
                                              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                              {q.helpText}
                                            </p>
                                          </div>
                                        )}
                                      </div>

                                      {/* Question Badges */}
                                      <div className="flex flex-col gap-2 items-end">
                                        <Chip
                                          size="sm"
                                          variant="flat"
                                          color="primary"
                                          startContent={
                                            <IconComponent className="w-3 h-3" />
                                          }>
                                          {typeLabel}
                                        </Chip>
                                        {q.required && (
                                          <Chip
                                            size="sm"
                                            color="warning"
                                            variant="flat">
                                            Required
                                          </Chip>
                                        )}
                                      </div>
                                    </div>

                                    {/* Question Options */}
                                    {QUESTION_TYPES[q.type]?.hasOptions &&
                                      Array.isArray(q.options) &&
                                      q.options.length > 0 && (
                                        <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                                          <div className="flex items-center gap-2 mb-3">
                                            <List className="w-4 h-4 text-gray-600" />
                                            <span className="font-medium text-gray-900">
                                              Available Options
                                            </span>
                                            <Chip
                                              size="sm"
                                              variant="flat"
                                              color="secondary">
                                              {q.options.length} options
                                            </Chip>
                                          </div>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {q.options.map((opt, i) => (
                                              <div
                                                key={`${q._id || idx}_opt_${i}`}
                                                className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200">
                                                <div className="w-2 h-2 bg-primary rounded-full"></div>
                                                <span className="text-sm text-gray-700">
                                                  {opt.label || opt.value}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                    {/* Validation Rules - Only show relevant fields */}
                                    {(() => {
                                      const allowedValidationFields =
                                        QUESTION_TYPE_VALIDATION_FIELDS[
                                          q.type
                                        ] || ["errorMessage"];
                                      let hasRelevantRules = false;

                                      // Check for relevant validation fields
                                      if (q.validation) {
                                        hasRelevantRules =
                                          allowedValidationFields.some(
                                            (field) => {
                                              return (
                                                q.validation[field] !==
                                                  undefined &&
                                                q.validation[field] !== null &&
                                                q.validation[field] !== ""
                                              );
                                            }
                                          );
                                      }

                                      // Check for relevant metadata fields based on question type (only actual validation-related metadata)
                                      if (!hasRelevantRules && q.metadata) {
                                        // File-related metadata (these are actual validation constraints)
                                        if (q.type === "file") {
                                          hasRelevantRules = [
                                            "maxFileSize",
                                            "allowedFileTypes",
                                          ].some((field) => {
                                            return (
                                              q.metadata[field] !== undefined &&
                                              q.metadata[field] !== null &&
                                              q.metadata[field] !== ""
                                            );
                                          });
                                        }
                                      }

                                      return hasRelevantRules;
                                    })() && (
                                      <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
                                        <div className="flex items-center gap-2 mb-3">
                                          <CheckCircle className="w-4 h-4 text-amber-600" />
                                          <span className="font-medium text-amber-800">
                                            Validation Rules
                                          </span>
                                          <Chip
                                            size="sm"
                                            variant="flat"
                                            color="warning">
                                            {(() => {
                                              const allowedValidationFields =
                                                QUESTION_TYPE_VALIDATION_FIELDS[
                                                  q.type
                                                ] || ["errorMessage"];
                                              let count = 0;

                                              // Count relevant validation fields
                                              if (q.validation) {
                                                allowedValidationFields.forEach(
                                                  (field) => {
                                                    if (
                                                      q.validation[field] !==
                                                        undefined &&
                                                      q.validation[field] !==
                                                        null &&
                                                      q.validation[field] !== ""
                                                    ) {
                                                      count++;
                                                    }
                                                  }
                                                );
                                              }

                                              // Count relevant metadata fields based on question type (only actual validation constraints)
                                              if (
                                                q.metadata &&
                                                q.type === "file"
                                              ) {
                                                // File-related metadata (only for file questions - these are actual validation constraints)
                                                [
                                                  "maxFileSize",
                                                  "allowedFileTypes",
                                                ].forEach((field) => {
                                                  if (
                                                    q.metadata[field] !==
                                                      undefined &&
                                                    q.metadata[field] !==
                                                      null &&
                                                    q.metadata[field] !== ""
                                                  ) {
                                                    count++;
                                                  }
                                                });
                                              }

                                              return count;
                                            })()}{" "}
                                            rules
                                          </Chip>
                                        </div>
                                        <div className="grid gap-2 text-sm text-amber-700">
                                          {/* Text Validation - Only for text/textarea */}
                                          {(q.type === "text" ||
                                            q.type === "textarea") &&
                                            q.validation?.minLength !==
                                              undefined &&
                                            q.validation?.minLength !== null &&
                                            q.validation?.minLength !== "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Minimum length:{" "}
                                                  <strong>
                                                    {q.validation.minLength}
                                                  </strong>{" "}
                                                  characters
                                                </span>
                                              </div>
                                            )}
                                          {(q.type === "text" ||
                                            q.type === "textarea") &&
                                            q.validation?.maxLength !==
                                              undefined &&
                                            q.validation?.maxLength !== null &&
                                            q.validation?.maxLength !== "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Maximum length:{" "}
                                                  <strong>
                                                    {q.validation.maxLength}
                                                  </strong>{" "}
                                                  characters
                                                </span>
                                              </div>
                                            )}
                                          {q.type === "text" &&
                                            q.validation?.pattern &&
                                            q.validation.pattern.trim() !==
                                              "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Pattern validation required
                                                </span>
                                              </div>
                                            )}

                                          {/* Number Validation - Only for number questions */}
                                          {q.type === "number" &&
                                            q.validation?.min !== undefined &&
                                            q.validation?.min !== null &&
                                            q.validation?.min !== "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Minimum value:{" "}
                                                  <strong>
                                                    {q.validation.min}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.type === "number" &&
                                            q.validation?.max !== undefined &&
                                            q.validation?.max !== null &&
                                            q.validation?.max !== "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Maximum value:{" "}
                                                  <strong>
                                                    {q.validation.max}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.type === "number" &&
                                            q.validation?.step !== undefined &&
                                            q.validation?.step !== null &&
                                            q.validation?.step !== "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Step value:{" "}
                                                  <strong>
                                                    {q.validation.step}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}

                                          {/* Date Validation - Only for date/datetime questions */}
                                          {(q.type === "date" ||
                                            q.type === "datetime") &&
                                            q.validation?.minDate && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Minimum date:{" "}
                                                  <strong>
                                                    {new Date(
                                                      q.validation.minDate
                                                    ).toLocaleDateString()}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {(q.type === "date" ||
                                            q.type === "datetime") &&
                                            q.validation?.maxDate && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Maximum date:{" "}
                                                  <strong>
                                                    {new Date(
                                                      q.validation.maxDate
                                                    ).toLocaleDateString()}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}

                                          {/* Selection Validation - Only for multiselect/checkbox questions */}
                                          {(q.type === "multiselect" ||
                                            q.type === "checkbox") &&
                                            q.validation?.minSelections !==
                                              undefined &&
                                            q.validation?.minSelections !==
                                              null &&
                                            q.validation?.minSelections !==
                                              "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Minimum selections:{" "}
                                                  <strong>
                                                    {q.validation.minSelections}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {(q.type === "multiselect" ||
                                            q.type === "checkbox") &&
                                            q.validation?.maxSelections !==
                                              undefined &&
                                            q.validation?.maxSelections !==
                                              null &&
                                            q.validation?.maxSelections !==
                                              "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Maximum selections:{" "}
                                                  <strong>
                                                    {q.validation.maxSelections}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}

                                          {/* Rating Validation - Only for rating questions */}
                                          {q.type === "rating" &&
                                            q.validation?.ratingScale !==
                                              undefined &&
                                            q.validation?.ratingScale !==
                                              null &&
                                            q.validation?.ratingScale !==
                                              "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Rating scale:{" "}
                                                  <strong>
                                                    1 to{" "}
                                                    {q.validation.ratingScale}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.type === "rating" &&
                                            q.validation?.ratingLabels &&
                                            Array.isArray(
                                              q.validation.ratingLabels
                                            ) &&
                                            q.validation.ratingLabels.length >
                                              0 && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Custom rating labels
                                                  configured (
                                                  {
                                                    q.validation.ratingLabels
                                                      .length
                                                  }{" "}
                                                  labels)
                                                </span>
                                              </div>
                                            )}

                                          {/* File Validation - Only for file questions */}
                                          {q.type === "file" &&
                                            q.validation?.maxFileSize !==
                                              undefined &&
                                            q.validation?.maxFileSize !==
                                              null &&
                                            q.validation?.maxFileSize !==
                                              "" && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Maximum file size:{" "}
                                                  <strong>
                                                    {q.validation.maxFileSize}{" "}
                                                    MB
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.validation?.allowedFileTypes &&
                                            Array.isArray(
                                              q.validation.allowedFileTypes
                                            ) &&
                                            q.validation.allowedFileTypes
                                              .length > 0 && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                                <span>
                                                  Allowed file types:{" "}
                                                  <strong>
                                                    {q.validation.allowedFileTypes
                                                      .join(", ")
                                                      .toUpperCase()}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.validation?.allowMultiple !==
                                            undefined && (
                                            <div className="flex items-center gap-2">
                                              <div className="w-1.5 h-1.5 bg-amber-600 rounded-full"></div>
                                              <span>
                                                {q.validation.allowMultiple
                                                  ? "Multiple files allowed"
                                                  : "Single file only"}
                                              </span>
                                            </div>
                                          )}

                                          {/* Metadata Settings - File related (only for file questions) */}
                                          {q.type === "file" &&
                                            q.metadata?.maxFileSize && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                                                <span>
                                                  Max file size:{" "}
                                                  <strong>
                                                    {q.metadata.maxFileSize} MB
                                                  </strong>
                                                </span>
                                              </div>
                                            )}
                                          {q.type === "file" &&
                                            q.metadata?.allowedFileTypes &&
                                            Array.isArray(
                                              q.metadata.allowedFileTypes
                                            ) && (
                                              <div className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                                                <span>
                                                  File types:{" "}
                                                  <strong>
                                                    {q.metadata.allowedFileTypes
                                                      .join(", ")
                                                      .toUpperCase()}
                                                  </strong>
                                                </span>
                                              </div>
                                            )}

                                          {/* Custom Error Message */}
                                          {q.validation?.errorMessage && (
                                            <div className="flex items-start gap-2 mt-2 p-2 bg-amber-100 rounded border border-amber-300">
                                              <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
                                              <span className="font-medium">
                                                Custom error message:
                                              </span>
                                              <span className="italic">
                                                &quot;
                                                {q.validation.errorMessage}
                                                &quot;
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </CardBody>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </ListLayout>
  );
};

export default ViewFeedback;
