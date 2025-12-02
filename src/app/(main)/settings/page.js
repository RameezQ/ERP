// src/app/(main)/settings/page.js
"use client";
import React from "react";
import { Card, CardBody, CardHeader, Button, Chip } from "@heroui/react";
import {
  Settings,
  Mail,
  Users,
  Shield,
  Database,
  Bell,
  Palette,
  Globe,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  GitBranch,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ListLayout } from "@/components/layouts";
import { settings } from "@/utils/metaData";

export default function SettingsPage() {
  // Mock company ID - replace with actual from context
  const companyId = "YOUR_COMPANY_ID";

  // Fetch email services status
  const { data: emailServices } = useQuery({
    queryKey: ["emailServices", companyId],
    queryFn: async () => {
      const response = await fetch(
        `/api/email-services?companyId=${companyId}`
      );
      if (!response.ok) return [];
      const result = await response.json();
      return result.data || [];
    },
  });

  const settingsModules = [
    {
      key: "email",
      title: "Email Configuration",
      description: "Configure email services and notification settings",
      icon: <Mail className="h-6 w-6" />,
      href: "/settings/email",
      status: getEmailServiceStatus(emailServices),
      color: "primary",
    },
    {
      key: "users",
      title: "User Management",
      description: "Manage users, roles, and permissions",
      icon: <Users className="h-6 w-6" />,
      href: "/settings/users",
      status: "active",
      color: "secondary",
    },
    {
      key: "security",
      title: "Security Settings",
      description: "Configure security policies and authentication",
      icon: <Shield className="h-6 w-6" />,
      href: "/settings/security",
      status: "pending",
      color: "success",
    },
    {
      key: "database",
      title: "Database Settings",
      description: "Database backup and maintenance settings",
      icon: <Database className="h-6 w-6" />,
      href: "/settings/database",
      status: "inactive",
      color: "warning",
    },
    {
      key: "notifications",
      title: "Notification Preferences",
      description: "Configure system-wide notification settings",
      icon: <Bell className="h-6 w-6" />,
      href: "/settings/notifications",
      status: "active",
      color: "secondary",
    },
    {
      key: "appearance",
      title: "Appearance",
      description: "Customize themes and UI preferences",
      icon: <Palette className="h-6 w-6" />,
      href: "/settings/appearance",
      status: "active",
      color: "success",
    },
    {
      key: "integrations",
      title: "Integrations",
      description: "Connect with third-party services and APIs",
      icon: <Globe className="h-6 w-6" />,
      href: "/settings/integrations",
      status: "pending",
      color: "primary",
    },
    {
      key: "requestHierarchy",
      title: "Request Hierarchy",
      description: "Define approval hierarchy for request types",
      icon: <GitBranch className="h-6 w-6" />,
      href: "/settings/requestHierarchy",
      status: "active",
      color: "secondary",
    },
    {
      key: "general",
      title: "General Settings",
      description: "Basic system configuration and preferences",
      icon: <Settings className="h-6 w-6" />,
      href: "/settings/general",
      status: "active",
      color: "default",
    },
  ];

  return (
    <ListLayout metaData={settings} showBack={true} showHome={true}>
      <div className="container mx-auto px-4 py-6 space-y-6">
        {/* Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {settingsModules.map((module) => (
            <Card
              key={module.key}
              className="hover:shadow-lg transition-all cursor-pointer group"
              as={Link}
              href={module.href}
              isPressable
            >
              <CardHeader className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg bg-${module.color}-100 text-${module.color}-600`}
                  >
                    {module.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold group-hover:text-primary">
                      {module.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <StatusChip status={module.status} />
                  <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-primary transition-colors" />
                </div>
              </CardHeader>

              <CardBody className="pt-0">
                <p className="text-sm text-gray-600">{module.description}</p>

                {/* Special content for email module */}
                {module.key === "email" && emailServices && (
                  <div className="mt-3 pt-3 border-t">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Email Services:</span>
                      <span className="font-medium">
                        {emailServices.length} configured
                      </span>
                    </div>
                    {emailServices.length > 0 && (
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-xs text-gray-500">Default:</span>
                        <span className="text-xs font-medium">
                          {emailServices.find((s) => s.status?.isDefault)
                            ?.serviceName || "None"}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold">Quick Actions</h3>
          </CardHeader>
          <CardBody>
            <div className="flex flex-wrap gap-3">
              <Button
                as={Link}
                href="/settings/email"
                color="primary"
                variant="flat"
                startContent={<Mail className="h-4 w-4" />}
              >
                Configure Email
              </Button>

              <Button
                as={Link}
                href="/settings/users"
                color="secondary"
                variant="flat"
                startContent={<Users className="h-4 w-4" />}
              >
                Manage Users
              </Button>

              <Button
                as={Link}
                href="/settings/security"
                color="success"
                variant="flat"
                startContent={<Shield className="h-4 w-4" />}
              >
                Security Settings
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </ListLayout>
  );
}

// Helper component for status chip
function StatusChip({ status }) {
  const statusConfig = {
    active: {
      color: "success",
      icon: <CheckCircle className="h-3 w-3" />,
      label: "Active",
    },
    pending: {
      color: "warning",
      icon: <AlertTriangle className="h-3 w-3" />,
      label: "Pending",
    },
    inactive: { color: "default", icon: null, label: "Inactive" },
    configured: {
      color: "primary",
      icon: <CheckCircle className="h-3 w-3" />,
      label: "Configured",
    },
  };

  const config = statusConfig[status] || statusConfig.inactive;

  return (
    <Chip
      size="sm"
      color={config.color}
      variant="flat"
      startContent={config.icon}
    >
      {config.label}
    </Chip>
  );
}

// Helper function to get email service status
function getEmailServiceStatus(emailServices) {
  if (!emailServices) return "inactive";
  if (emailServices.length === 0) return "inactive";

  const hasDefault = emailServices.some((s) => s.status?.isDefault);
  const hasActive = emailServices.some((s) => s.status?.isActive);

  if (hasDefault && hasActive) return "configured";
  if (hasActive) return "active";
  return "pending";
}
