// src/app/(main)/settings/email/page.js
"use client";
import React from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Breadcrumbs,
  BreadcrumbItem,
} from "@heroui/react";
import { Settings, Mail, ArrowLeft } from "lucide-react";
import Link from "next/link";
import EmailServicesTab from "@/components/settings/EmailServicesTab";
import EmailServiceManager from "@/components/settings/EmailServiceManager";
import { ListLayout } from "@/components/layouts";
import { emailMetaData } from "@/utils/metaData";

export default function EmailSettingsPage() {
  return (
    <ListLayout metaData={emailMetaData} showBack={true} showHome={true}>
      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs>
          <BreadcrumbItem>
            <Link href="/settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Link>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email Configuration
            </div>
          </BreadcrumbItem>
        </Breadcrumbs>

        {/* Header */}
        {/* <div className="flex items-center gap-4">
        <Link
          href="/settings"
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>

        <div>
          <h1 className="text-2xl font-bold">Email Configuration</h1>
          <p className="text-gray-600">
            Configure email services and notification settings for your
            organization
          </p>
        </div>
      </div> */}

        {/* Content */}
        <Card>
          <CardBody className="p-6">
            <EmailServiceManager />
          </CardBody>
        </Card>
      </div>
    </ListLayout>
  );
}
