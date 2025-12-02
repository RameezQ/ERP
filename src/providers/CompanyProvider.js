"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { setGlobalSelectedCompanyIds } from "@/lib/apiInterceptor";

const CompanyContext = createContext();

export const CompanyProvider = ({ children }) => {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [currentCompanyId, setCurrentCompanyId] = useState(null);
  const [currentCompany, setCurrentCompany] = useState(null);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState([]);
  const [viewMode, setViewMode] = useState("all-companies"); // Default to all companies

  // Set default company immediately when session is available
  useEffect(() => {
    if (session?.user?.company) {
      const defaultCompanyId = session.user.company;
      setCurrentCompanyId(defaultCompanyId);
      // Don't set selectedCompanyIds by default
      // Set a lightweight currentCompany object from session so UI can show name immediately
      setCurrentCompany({
        _id: defaultCompanyId,
        companyName: session.user.companyName,
      });
    }
  }, [session?.user?.company]);

  // Check if user is admin or super_admin or system admin
  const isAdminUser =
    session?.user?.role === "admin" ||
    session?.user?.role === "super_admin" ||
    session?.user?.isSystem === true;

  // Fetch user's company roles
  const {
    data: userCompanyRoles = [],
    isLoading: rolesLoading,
    error: rolesError,
  } = useQuery({
    queryKey: ["userCompanyRoles"],
    queryFn: async () => {
      const response = await fetch("/api/user-company-roles");
      if (!response.ok) {
        throw new Error("Failed to fetch user company roles");
      }
      const result = await response.json();

      return result.data || [];
    },
    enabled: !!session?.user,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch all companies for admin users
  const {
    data: allCompanies = [],
    isLoading: companiesLoading,
    error: companiesError,
  } = useQuery({
    queryKey: ["allCompanies"],
    queryFn: async () => {
      const response = await fetch("/api/companies");
      if (!response.ok) throw new Error("Failed to fetch all companies");
      return response.json();
    },
    enabled: !!session?.user && isAdminUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const isLoading = rolesLoading || (isAdminUser && companiesLoading);
  const error = rolesError || companiesError;

  // Get accessible companies - admin users get all companies, regular users get only their role companies
  const companies = isAdminUser
    ? allCompanies
    : userCompanyRoles.map((role) => role.companyId).filter(Boolean);

  const primaryCompany = userCompanyRoles.find(
    (role) => role.isPrimary
  )?.companyId;

  // Update currentCompanyId when primaryCompany changes (only if not already set)
  useEffect(() => {
    if (primaryCompany?._id && !currentCompanyId) {
      setCurrentCompanyId(primaryCompany._id);
      // Don't set selectedCompanyIds by default
      setCurrentCompany(primaryCompany);
    } else if (
      userCompanyRoles.length > 0 &&
      companies[0]?._id &&
      !currentCompanyId
    ) {
      setCurrentCompanyId(companies[0]._id);
      // Don't set selectedCompanyIds by default
      setCurrentCompany(companies[0]);
    }
  }, [primaryCompany?._id, userCompanyRoles.length, companies.length]);

  // When companies load or currentCompanyId changes, try to replace the lightweight
  // currentCompany with the full company object from the companies array.
  useEffect(() => {
    if (!currentCompanyId) return;
    const found = companies.find((c) => c._id === currentCompanyId);
    if (found) setCurrentCompany(found);
  }, [companies, currentCompanyId]);

  useEffect(() => {
    if (viewMode === "current") {
      setGlobalSelectedCompanyIds(selectedCompanyIds);
    }
  }, [selectedCompanyIds]);

  const switchCompany = async (companyId) => {
    try {
      setCurrentCompanyId(companyId);
      // Don't automatically set selectedCompanyIds when switching
      // Attempt to resolve full object from known companies, otherwise leave id-only object
      const found = companies.find((c) => c._id === companyId);
      if (found) setCurrentCompany(found);
      else setCurrentCompany({ _id: companyId });

      window.dispatchEvent(
        new CustomEvent("companyChanged", {
          detail: { companyId, previousCompanyId: currentCompanyId },
        })
      );

      return true;
    } catch (error) {
      console.error("❌ Error switching company:", error);
      return false;
    }
  };

  const updateSelectedCompanies = (companyIds) => {
    if (!Array.isArray(companyIds)) {
      return false;
    }

    // Allow empty array to clear selection
    setSelectedCompanyIds(companyIds);

    // Don't change currentCompanyId - it should only change via makePrimaryCompany
    // The primary company is independent of the selected companies filter

    window.dispatchEvent(
      new CustomEvent("selectedCompaniesChanged", {
        detail: { selectedCompanyIds: companyIds },
      })
    );

    queryClient.invalidateQueries();

    return true;
  };

  const makePrimaryCompany = async (companyId) => {
    try {
      const response = await fetch("/api/user-company-roles/primary", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: session?.user?.id,
          companyId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to set primary company");
      }

      // Invalidate and refetch user company roles to get updated primary company
      await queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
      await queryClient.refetchQueries({ queryKey: ["userCompanyRoles"] });
      // Update currentCompanyId immediately
      setCurrentCompanyId(companyId);
      // Don't set selectedCompanyIds - let user choose
      const found = companies.find((c) => c._id === companyId);
      if (found) setCurrentCompany(found);
      else setCurrentCompany({ _id: companyId });

      // Dispatch event for other components to react
      window.dispatchEvent(
        new CustomEvent("primaryCompanyChanged", {
          detail: { companyId },
        })
      );

      return true;
    } catch (error) {
      console.error("❌ Error setting primary company:", error);
      return false;
    }
  };

  // Toggle view mode. If `mode` is provided, set explicitly; otherwise flip.
  const toggleViewMode = (mode) => {
    const newMode =
      mode || (viewMode === "current" ? "all-companies" : "current");

    // Don't automatically seed selectedCompanyIds - user must select manually
    setViewMode(newMode);
    window.dispatchEvent(
      new CustomEvent("viewModeChanged", {
        detail: { viewMode: newMode },
      })
    );

    // Update global header/interceptor so API calls reflect the mode immediately.
    if (newMode === "current") {
      const appliedSelected =
        selectedCompanyIds && selectedCompanyIds.length
          ? selectedCompanyIds
          : currentCompanyId
          ? [currentCompanyId]
          : companies[0]?._id
          ? [companies[0]._id]
          : [];
      if (appliedSelected.length) setGlobalSelectedCompanyIds(appliedSelected);
    } else {
      // all-companies mode -> clear company filter
      setGlobalSelectedCompanyIds([]);
    }

    queryClient.invalidateQueries({ queryKey: ["userCompanyRoles"] });
  };

  const getCurrentCompany = () => {
    // Prefer the explicit currentCompany state (which may be a lightweight
    // object seeded from session) and fall back to searching the companies array.
    if (currentCompany) return currentCompany;
    const foundCompany = companies.find(
      (company) => company._id === currentCompanyId
    );
    return foundCompany || null;
  };

  const getCurrentCompanyRole = () => {
    // Use primary company for role lookup instead of currentCompanyId
    const primaryCompanyId = primaryCompany?._id;

    const role = userCompanyRoles.find(
      (role) => role.companyId?._id === primaryCompanyId && role.isActive
    );

    if (!role && isAdminUser && primaryCompanyId) {
      return {
        roleId: {
          name: "admin",
          displayName: "Admin",
          permissions: [],
        },
        isActive: true,
        companyId: companies.find((c) => c._id === primaryCompanyId),
      };
    }

    return role;
  };

  const hasCompanyAccess = (companyId) => {
    if (isAdminUser) return true;

    return userCompanyRoles.some(
      (role) => role.companyId?._id === companyId && role.isActive
    );
  };

  const getSelectedCompanies = () => {
    return companies.filter((company) =>
      selectedCompanyIds.includes(company._id)
    );
  };

  const getUserCompanies = async (userId) => {
    try {
      const response = await fetch(`/api/user-company-roles?userId=${userId}`);
      if (!response.ok) throw new Error("Failed to fetch user companies");

      const result = await response.json();
      const userRoles = result.data || [];

      return userRoles
        .filter((role) => role.isActive && role.companyId)
        .map((role) => role.companyId);
    } catch (error) {
      console.error("Error fetching user companies:", error);
      return [];
    }
  };

  const value = {
    companies,
    currentCompanyId,
    currentCompany: getCurrentCompany(), // Use currentCompanyId to get current company
    currentCompanyRole: getCurrentCompanyRole(),
    selectedCompanyIds,
    selectedCompanies: getSelectedCompanies(),
    viewMode,
    isLoading,
    error,

    userCompanyRoles,
    primaryCompany,
    isAdminUser,

    switchCompany,
    updateSelectedCompanies,
    makePrimaryCompany,
    toggleViewMode,
    hasCompanyAccess,
    getUserCompanies,
  };

  return (
    <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
  );
};

export const useCompanyContext = () => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompanyContext must be used within a CompanyProvider");
  }
  return context;
};

export { CompanyContext };
