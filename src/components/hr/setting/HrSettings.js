"use client";
import React, { useState, useEffect } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Tabs,
  Tab,
  Button,
  Input,
  Switch,
  Select,
  SelectItem,
  Chip,
  Divider,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
  Accordion,
  AccordionItem,
} from "@heroui/react";
import {
  Clock,
  Calendar,
  MapPin,
  Bell,
  Settings,
  Save,
  Plus,
  Edit,
  Trash2,
  Users,
  DollarSign,
  Coffee,
  AlertCircle,
  CheckCircle,
  Building,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import WorkingHoursTab from "./WorkingHoursTab";
import AttendancePolicyTab from "./AttendancePolicyTab";
import OvertimeTab from "./OvertimeTab";
import BreakPolicyTab from "./BreakPolicyTab";
import ShiftsTab from "./ShiftsTab";
import HolidaysTab from "./HolidaysTab";
import LocationTab from "./LocationTab";
import NotificationsTab from "./NotificationsTab";
import SystemTab from "./SystemTab";
import apiClient from "@/lib/api/apiClient";
import AdvancePolicyTab from "./AdvancePolicyTab";
import { useCompanyContext } from "@/providers/CompanyProvider";

const HrSettings = ({ companyId: initialCompanyId }) => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("working-hours");
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [modalType, setModalType] = useState("");
  const { currentCompany, currentCompanyId } = useCompanyContext();
  console.log(currentCompanyId, "currentCompanyId");
  // Company selection state
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialCompanyId);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [showCompanySelector, setShowCompanySelector] = useState(
    !initialCompanyId
  );

  useEffect(() => {
    if (currentCompanyId) {
      setSelectedCompanyId(currentCompanyId);
      // setShowCompanySelector(false);
    }
  }, [currentCompanyId]);

  // Load companies on component mount
  useEffect(() => {
    loadCompanies();
  }, []);

  // Load HR settings when company is selected
  useEffect(() => {
    if (selectedCompanyId) {
      loadHrSettings();
      setShowCompanySelector(false);
    }
  }, [selectedCompanyId]);

  const loadCompanies = async () => {
    try {
      setLoadingCompanies(true);
      console.log("Making API call to /api/setup/companies");

      const response = await fetch("/api/setup/companies");
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      const data = await response.json();
      console.log("Full API Response:", data);
      console.log("Companies array:", data.companies);

      if (data.success && data.companies) {
        const companies = data.companies || [];
        console.log("Setting companies:", companies);
        setCompanies(companies);

        // If no company is selected and there's only one company, auto-select it
        if (!selectedCompanyId && companies.length === 1) {
          setSelectedCompanyId(companies[0]._id);
        }
      } else {
        console.log("API response not successful or no companies");
        toast.error("Failed to load companies");
      }
    } catch (error) {
      console.error("Error loading companies:", error);
      toast.error("Failed to load companies");
    } finally {
      setLoadingCompanies(false);
      setLoading(false);
    }
  };

  const loadHrSettings = async () => {
    if (!selectedCompanyId) return;

    try {
      setLoading(true);
      const response = await fetch(
        `/api/setup/hr/setting/${selectedCompanyId}`
      );
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // setShowCompanySelector(true);
          setSettings(data.settings);
        } else {
          toast.error(data.error || "Failed to load HR settings");
        }
      } else if (response.status === 404) {
        // Do not create default settings automatically; just show no settings
        setSettings(null);
      } else {
        // For other errors, do not create new settings
        const data = await response.json().catch(() => ({}));
        toast.error(
          data.error || `Failed to load HR settings (Status ${response.status})`
        );
      }
    } catch (error) {
      console.error("Error loading HR settings:", error);
      toast.error("Failed to load HR settings");
    } finally {
      setLoading(false);
    }
  };

  const createDefaultSettings = async () => {
    if (!selectedCompanyId || showCompanySelector) {
      toast.error("Please select a company before creating HR settings.");
      return;
    }

    // Check if settings already exist for this company before creating
    try {
      const checkResponse = await fetch(
        `/api/setup/hr/setting/${selectedCompanyId}`
      );
      if (checkResponse.ok) {
        const checkData = await checkResponse.json();
        if (checkData.success && checkData.settings) {
          toast.info("HR settings already exist for this company.");
          setSettings(checkData.settings);
          return;
        }
      }
    } catch (err) {
      // If error is not 404, do not proceed
      if (err?.status !== 404) {
        toast.error("Error checking existing HR settings.");
        return;
      }
    }

    // If not found, proceed to create
    try {
      const response = await fetch(`/api/setup/hr/setting`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedCompanyId }),
      });
      const data = await response.json();

      if (data.success) {
        setSettings(data.settings);
        toast.success("Default HR settings created");
        // Ensure company is selected and settings are loaded
        setSelectedCompanyId(data.settings.company);
        await loadHrSettings();
      }
    } catch (error) {
      console.error("Error creating default settings:", error);
      toast.error("Failed to create default settings");
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await apiClient.put(`setup/hr/setting/${settings._id}`, {
        ...settings,
        company: selectedCompanyId,
      });
      const data = response.data;

      if (data.success) {
        setSettings(data.settings);
        toast.success("Settings saved successfully");
      } else {
        toast.error(data.error || "Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const updateSettings = (path, value) => {
    setSettings((prev) => {
      const newSettings = { ...prev };
      const keys = path.split(".");
      let current = newSettings;

      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = value;
      return newSettings;
    });
  };

  const handleCompanySelect = (companyId) => {
    setSelectedCompanyId(companyId);
    setSettings(null); // Reset settings when changing company
  };

  const handleChangeCompany = () => {
    setShowCompanySelector(true);
    setSettings(null);
  };

  // Always show company selector if no company is selected or showCompanySelector is true
  if (showCompanySelector || !selectedCompanyId) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <Building className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Select Company</h1>
          <p className="text-gray-600 mb-6">
            Choose a company to configure HR settings
          </p>
        </div>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <h3 className="text-lg font-semibold">Available Companies</h3>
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
                  You need to create a company first before configuring HR
                  settings.
                </p>
                <Button
                  color="primary"
                  startContent={<Plus className="h-4 w-4" />}
                  onPress={() => {
                    // Navigate to company creation or open modal
                    window.location.href = "/companies/create";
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
                    <div className="text-right">
                      <Chip size="sm" variant="flat" color="primary">
                        Select
                      </Chip>
                      {company.address && (
                        <p className="text-xs text-gray-500 mt-1">
                          {company.address}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  // If a company is selected, no settings, and the company selector is NOT visible, show the create default settings card
  // if (!settings && selectedCompanyId && !showCompanySelector) {
  //   return (
  //     <Card className="p-6">
  //       <CardBody className="text-center">
  //         <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
  //         <h3 className="text-lg font-semibold mb-2">No HR Settings Found</h3>
  //         <p className="text-gray-600 mb-4">
  //           Create default HR settings to get started.
  //         </p>
  //         <Button
  //           color="primary"
  //           onPress={createDefaultSettings}
  //           isDisabled={!selectedCompanyId || showCompanySelector}
  //         >
  //           Create Default Settings
  //         </Button>
  //       </CardBody>
  //     </Card>
  //   );
  // }

  // Get selected company info
  const selectedCompany = companies?.find((c) => c._id === selectedCompanyId);

  return (
    <div className="space-y-6">
      {/* Always Show Company Selection Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <Building className="h-6 w-6 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold">Company Selection</h3>
                <p className="text-sm text-gray-600">
                  Choose company to configure HR settings
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="flat"
              onPress={loadCompanies}
              isLoading={loadingCompanies}
            >
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardBody className="pt-0">
          {loadingCompanies ? (
            <div className="flex justify-center py-4">
              <Spinner size="md" />
            </div>
          ) : companies.length === 0 ? (
            <div className="text-center py-4">
              <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">No companies found</p>
              <Button
                size="sm"
                color="primary"
                className="mt-2"
                onPress={loadCompanies}
              >
                Retry Loading
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700 min-w-fit">
                Select Company:
              </label>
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
          )}
        </CardBody>
      </Card>

      {/* Header with HR Settings Title */}
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl font-bold">HR Settings</h1>
              {selectedCompany && (
                <Chip size="sm" variant="flat" color="primary">
                  {selectedCompany.companyName}
                </Chip>
              )}
            </div>
            <p className="text-gray-600">
              Configure attendance, working hours, and policies
            </p>
          </div>
        </div>
        <Button
          color="primary"
          startContent={<Save className="h-4 w-4" />}
          onPress={saveSettings}
          isLoading={saving}
          isDisabled={!selectedCompanyId || !settings}
        >
          Save Settings
        </Button>
      </div>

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

      {/* Settings Tabs */}
      {selectedCompany && settings && (
        <Card>
          <CardBody className="p-0">
            <Tabs
              selectedKey={activeTab}
              onSelectionChange={setActiveTab}
              variant="underlined"
              classNames={{
                tabList: "px-6 pt-6",
                panel: "p-6",
              }}
            >
              <Tab
                key="working-hours"
                title={
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Working Hours
                  </div>
                }
              >
                <WorkingHoursTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="attendance-policy"
                title={
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Attendance Policy
                  </div>
                }
              >
                <AttendancePolicyTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="overtime"
                title={
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Overtime
                  </div>
                }
              >
                <OvertimeTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="breaks"
                title={
                  <div className="flex items-center gap-2">
                    <Coffee className="h-4 w-4" />
                    Break Policy
                  </div>
                }
              >
                <BreakPolicyTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="shifts"
                title={
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Shifts
                  </div>
                }
              >
                <ShiftsTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="holidays"
                title={
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Holidays
                  </div>
                }
              >
                <HolidaysTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="advance-policy"
                title={
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Advance Policy
                  </div>
                }
              >
                <AdvancePolicyTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="location"
                title={
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location
                  </div>
                }
              >
                <LocationTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="notifications"
                title={
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    Notifications
                  </div>
                }
              >
                <NotificationsTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>

              <Tab
                key="system"
                title={
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    System
                  </div>
                }
              >
                <SystemTab
                  settings={settings}
                  updateSettings={updateSettings}
                />
              </Tab>
            </Tabs>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

export default HrSettings;
