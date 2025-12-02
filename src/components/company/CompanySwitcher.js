"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BuildingOfficeIcon,
  CheckIcon,
  EyeIcon,
  EyeSlashIcon,
  ChevronUpDownIcon,
} from "@heroicons/react/24/outline";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { getInitials } from "@/lib/utils.js";
import Image from "next/image";

const CompanySwitcher = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempSelectedIds, setTempSelectedIds] = useState([]);

  const {
    currentCompany,
    currentCompanyId,
    currentCompanyRole,
    companies: accessibleCompanies,
    selectedCompanyIds,
    selectedCompanies,
    userCompanyRoles,
    switchCompany,
    updateSelectedCompanies,
    makePrimaryCompany,
    toggleViewMode,
    viewMode,
    primaryCompany,
    isAdminUser,
  } = useCompanyContext();

  useEffect(() => {
    if (isOpen) {
      setTempSelectedIds(selectedCompanyIds);
    }
  }, [isOpen, selectedCompanyIds]);

  const getRoleForCompany = (companyId) => {
    const role = userCompanyRoles.find(
      (role) => role.companyId?._id === companyId && role.isActive
    );

    if (!role && isAdminUser) {
      return {
        roleId: {
          name: "admin",
          displayName: "System Admin",
        },
        accessLevel: "system",
      };
    }

    return role;
  };

  const handleCompanyToggle = (companyId) => {
    setTempSelectedIds((prev) => {
      if (prev.includes(companyId)) {
        return prev.filter((id) => id !== companyId);
      } else {
        return [...prev, companyId];
      }
    });
  };

  const handleApplySelection = () => {
    if (tempSelectedIds.length > 0) {
      updateSelectedCompanies(tempSelectedIds);
      setIsOpen(false);
    }
  };

  const handleCompanySwitch = async (companyId) => {
    await switchCompany(companyId);
    setIsOpen(false);
  };

  const handleSetPrimary = async (companyId, event) => {
    event.stopPropagation();
    await makePrimaryCompany(companyId);
  };

  const handleToggleViewMode = () => {
    toggleViewMode();
  };

  if (accessibleCompanies.length <= 1 && !isAdminUser) {
    return null;
  }

  const selectedCount = selectedCompanyIds.length;

  return (
    <div className="relative cursor-pointer">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 py-2 hover:shadow-sm duration-200 px-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200 cursor-pointer">
        {selectedCount > 1 ? (
          <div className="relative">
            <BuildingOfficeIcon className="h-5 w-5 text-blue-600" />
            <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
              {selectedCount}
            </span>
          </div>
        ) : currentCompany?.logo &&
          (currentCompany.logo[0]?.url || currentCompany.logo) ? (
          <Image
            src={currentCompany.logo[0]?.url || currentCompany.logo}
            alt={currentCompany.companyName || "Company"}
            width={40}
            height={20}
            className="rounded"
          />
        ) : (
          <div className="w-5 h-5 rounded bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">
              {getInitials(currentCompany?.companyName || "Company")}
            </span>
          </div>
        )}

        <div className="text-left hidden md:block">
          <p className="text-sm font-medium text-gray-900 truncate max-w-32">
            {selectedCount > 1
              ? `${selectedCount} Companies`
              : currentCompany?.companyName || "Select Company"}
          </p>
          <p className="text-xs text-gray-500">
            {viewMode === "all-companies" ? "All Companies" : "Current Only"}
          </p>
        </div>

        <ChevronUpDownIcon className="h-4 w-4 text-gray-400" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/20 z-40"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">
                    Select Companies
                  </h3>
                  <span className="text-xs text-gray-500">
                    {tempSelectedIds.length} of {accessibleCompanies.length}{" "}
                    selected
                  </span>
                </div>
              </div>

              <div className="p-3 border-b border-gray-200 bg-gray-50">
                <button
                  onClick={handleToggleViewMode}
                  className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-white transition-colors">
                  <div className="flex items-center space-x-2">
                    {viewMode === "all-companies" ? (
                      <EyeIcon className="h-4 w-4 text-blue-600" />
                    ) : (
                      <EyeSlashIcon className="h-4 w-4 text-gray-600" />
                    )}
                    <span className="text-sm font-medium">
                      {viewMode === "all-companies"
                        ? "Viewing All Companies"
                        : "Current Company Only"}
                    </span>
                  </div>
                  <div
                    className={`
                    w-8 h-4 rounded-full flex items-center transition-colors
                    ${
                      viewMode === "all-companies"
                        ? "bg-blue-600"
                        : "bg-gray-300"
                    }
                  `}>
                    <div
                      className={`
                      w-3 h-3 rounded-full bg-white shadow-sm transition-transform
                      ${
                        viewMode === "all-companies"
                          ? "translate-x-4"
                          : "translate-x-0.5"
                      }
                    `}
                    />
                  </div>
                </button>

                <p className="text-xs text-gray-500 mt-1 ml-6">
                  {viewMode === "all-companies"
                    ? "You can see data from all companies you have access to"
                    : "You can only see data from the selected company"}
                </p>
              </div>

              <div className="py-2">
                <div className="px-3 py-2">
                  <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Available Companies
                  </h4>
                </div>

                <div className="max-h-64 overflow-y-auto">
                  {accessibleCompanies.map((company) => {
                    const isSelected = tempSelectedIds.includes(company._id);
                    const isPrimary = company._id === primaryCompany?._id;
                    const companyRole = getRoleForCompany(company._id);

                    return (
                      <div
                        key={company._id}
                        className={`
                          mx-2 my-1 p-3 rounded-lg cursor-pointer transition-all
                          ${
                            isSelected
                              ? "bg-blue-50 border border-blue-200"
                              : "hover:bg-gray-50 border border-transparent"
                          }
                        `}
                        onClick={() => handleCompanyToggle(company._id)}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleCompanyToggle(company._id)}
                              onClick={(e) => e.stopPropagation()}
                              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-0 focus:ring-offset-0"
                            />

                            {company.logo &&
                            (company.logo[0]?.url || company.logo) ? (
                              <Image
                                src={company.logo[0]?.url || company.logo}
                                alt={company.companyName || "Company"}
                                width={24}
                                height={24}
                                className="h-6 w-6 rounded object-contain shadow-sm ring-1 ring-gray-200"
                              />
                            ) : (
                              <div className="h-6 w-6 rounded bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
                                <span className="text-white font-bold text-xs">
                                  {getInitials(company.companyName)}
                                </span>
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <p className="font-medium text-gray-900 truncate">
                                  {company.companyName}
                                </p>
                                {isPrimary && (
                                  <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full">
                                    Primary
                                  </span>
                                )}
                                {isAdminUser &&
                                  !userCompanyRoles.find(
                                    (r) => r.companyId?._id === company._id
                                  )}
                              </div>
                              <p className="text-sm text-gray-500 truncate">
                                {companyRole?.roleId?.displayName ||
                                  companyRole?.roleId?.name ||
                                  "Member"}{" "}
                                • {companyRole?.accessLevel || "company"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-1">
                            {!isPrimary && (
                              <button
                                onClick={(e) => {
                                  handleSetPrimary(company._id, e);
                                }}
                                className="p-1 hover:bg-blue-100 rounded text-xs"
                                title="Set as primary">
                                <span className="text-gray-500 hover:text-blue-600">
                                  ★
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  {tempSelectedIds.length === 0 &&
                    "Select at least one company"}
                  {tempSelectedIds.length > 0 &&
                    `${tempSelectedIds.length} ${
                      tempSelectedIds.length === 1 ? "company" : "companies"
                    } selected`}
                </p>
                <button
                  onClick={handleApplySelection}
                  disabled={tempSelectedIds.length === 0}
                  className={`
                    px-4 py-2 rounded-lg text-sm font-medium transition-colors
                    ${
                      tempSelectedIds.length > 0
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-gray-200 text-gray-400 cursor-not-allowed"
                    }
                  `}>
                  Apply
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CompanySwitcher;
