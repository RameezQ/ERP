// src/app/(main)/settings/email-templates/page.js
"use client";

import React from "react";
import { Card, CardBody } from "@heroui/react";
import { Mail, FileText } from "lucide-react";
import EmailTemplateManager from "@/components/email-templates/EmailTemplateManager";

export default function EmailTemplatesPage() {
  return (
    <div className="container mx-auto p-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
        <span>Settings</span>
        <span>/</span>
        <span className="text-gray-900 font-medium">Email Templates</span>
      </div>

      {/* Page Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-primary/10 rounded-lg">
          <FileText className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Email Templates</h1>
          <p className="text-gray-600">
            Create and manage reusable email templates for your organization
          </p>
        </div>
      </div>

      {/* Main Content */}
      <EmailTemplateManager />
    </div>
  );
}
