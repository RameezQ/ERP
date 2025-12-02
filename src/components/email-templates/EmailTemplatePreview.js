// src/components/email-templates/EmailTemplatePreview.js
"use client";

import React, { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Divider,
  Tabs,
  Tab,
  Code,
  Chip,
} from "@heroui/react";
import { Eye, Code as CodeIcon, Send, Copy, Download } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-hot-toast";

export default function EmailTemplatePreview({ template, onClose }) {
  const [activeTab, setActiveTab] = useState("preview");
  const [testData, setTestData] = useState({});
  const [testEmail, setTestEmail] = useState("");

  // Initialize test data with default values
  React.useEffect(() => {
    if (template?.variables) {
      const initialData = {};
      template.variables.forEach((variable) => {
        initialData[variable.name] =
          variable.defaultValue || `[${variable.name}]`;
      });
      setTestData(initialData);
    }
  }, [template]);

  // Test email mutation
  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/email-templates/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          templateId: template._id,
          testData,
          testEmail,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send test email");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Test email prepared successfully");
    },
    onError: (error) => {
      console.error("Test email error:", error);
      toast.error(error.message);
    },
  });

  const handleSendTest = () => {
    if (!testEmail) {
      toast.error("Please enter a test email address");
      return;
    }
    testEmailMutation.mutate();
  };

  const processContent = (content) => {
    if (!content || !testData) return content;

    let processed = content;
    Object.entries(testData).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g");
      processed = processed.replace(regex, value || `[${key}]`);
    });
    return processed;
  };

  const copyToClipboard = async (content) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Copied to clipboard");
    } catch (error) {
      toast.error("Failed to copy");
    }
  };

  const processedSubject = processContent(template?.subject || "");
  const processedHtml = processContent(template?.htmlContent || "");

  return (
    <div className="space-y-4">
      {/* Template Info */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-semibold">{template?.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Chip size="sm" color="primary" variant="flat">
              {template?.category}
            </Chip>
            {template?.isDefault && (
              <Chip size="sm" color="success" variant="flat">
                Default
              </Chip>
            )}
            <span className="text-sm text-gray-500">v{template?.version}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="light"
            startContent={<Copy className="w-4 h-4" />}
            onPress={() => copyToClipboard(processedHtml)}
          >
            Copy HTML
          </Button>
        </div>
      </div>

      {/* Test Data Section */}
      {template?.variables && template.variables.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="font-medium">Test Data</h3>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {template.variables.map((variable, index) => (
                <Input
                  key={index}
                  label={variable.name}
                  placeholder={variable.description || `Enter ${variable.name}`}
                  value={testData[variable.name] || ""}
                  onValueChange={(value) =>
                    setTestData((prev) => ({
                      ...prev,
                      [variable.name]: value,
                    }))
                  }
                />
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Preview Tabs */}
      <Card className="min-h-96">
        <CardHeader>
          <Tabs selectedKey={activeTab} onSelectionChange={setActiveTab}>
            <Tab
              key="preview"
              title={
                <div
                  className={`flex items-center gap-2 ${
                    activeTab === "preview" ? "text-white" : "text-black"
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Preview
                </div>
              }
              className={`${
                activeTab === "preview" ? "bg-red-500" : "bg-gray-100"
              }`}
            />
            <Tab
              key="html"
              title={
                <div
                  className={`flex items-center gap-2 ${
                    activeTab === "html" ? "text-white" : "text-black"
                  }`}
                >
                  <CodeIcon className="w-4 h-4" />
                  HTML Source
                </div>
              }
              className={`${
                activeTab === "html" ? "bg-red-500" : "bg-gray-100"
              }`}
            />
          </Tabs>
        </CardHeader>

        <CardBody>
          {activeTab === "preview" ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">
                  Subject:
                </label>
                <p className="font-medium">{processedSubject}</p>
              </div>
              <Divider />
              <div className="border rounded-lg overflow-hidden">
                <div
                  className="p-4 min-h-96"
                  style={{
                    backgroundColor:
                      template?.designSettings?.backgroundColor || "#ffffff",
                    color: template?.designSettings?.textColor || "#000000",
                    fontSize: template?.designSettings?.fontSize || "14px",
                    fontFamily:
                      template?.designSettings?.fontFamily ||
                      "Arial, sans-serif",
                  }}
                  dangerouslySetInnerHTML={{ __html: processedHtml }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">
                  Processed Subject:
                </label>
                <Code className="block mt-1 p-2 bg-gray-100 rounded">
                  {processedSubject}
                </Code>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">
                  HTML Content:
                </label>
                <Code className="block mt-1 p-4 bg-gray-100 rounded max-h-96 overflow-auto text-xs">
                  {processedHtml}
                </Code>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Test Email Section */}
      <Card>
        <CardHeader>
          <h3 className="font-medium">Send Test Email</h3>
        </CardHeader>
        <CardBody>
          <div className="flex gap-2">
            <Input
              placeholder="Enter test email address"
              value={testEmail}
              onValueChange={setTestEmail}
              className="flex-1"
            />
            <Button
              color="primary"
              startContent={<Send className="w-4 h-4" />}
              onPress={handleSendTest}
              isLoading={testEmailMutation.isPending}
            >
              Send Test
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
