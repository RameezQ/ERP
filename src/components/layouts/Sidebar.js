// 🎯 CLEAN NESTED SIDEBAR - Edit modules in /src/data/sidebarModules.js only!
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  HomeIcon,
  UserGroupIcon,
  ClockIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  Cog6ToothIcon,
  WrenchScrewdriverIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  InboxIcon,
  AcademicCapIcon,
  EnvelopeIcon,
  BuildingOffice2Icon,
  UserIcon,
  UsersIcon,
  ChevronDownIcon,
  XMarkIcon,
  CubeIcon,
  FolderIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  IdentificationIcon,
  DocumentChartBarIcon,
  PaperClipIcon,
  ServerIcon,
  PuzzlePieceIcon,
  BellAlertIcon,
  ChartPieIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  Cog8ToothIcon,
  DocumentPlusIcon,
  TagIcon,
  InformationCircleIcon,
  HandThumbUpIcon,
  ArrowPathRoundedSquareIcon,
  PlusCircleIcon,
  TrophyIcon,
  CalendarDaysIcon,
  PaperAirplaneIcon,
  UserCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { GMSLogo } from "../ui/Logo";
import { useAuth } from "@/lib/useAuth.js";
import { cn } from "@/lib/utils.js";
import {
  getNestedSidebarModules,
  getSidebarModules,
} from "@/data/sidebarModules.js";

// 🚀 SINGLE SOURCE OF TRUTH - Edit modules in /src/data/sidebarModules.js only!
const SIDEBAR_MODULES = getNestedSidebarModules();

// Export function for permissions
export { getSidebarModules };

// 🎨 Icon mapping for dynamic loading
const iconMap = {
  HomeIcon,
  UserGroupIcon,
  ClockIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  Cog6ToothIcon,
  BuildingOffice2Icon,
  UserIcon,
  UsersIcon,
  CubeIcon,
  FolderIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  AcademicCapIcon,
  KeyIcon,
  InboxIcon,
  DocumentTextIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  WrenchScrewdriverIcon,
  EnvelopeIcon,
  MagnifyingGlassIcon,
  ArrowTrendingUpIcon,
  IdentificationIcon,
  DocumentChartBarIcon,
  PaperClipIcon,
  ServerIcon,
  PuzzlePieceIcon,
  BellAlertIcon,
  ChartPieIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  Cog8ToothIcon,
  DocumentPlusIcon,
  TagIcon,
  InformationCircleIcon,
  HandThumbUpIcon,
  ArrowPathRoundedSquareIcon,
  PlusCircleIcon,
  TrophyIcon,
  CalendarDaysIcon,
  PaperAirplaneIcon,
  UserCircleIcon,
  ExclamationTriangleIcon,
};

// 🎭 Main Sidebar Component
export default function Sidebar({
  sidebarOpen: externalSidebarOpen,
  setSidebarOpen: externalSetSidebarOpen,
}) {
  const pathname = usePathname();
  const { user, permissions } = useAuth();

  // 🔄 Internal state for sidebar when not controlled externally
  const [internalSidebarOpen, setInternalSidebarOpen] = useState(false);

  // Use external state if provided, otherwise use internal state
  const sidebarOpen =
    externalSidebarOpen !== undefined
      ? externalSidebarOpen
      : internalSidebarOpen;
  const setSidebarOpen = externalSetSidebarOpen || setInternalSidebarOpen;

  // 🔄 State for collapsible categories
  const [expandedCategories, setExpandedCategories] = useState(new Set());

  // Listen for global toggle events dispatched from Header mobile button
  useEffect(() => {
    const handleToggleSidebar = () => {
      setSidebarOpen((prev) => !prev);
    };

    document.addEventListener("toggleSidebar", handleToggleSidebar);
    return () => {
      document.removeEventListener("toggleSidebar", handleToggleSidebar);
    };
  }, [setSidebarOpen]);

  // 🚀 SMART menu generation from SIDEBAR_MODULES
  const menuItems = useMemo(() => {
    if (!user || !permissions || !permissions.hasPermission) {
      console.log("🔄 User or permissions not loaded yet");
      return [];
    }

    // console.log("📋 Total Modules:", SIDEBAR_MODULES.length);
    // console.log(
    //   "🔑 User permissions available:",
    //   !!permissions.userPermissions
    // );

    const processedItems = [];

    SIDEBAR_MODULES.forEach((module) => {
      if (module.category) {
        // This is a category with children
        const hasAdminAccess = !module.adminOnly || permissions.isAdmin;
        if (!hasAdminAccess) return;

        const accessibleChildren = module.children.filter((child) => {
          const hasChildAdminAccess = !child.adminOnly || permissions.isAdmin;
          const hasChildPermission = permissions.hasPermission(
            child.permission
          );
          return hasChildAdminAccess && hasChildPermission;
        });

        if (accessibleChildren.length > 0) {
          const IconComponent = iconMap[module.icon] || UserIcon;
          processedItems.push({
            ...module,
            IconComponent,
            children: accessibleChildren.map((child) => ({
              ...child,
              IconComponent: iconMap[child.icon] || UserIcon,
            })),
          });
        }
      } else if (module.name) {
        // This is a direct module
        const hasAdminAccess = !module.adminOnly || permissions.isAdmin;
        const hasModulePermission = permissions.hasPermission(
          module.permission
        );

        if (hasAdminAccess && hasModulePermission) {
          const IconComponent = iconMap[module.icon] || UserIcon;
          processedItems.push({
            ...module,
            IconComponent,
          });
        }
      }
    });

    // console.log("✅ Accessible modules/categories:", processedItems.length);
    return processedItems;
  }, [user, permissions]);

  // 🎯 Toggle category expansion
  const toggleCategory = useCallback((categoryName) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryName)) {
        newSet.delete(categoryName);
      } else {
        newSet.add(categoryName);
      }
      return newSet;
    });
  }, []);

  // 🔄 Auto-expand categories based on current route
  useEffect(() => {
    SIDEBAR_MODULES.forEach((module) => {
      if (module.category && module.children) {
        const hasActiveChild = module.children.some(
          (child) =>
            pathname === child.route || pathname.startsWith(child.route + "/")
        );
        if (hasActiveChild) {
          setExpandedCategories((prev) => new Set([...prev, module.category]));
        }
      }
    });
  }, [pathname]);

  // 🎨 Render individual menu item
  const renderMenuItem = (item, isChild = false) => {
    const isActive =
      pathname === item.route || pathname.startsWith(item.route + "/");

    return (
      <Link
        key={item.name}
        href={item.route}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "group flex items-center px-3 py-2 text-sm font-medium rounded-md cursor-pointer transition-all duration-200",
          isChild ? "ml-6 pl-4" : "",
          isActive
            ? "bg-blue-100 text-blue-700 border-r-2 border-blue-500"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        )}
      >
        <item.IconComponent
          className={cn(
            "mr-3 h-5 w-5 transition-colors",
            isActive
              ? "text-blue-500"
              : "text-gray-400 group-hover:text-gray-500"
          )}
        />
        <span className="truncate">{item.name}</span>
      </Link>
    );
  };

  // 🎨 Render category with children
  const renderCategory = (category) => {
    const isExpanded = expandedCategories.has(category.category);

    return (
      <div key={category.category} className="space-y-1">
        <button
          onClick={() => toggleCategory(category.category)}
          className="group w-full flex items-center px-3 py-2 text-sm cursor-pointer font-medium text-gray-600 rounded-md hover:bg-gray-100 hover:text-gray-900 transition-all duration-200"
        >
          <category.IconComponent className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500" />
          <span className="flex-1 text-left truncate">{category.category}</span>
          <ChevronDownIcon
            className={cn(
              "h-4 w-4 text-gray-400 transition-transform duration-200",
              isExpanded ? "rotate-180" : ""
            )}
          />
        </button>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-1">
                {category.children.map((child) => renderMenuItem(child, true))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header - Fixed at top */}
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-4 border-b border-gray-200 h-[71.68px]">
          <GMSLogo className="h-8 w-auto" />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {/* Navigation */}
          <nav className="px-2 py-4 space-y-1">
            {menuItems.map((item) =>
              item.category ? renderCategory(item) : renderMenuItem(item)
            )}
          </nav>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-gray-200">
            <div className="text-xs text-gray-500">
              👋 {user?.name || "User"}
            </div>
            {/* <div className="text-xs text-gray-400">
              🔑 {permissions?.userPermissions?.length || 0} permissions
            </div> */}
          </div>
        </div>
      </div>
    </>
  );
}
