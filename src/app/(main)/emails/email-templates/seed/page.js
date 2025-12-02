"use client";

import React, { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Select,
  SelectItem,
  Spinner,
  Chip,
} from "@heroui/react";
import { Database, Check, AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-hot-toast";

export default function SeedTemplatesPage() {
  const [selectedCompany, setSelectedCompany] = useState("");
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState(null);

  // Fetch companies
  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ["companies"],
    queryFn: async () => {
      const response = await fetch("/api/setup/companies");
      if (!response.ok) throw new Error("Failed to fetch companies");
      const result = await response.json();
      return result.companies || [];
    },
  });

  const handleSeedTemplates = async () => {
    if (!selectedCompany) {
      toast.error("Please select a company first");
      return;
    }

    setIsSeeding(true);
    setSeedResult(null);

    try {
      const response = await fetch("/api/email-templates/seed", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyId: selectedCompany }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to seed templates");
      }

      const result = await response.json();
      setSeedResult(result);
      toast.success(`${result.createdCount} templates created successfully!`);
    } catch (error) {
      console.error("Seed error:", error);
      toast.error(error.message || "Failed to create basic templates");
    } finally {
      setIsSeeding(false);
    }
  };

  if (companiesLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spinner size="lg" label="Loading companies..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Seed Email Templates</h1>
          <p className="text-gray-600 mt-2">
            Create basic email templates for your company
          </p>
        </div>

        {/* Main Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              <h2 className="text-xl font-semibold">
                Basic Template Collection
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Company Selection */}
              <div>
                <Select
                  label="Select Company"
                  placeholder="Choose a company"
                  selectedKeys={selectedCompany ? [selectedCompany] : []}
                  onSelectionChange={(keys) =>
                    setSelectedCompany(Array.from(keys)[0])
                  }
                >
                  {companies?.map((company) => (
                    <SelectItem key={company._id} value={company._id}>
                      {company.companyName}
                    </SelectItem>
                  ))}
                </Select>
              </div>

              {/* Seed Action */}
              <div className="flex items-end">
                <Button
                  color="primary"
                  size="lg"
                  startContent={
                    isSeeding ? (
                      <Spinner size="sm" color="white" />
                    ) : (
                      <Database className="w-5 h-5" />
                    )
                  }
                  onPress={handleSeedTemplates}
                  isDisabled={!selectedCompany || isSeeding}
                  className="w-full"
                >
                  {isSeeding
                    ? "Creating Templates..."
                    : "Create Basic Templates"}
                </Button>
              </div>
            </div>

            {/* Templates List */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Welcome Email</h3>
                <p className="text-sm text-gray-600">
                  User onboarding and account activation
                </p>
                <Chip size="sm" color="primary" className="mt-2">
                  Welcome
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Password Reset</h3>
                <p className="text-sm text-gray-600">
                  Secure password recovery email
                </p>
                <Chip size="sm" color="warning" className="mt-2">
                  Transactional
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Employee Onboarding</h3>
                <p className="text-sm text-gray-600">
                  New employee welcome and setup
                </p>
                <Chip size="sm" color="secondary" className="mt-2">
                  Notification
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Meeting Reminder</h3>
                <p className="text-sm text-gray-600">
                  Calendar and meeting notifications
                </p>
                <Chip size="sm" color="danger" className="mt-2">
                  Reminder
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Leave Approval</h3>
                <p className="text-sm text-gray-600">
                  HR leave request notifications
                </p>
                <Chip size="sm" color="success" className="mt-2">
                  Notification
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">System Notification</h3>
                <p className="text-sm text-gray-600">
                  System updates and alerts
                </p>
                <Chip size="sm" color="secondary" className="mt-2">
                  Notification
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Monthly Newsletter</h3>
                <p className="text-sm text-gray-600">
                  Company updates and news
                </p>
                <Chip size="sm" color="primary" className="mt-2">
                  Newsletter
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Account Activation</h3>
                <p className="text-sm text-gray-600">
                  Account verification and setup
                </p>
                <Chip size="sm" color="primary" className="mt-2">
                  Welcome
                </Chip>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Invoice Notification</h3>
                <p className="text-sm text-gray-600">
                  Billing and payment notifications
                </p>
                <Chip size="sm" color="warning" className="mt-2">
                  Transactional
                </Chip>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Result Display */}
        {seedResult && (
          <Card className="border-green-200 bg-green-50">
            <CardBody>
              <div className="flex items-center gap-3">
                <Check className="w-6 h-6 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-800">
                    Templates Created Successfully!
                  </h3>
                  <p className="text-green-700">
                    {seedResult.createdCount} email templates were created for
                    your company.
                  </p>
                </div>
              </div>

              {seedResult.templates && seedResult.templates.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-medium text-green-800 mb-2">
                    Created Templates:
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {seedResult.templates.map((template) => (
                      <Chip
                        key={template.id}
                        size="sm"
                        variant="flat"
                        color="success"
                      >
                        {template.name}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4">
                <Button
                  as="a"
                  href="/settings/email-templates"
                  color="success"
                  variant="flat"
                  startContent={<Check className="w-4 h-4" />}
                >
                  View Templates
                </Button>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Info Card */}
        <Card className="border-blue-200 bg-blue-50">
          <CardBody>
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="text-blue-800">
                <h3 className="font-semibold mb-1">
                  What are basic templates?
                </h3>
                <p className="text-sm">
                  These are pre-designed email templates for common business
                  scenarios like welcome emails, password resets, meeting
                  reminders, and more. Each template includes both HTML and text
                  versions with customizable variables.
                </p>
                <ul className="text-sm mt-2 list-disc list-inside space-y-1">
                  <li>Professional responsive designs</li>
                  <li>Variable substitution support</li>
                  <li>Multiple categories and use cases</li>
                  <li>Ready to use and customize</li>
                </ul>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
