"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { signOut, useSession } from "next-auth/react";
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  CogIcon,
  ArrowRightOnRectangleIcon,
  BuildingOfficeIcon,
} from "@heroicons/react/24/outline";
import { StarIcon } from "lucide-react";
import Button from "../ui/Button";
import { getInitials } from "@/lib/utils.js";
import { useCompanyContext } from "@/providers/CompanyProvider";
import InputField from "../reports/InputFiled";
import { useRouter } from "next/navigation";
import NotificationDropdown from "../notifications/NotificationDropdown";

const UserMenu = ({ user, isOpen, onClose }) => {
  const { update: updateSession } = useSession();
  const {
    currentCompany,
    currentCompanyId,
    companies: contextCompanies,
    makePrimaryCompany,
    selectedCompanyIds,
    updateSelectedCompanies,
    viewMode,
    toggleViewMode,
    isLoading: companiesLoading,
  } = useCompanyContext();

  // Helper to safely get avatar URL (same as profile page)
  const getAvatarUrl = (avatarArray) => {
    return avatarArray?.url || null;
  };

  const [tempSelectedIds, setTempSelectedIds] = useState([]);
  const [shouldApplyChanges, setShouldApplyChanges] = useState(false);
  const router = useRouter();

  // Clear selection when menu opens, unless filter is active - then load current selection
  useEffect(() => {
    if (isOpen) {
      if (viewMode === "current" && selectedCompanyIds.length > 0) {
        // Load existing selection if filter is active
        setTempSelectedIds([...selectedCompanyIds]);
      } else {
        // Start fresh if no filter
        setTempSelectedIds([]);
      }
      setShouldApplyChanges(false);
    }
  }, [isOpen, viewMode, selectedCompanyIds]);

  // Apply selection changes when filter is active
  useEffect(() => {
    if (
      shouldApplyChanges &&
      viewMode === "current" &&
      tempSelectedIds.length > 0 &&
      isOpen
    ) {
      const timer = setTimeout(() => {
        updateSelectedCompanies(tempSelectedIds);
        setShouldApplyChanges(false);
      }, 300); // Debounce to avoid too many updates

      return () => clearTimeout(timer);
    }
  }, [
    tempSelectedIds,
    viewMode,
    isOpen,
    shouldApplyChanges,
    updateSelectedCompanies,
  ]);

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const handleCompanyToggle = (companyId) => {
    setTempSelectedIds((prev) => {
      const isCurrentlySelected = prev.includes(companyId);
      return isCurrentlySelected
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId];
    });

    // Trigger apply changes if filter is active
    if (viewMode === "current") {
      setShouldApplyChanges(true);
    }
  };

  const handleSetPrimaryCompany = async (companyId, event) => {
    event.stopPropagation();
    event.preventDefault();

    try {
      const success = await makePrimaryCompany(companyId);

      if (success) {
        // Trigger session update to refetch user data from database
        await updateSession();

        // Use router.refresh() instead of window.reload to avoid double refresh
        router.refresh();

        // Close the menu
        onClose();
      }
    } catch (error) {
      console.error("Error setting primary company:", error);
    }
  };

  const handleViewModeToggle = (checked) => {
    if (checked) {
      // Switch to filtered mode only if companies are selected
      if (tempSelectedIds.length > 0) {
        updateSelectedCompanies(tempSelectedIds);
        toggleViewMode("current");
        // onClose(); // Close menu after applying
      }
      // If nothing selected, do nothing - user must select companies first
    } else {
      // Switch to all companies mode - clear selection and refresh
      updateSelectedCompanies([]); // Clear the selection
      toggleViewMode("all-companies");
      setTempSelectedIds([]);
      // onClose(); // Close menu after applying
    }
  };
  console.log(user);
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40"
            onClick={onClose}
          />

          {/* Menu */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="absolute right-0 top-full mt-2 !w-[400px] bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden"
          >
            {/* User Info Section */}
            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                {getAvatarUrl(user?.avatar) ? (
                  <img
                    height={48}
                    width={48}
                    src={getAvatarUrl(user.avatar)}
                    alt={user?.name || "User"}
                    className="h-12 w-12 rounded-full ring-2 ring-blue-200 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-lg font-semibold ring-2 ring-blue-200">
                    {getInitials(user?.name || "User")}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {user?.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.email}
                  </p>
                  <p className="text-xs font-semibold text-blue-600 truncate mt-1">
                    {currentCompany?.companyName || "No company"}
                  </p>
                </div>
              </div>
            </div>

            <div className="py-2">
              <button
                onClick={() => router.push("/profile")}
                className="flex cursor-pointer items-center border rounded-md border-gray-200 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-800 transition-all duration-200 group"
              >
                <UserCircleIcon className="h-5 w-5 mr-3 group-hover:text-gray-700" />
                <span className="font-medium">View Profile</span>
              </button>
              {contextCompanies.length > 1 && (
                <div className="mx-4 my-2">
                  <div className="my-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 flex items-center">
                      <BuildingOfficeIcon className="h-4 w-4 mr-2 text-blue-500" />
                      Select Companies
                    </h3>
                    <span className="text-xs text-gray-500">
                      {tempSelectedIds.length} of {contextCompanies.length}
                    </span>
                  </div>

                  {companiesLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className="flex items-center space-x-3 p-2"
                        >
                          <div className="h-4 w-4 rounded bg-gray-200 animate-pulse"></div>
                          <div className="h-6 w-6 rounded bg-gray-200 animate-pulse"></div>
                          <div className="flex-1">
                            <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : contextCompanies.length > 0 ? (
                    <>
                      <div className="max-h-48 overflow-y-auto space-y-1 border border-gray-200 rounded-lg p-2 bg-gray-50">
                        {contextCompanies.map((comp) => {
                          const isSelected = tempSelectedIds.includes(comp._id);
                          const isPrimary = comp._id === currentCompanyId;

                          return (
                            <div
                              key={comp._id}
                              className={`flex items-center space-x-3 p-2 rounded-lg transition-colors cursor-pointer group ${
                                isSelected
                                  ? "bg-blue-50 border border-blue-200"
                                  : "hover:bg-gray-100"
                              }`}
                              style={{
                                backgroundColor: comp.brandColor
                                  ? `${comp.brandColor}20`
                                  : isSelected
                                  ? "#EFF6FF"
                                  : "transparent",
                                border: isSelected
                                  ? `2px solid ${comp.brandColor || "#3B82F6"}`
                                  : "none",
                              }}
                              onClick={() => handleCompanyToggle(comp._id)}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleCompanyToggle(comp._id)}
                                onClick={(e) => e.stopPropagation()}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-0 focus:ring-offset-0"
                              />

                              {comp.logo && comp.logo[0]?.url ? (
                                <img
                                  src={comp.logo[0].url}
                                  alt={comp.companyName}
                                  width={24}
                                  height={24}
                                  className="h-6 w-6 rounded object-contain shadow-sm ring-1 ring-gray-200"
                                />
                              ) : (
                                <div
                                  className="h-6 w-6 rounded flex items-center justify-center shadow-sm"
                                  style={{
                                    backgroundColor:
                                      comp.brandColor || "#3B82F6",
                                  }}
                                >
                                  <span className="text-white font-bold text-xs">
                                    {getInitials(comp.companyName)}
                                  </span>
                                </div>
                              )}

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2">
                                  <p className="text-sm font-medium text-gray-900 truncate group-hover:text-gray-800">
                                    {comp.companyName}
                                  </p>
                                  {isPrimary && (
                                    <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-medium">
                                      Primary
                                    </span>
                                  )}
                                </div>
                                {comp.email && (
                                  <p className="text-xs text-gray-500 truncate">
                                    {comp.email}
                                  </p>
                                )}
                              </div>

                              {/* {!isPrimary && (
                                <button
                                  onClick={(e) =>
                                    handleSetPrimaryCompany(comp._id, e)
                                  }
                                  className="p-1 hover:bg-blue-100 rounded text-xs transition-colors cursor-pointer"
                                  title="Set as primary"
                                >
                                  <StarIcon className="size-5 text-gray-400 hover:text-blue-600" />
                                </button>
                              )} */}
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <label
                          className={`inline-flex items-center space-x-2 ${
                            tempSelectedIds.length > 0
                              ? "cursor-pointer"
                              : "cursor-not-allowed opacity-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={viewMode === "current"}
                            onChange={(e) =>
                              handleViewModeToggle(e.target.checked)
                            }
                            disabled={tempSelectedIds.length === 0}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-0 disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                          <span className="text-sm text-gray-700">
                            Show only selected companies data
                          </span>
                        </label>
                        <p className="text-xs text-gray-500 mt-1 ml-6">
                          {viewMode === "current"
                            ? `Viewing ${
                                tempSelectedIds.length ||
                                selectedCompanyIds.length
                              } selected ${
                                (tempSelectedIds.length ||
                                  selectedCompanyIds.length) === 1
                                  ? "company"
                                  : "companies"
                              }`
                            : tempSelectedIds.length === 0
                            ? "Select companies above to enable filtering"
                            : "Viewing all companies data"}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      <BuildingOfficeIcon className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">No companies found</p>
                    </div>
                  )}
                </div>
              )}

              {/* <button
                className="flex cursor-pointer items-center w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-800 transition-all duration-200 group"
                onClick={() => router.push("/settings")}
              >
                <CogIcon className="h-5 w-5 mr-3 group-hover:text-gray-700" />
                <span className="font-medium">Settings</span>
              </button> */}

              <div className="mx-4 my-2 border-t border-gray-200"></div>

              <button
                className="flex cursor-pointer items-center w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-all duration-200 group"
                onClick={handleSignOut}
              >
                <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3 group-hover:text-red-700" />
                <span className="font-medium">Sign Out</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default function Header() {
  const { data: session } = useSession();
  const { currentCompany } = useCompanyContext();
  const router = useRouter();

  const [userData, setUserData] = useState(null);
  const [userDataLoading, setUserDataLoading] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch user data from API like profile page
  const fetchUserData = async (userId) => {
    if (!userId) return;

    try {
      setUserDataLoading(true);
      const response = await fetch(`/api/users/${userId}`);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = await response.json();
      setUserData(data);
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setUserDataLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) {
      fetchUserData(session.user.id);
    }
  }, [session?.user?.id]);

  // Helper to safely get avatar URL (same as profile page)
  const getAvatarUrl = (avatarArray) => {
    return avatarArray?.url || null;
  };

  const user = userData;

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuOpen && !event.target.closest(".user-menu-container")) {
        setUserMenuOpen(false);
      }
      if (
        notificationMenuOpen &&
        !event.target.closest(".notification-menu-container")
      ) {
        setNotificationMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [userMenuOpen, notificationMenuOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
    }
  };

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-ww/95 backdrop-blur-sm border-b border-gray-200/60 px-6 py-2 sticky top-0 z-30"
    >
      <div className="flex items-center justify-between">
        {/* Left side - Mobile menu and search */}
        <div className="flex items-center space-x-6">
          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden hover:bg-gray-50 hover:text-gray-700 transition-colors focus:ring-0 focus:ring-offset-0"
            onClick={() => {
              document.dispatchEvent(new CustomEvent("toggleSidebar"));
            }}
          >
            <Bars3Icon className="h-5 w-5" />
          </Button>

          {/* Search */}
          <form onSubmit={handleSearch} className="hidden sm:block">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-[53%] -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <InputField
                type="text"
                placeholder="Search employees, departments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 lg:w-80 transition-all duration-200"
                inputClass="pl-8 text-sm w-64 lg:w-80"
                size="sm"
              />
            </div>
          </form>
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative notification-menu-container">
            <NotificationDropdown currentUser={user} />
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="sm:hidden hover:bg-gray-50 hover:text-gray-700 transition-colors focus:ring-0 focus:ring-offset-0"
          >
            <MagnifyingGlassIcon className="h-5 w-5" />
          </Button>

          <div className="relative user-menu-container ">
            <Button
              variant="ghost"
              onClick={() => {
                setUserMenuOpen(!userMenuOpen);
                setNotificationMenuOpen(false);
              }}
              className="flex items-center border border-gray-200 cursor-pointer space-x-3 px-3 py-2 hover:bg-gray-50 hover:shadow-sm transition-all duration-200 rounded-lg focus:ring-0 focus:ring-offset-0"
            >
              {getAvatarUrl(user?.avatar) ? (
                <img
                  height={32}
                  width={32}
                  src={getAvatarUrl(user.avatar)}
                  alt={user?.name || "User"}
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-gray-200"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-sm font-medium ring-2 ring-blue-100">
                  {getInitials(user?.name || "User")}
                </div>
              )}
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold text-gray-900 leading-tight">
                  {user?.name || user?.firstName || user?.email}
                </p>
                <p className="text-xs text-gray-500 leading-tight truncate">
                  {currentCompany?.companyName || "No company"}
                </p>
              </div>
            </Button>

            <UserMenu
              user={user}
              isOpen={userMenuOpen}
              onClose={() => setUserMenuOpen(false)}
            />
          </div>
        </div>
      </div>
    </motion.header>
  );
}
