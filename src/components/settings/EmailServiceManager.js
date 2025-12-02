// src/components/settings/EmailServiceManager.js
"use client";
import React, { useState, useEffect } from "react";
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
import { Mail, Plus, Building, AlertCircle, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/useAuth";
import { toast } from "react-hot-toast";
import EmailServicesTab from "@/components/settings/EmailServicesTab";

export default function EmailServiceManager() {
  const { user } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [showCompanySelector, setShowCompanySelector] = useState(true);

  // Load companies on component mount
  useEffect(() => {
    loadCompanies();
  }, []);

  // Auto-hide company selector if company is selected
  useEffect(() => {
    if (selectedCompanyId) {
      setShowCompanySelector(false);
    }
  }, [selectedCompanyId]);

  const loadCompanies = async () => {
    try {
      setLoadingCompanies(true);
      console.log("Loading companies for email service...");

      const response = await fetch("/api/setup/companies");
      const data = await response.json();

      if (data.success && data.companies) {
        const companies = data.companies || [];
        setCompanies(companies);

        // Auto-select if user has access to only one company
        if (!selectedCompanyId && companies.length === 1) {
          setSelectedCompanyId(companies[0]._id);
          setShowCompanySelector(false);
        }
      } else {
        toast.error("Failed to load companies");
      }
    } catch (error) {
      console.error("Error loading companies:", error);
      toast.error("Failed to load companies");
    } finally {
      setLoadingCompanies(false);
    }
  };

  const handleCompanySelect = (companyId) => {
    setSelectedCompanyId(companyId);
    setShowCompanySelector(false);
  };

  const handleChangeCompany = () => {
    setShowCompanySelector(true);
  };

  // Show company selector if no company is selected
  if (showCompanySelector || !selectedCompanyId) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <Mail className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Select Company</h1>
          <p className="text-gray-600 mb-6">
            Choose a company to configure email services
          </p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold">Available Companies</h3>
              <Button
                size="sm"
                variant="flat"
                startContent={<RefreshCw className="h-4 w-4" />}
                onPress={loadCompanies}
                isLoading={loadingCompanies}
              >
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardBody>
            {loadingCompanies ? (
              <div className="flex justify-center py-8">
                <Spinner size="lg" />
              </div>
            ) : companies.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  No Companies Found
                </h3>
                <p className="text-gray-600 mb-4">
                  You need to create a company first before configuring email
                  services.
                </p>
                <Button
                  color="primary"
                  startContent={<Plus className="h-4 w-4" />}
                  onPress={() => {
                    // Navigate to company creation
                    window.location.href = "/config/company";
                  }}
                >
                  Create Company
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {companies.map((company) => (
                  <div
                    key={company._id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-colors"
                    onClick={() => handleCompanySelect(company._id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Building className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {company.companyName}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {company.email || "No email provided"}
                        </p>
                      </div>
                    </div>
                    <Button
                      color="primary"
                      variant="flat"
                      size="sm"
                      onPress={(e) => {
                        e.stopPropagation();
                        handleCompanySelect(company._id);
                      }}
                    >
                      Select
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    );
  }

  // Get selected company info
  const selectedCompany = companies.find((c) => c._id === selectedCompanyId);

  return (
    <div className="space-y-6">
      {/* Company Selection Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <Building className="h-6 w-6 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold">Company Selection</h3>
                <p className="text-sm text-gray-600">
                  Currently configuring email services for
                </p>
              </div>
            </div>
            <Button size="sm" variant="flat" onPress={handleChangeCompany}>
              Change Company
            </Button>
          </div>
        </CardHeader>
        <CardBody className="pt-0">
          <div className="flex items-center gap-3">
            <Select
              size="md"
              placeholder="Choose a company..."
              selectedKeys={selectedCompanyId ? [selectedCompanyId] : []}
              onSelectionChange={(keys) => {
                const companyId = Array.from(keys)[0];
                if (companyId) {
                  handleCompanySelect(companyId);
                }
              }}
              className="flex-1 max-w-md"
              startContent={<Building className="h-4 w-4 text-gray-500" />}
              variant="bordered"
            >
              {companies.map((company) => (
                <SelectItem
                  key={company._id}
                  value={company._id}
                  description={company.email || "No email"}
                >
                  {company.companyName}
                </SelectItem>
              ))}
            </Select>
            {selectedCompany && (
              <Chip size="md" variant="flat" color="success">
                Selected: {selectedCompany.companyName}
              </Chip>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Company Info Card */}
      {selectedCompany && (
        <Card>
          <CardBody className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Building className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{selectedCompany.companyName}</h3>
                <div className="text-sm text-gray-600">
                  {selectedCompany.email && (
                    <span className="mr-4">📧 {selectedCompany.email}</span>
                  )}
                  {selectedCompany.mobileNo && (
                    <span className="mr-4">📱 {selectedCompany.mobileNo}</span>
                  )}
                  {selectedCompany.website && (
                    <span>🌐 {selectedCompany.website}</span>
                  )}
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Email Services Configuration */}
      <Card>
        <CardBody>
          <EmailServicesTab companyId={selectedCompanyId} />
        </CardBody>
      </Card>
    </div>
  );
}
