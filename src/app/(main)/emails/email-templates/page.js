// src/app/(main)/settings/email-templates/page.js
"use client";

import React from "react";
import { Card, CardBody } from "@heroui/react";
import { Mail, FileText } from "lucide-react";
import EmailTemplateManager from "@/components/email-templates/EmailTemplateManager";
import { ListLayout } from "@/components/layouts";
import { CreateEmailTemplates, Email } from "@/utils/metaData";

export default function EmailTemplatesPage() {
  return (
    <div className="container mx-auto p-6">
      {/* Main Content */}
      <ListLayout
        metaData={CreateEmailTemplates}
        showBack={true}
        showHome={true}
        isRefresh={false}
        actions={
          <div className="flex gap-5">
            {/* You can add search/filter buttons back here if needed */}
          </div>
        }
      >
        <EmailTemplateManager />
      </ListLayout>
    </div>
  );
}
