"use client";
import {
  Card,
  CardBody,
  CardHeader,
  Chip,
  Accordion,
  AccordionItem,
  Divider,
} from "@heroui/react";
import React, { useEffect, useState } from "react";
import { useFeedbackTemplates } from "@/hooks/useFeedbackTemplates"; // Updated hook
import apiClient from "@/lib/api/apiClient";
import { toast } from "sonner";
import { Loader2, Book, Code, List, Layout, Settings } from "lucide-react";
import { processContent } from "@/lib/client-utils";
import LoadingOverlay from "../ui/LoadingOverlay";

const ViewFeedback = ({ Id = null, isHeaderShow }) => {
  const { useTemplate: useFeedbackTemplateHook } = useFeedbackTemplates(); // Updated hook
  const { template, isLoading, error } = useFeedbackTemplateHook(Id); // Renamed variable

  if (isLoading) {
    return <LoadingOverlay />;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64 text-red-500">
        Error loading feedback template: {error.message}
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex justify-center items-center h-64 text-gray-500">
        No feedback template found.
      </div>
    );
  }

  return (
    <div className="p-6">
      {isHeaderShow && (
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          View Feedback Template
        </h1>
      )}

      <Card className="mb-8 shadow-lg">
        <CardHeader className="flex flex-col items-start gap-3 p-6">
          <div className="flex items-center gap-3">
            <Book className="w-8 h-8 text-primary-500" />
            <h2 className="text-3xl font-semibold text-gray-900">
              {template.feedbackName} {/* Renamed property */}
            </h2>
          </div>
          <div className="flex gap-2 flex-wrap mt-2">
            {template.category && (
              <Chip color="secondary" variant="flat">
                {template.category}
              </Chip>
            )}
            {template.status && (
              <Chip
                color={template.status === "active" ? "success" : "default"}
                variant="flat"
              >
                {template.status}
              </Chip>
            )}
            {template.tags &&
              template.tags.map((tag, index) => (
                <Chip key={index} size="sm" variant="bordered">
                  {tag}
                </Chip>
              ))}
          </div>
        </CardHeader>
        <CardBody className="p-6 border-t border-gray-200">
          <p className="text-gray-700 leading-relaxed">
            {template.description || "No description provided."}
          </p>
        </CardBody>
      </Card>

      <Accordion selectionMode="multiple" defaultSelectedKeys={["1", "2", "3"]}>
        {/* Feedback Structure */}
        <AccordionItem
          key="1"
          aria-label="Feedback Structure"
          title="Feedback Structure"
          startContent={<List className="w-5 h-5" />}
        >
          {template.structure && template.structure.length > 0 ? (
            <div className="space-y-4">
              {template.structure.map((item, index) => (
                <Card key={index} className="bg-gray-50 shadow-sm">
                  <CardBody className="p-4">
                    <h4 className="font-semibold text-gray-800">
                      {item.title}
                    </h4>
                    <p className="text-sm text-gray-600">{item.type}</p>
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-1">
                        {item.description}
                      </p>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">
              No specific structure defined for this feedback template.
            </p>
          )}
        </AccordionItem>

        {/* Content/Guidelines */}
        <AccordionItem
          key="2"
          aria-label="Content/Guidelines"
          title="Content/Guidelines"
          startContent={<Book className="w-5 h-5" />}
        >
          {template.content ? (
            <div
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{
                __html: processContent(template.content),
              }}
            />
          ) : (
            <p className="text-gray-500 text-sm">
              No additional content or guidelines provided.
            </p>
          )}
        </AccordionItem>

        {/* Custom Fields (Example, if applicable) */}
        {template.customFields && template.customFields.length > 0 && (
          <AccordionItem
            key="3"
            aria-label="Custom Fields"
            title="Custom Fields"
            startContent={<Code className="w-5 h-5" />}
          >
            <div className="space-y-4">
              {template.customFields.map((field, index) => (
                <Card key={index} className="bg-gray-50 shadow-sm">
                  <CardBody className="p-4">
                    <h4 className="font-semibold text-gray-800">
                      {field.name}
                    </h4>
                    <p className="text-sm text-gray-600">{field.type}</p>
                    {field.options && field.options.length > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        Options: {field.options.join(", ")}
                      </p>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          </AccordionItem>
        )}

        {/* Settings and Metadata */}
        <AccordionItem
          key="4"
          aria-label="Settings & Metadata"
          title="Settings & Metadata"
          startContent={<Settings className="w-5 h-5" />}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
            <div>
              <p>
                <strong>Created By:</strong> {template.createdBy?.name || "N/A"}
              </p>
              <p>
                <strong>Created At:</strong>{" "}
                {new Date(template.createdAt).toLocaleString()}
              </p>
            </div>
            <div>
              <p>
                <strong>Last Updated:</strong>{" "}
                {new Date(template.updatedAt).toLocaleString()}
              </p>
              <p>
                <strong>Version:</strong> {template.version || "1.0"}
              </p>
            </div>
          </div>
          {template.allowAnonymousSubmissions && (
            <Chip color="info" variant="flat" className="mt-4">
              Anonymous Submissions Allowed
            </Chip>
          )}
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default ViewFeedback;
