"use client";

import React, { useState } from "react";
import { Spinner, Input } from "@heroui/react";
import { RefreshCcw, Plus, Building2, Search, X } from "lucide-react";
import { useSession } from "next-auth/react";

// Components
import Cells from "@/components/setup/companies/Cells";
import ListLayout from "@/components/layouts/ListLayout";
import SecButton from "@/components/ui/SecButton";
import CompanyFormModal from "@/components/setup/companies/CompanyFormModal";
import { PrimaryButton } from "@/components/ui";

// Constants
import { companyMetaData } from "@/utils/metaData";

// CRUD Hooks
import { useCompanies } from "@/hooks/useCrud";
import { useSearch } from "@/hooks/useDebounce";
import InputField from "@/components/reports/InputFiled";
import { useAuth } from "@/lib/useAuth";

const Page = () => {
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { permissions } = useAuth();
  const canAddCompany = permissions?.hasPermission?.("company.create");

  // Search functionality
  const {
    searchTerm,
    debouncedSearchTerm,
    setSearchTerm,
    clearSearch,
    isSearching,
  } = useSearch("", 300);

  // Get user session
  const { data: session } = useSession();
  const user = session?.user;

  // Use the CRUD hooks - Fix: Use useGetAll with search params
  const { useGetAll, useDelete } = useCompanies();

  // Fetch companies with search parameters
  const {
    data: companiesData,
    isLoading,
    error,
    refetch,
  } = useGetAll({
    search: debouncedSearchTerm,
    searchFields: ["companyName", "email", "mobileNo", "website"],
  });

  const deleteMutation = useDelete();
  const companies = companiesData?.companies || [];

  const shouldSearch = Boolean(debouncedSearchTerm?.trim());
  const displayedCompanies = companies;

  // Handle delete
  async function handleDelete(item) {
    try {
      await deleteMutation.mutateAsync(item._id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  }
  function handleRefresh() {
    setIsRefreshing(true); // immediately show loading
    refetch().finally(() => {
      setIsRefreshing(false); // stop after fetch completes
    });
  }
  return (
    <ListLayout
      metaData={{
        ...companyMetaData,
      }}
      showBack={true}
      backUrl="/setup"
      showHome={true}
      isRefresh={false}
      actions={
        <div className="flex items-center flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial sm:min-w-[280px]">
            <InputField
              size="sm"
              placeholder="Search companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              startContent={<Search size={18} className={`text-gray-400 `} />}
              inputClass="h-[32px]"
              className="h-[32px]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <SecButton
              size="sm"
              onPress={handleRefresh}
              disabled={isLoading || isRefreshing}
              className="flex items-center gap-2 px-4 py-2"
            >
              <RefreshCcw
                size={16}
                className={isLoading || isRefreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </SecButton>
            {canAddCompany && (
            <PrimaryButton 
              size="sm"
              onPress={() => {
                // Fix: Use onPress instead of onClick
                setEditingId(null);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Add Company</span>
              <span className="sm:hidden">Add</span>
            </PrimaryButton>
            )}
            
          </div>
        </div>
      }
    >
      {/* Search Results Banner */}
      {shouldSearch && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
            <Search size={16} />
            <span className="text-sm font-medium">
              {isSearching
                ? "Searching..."
                : `Search results for "${debouncedSearchTerm}"`}
            </span>
            {!isSearching && displayedCompanies && (
              <span className="text-xs bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded-full">
                {displayedCompanies.length} found
              </span>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {(isLoading || isRefreshing) && (
        <div className="flex justify-center items-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Spinner size="lg" color="primary" />
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Loading companies...
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="text-center py-12">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
            <p className="text-red-600 dark:text-red-400 font-medium">
              Error loading companies
            </p>
            <p className="text-red-500 dark:text-red-400 text-sm mt-1">
              {error.message}
            </p>
            <SecButton onPress={() => refetch()} className="mt-4" size="sm">
              Try Again
            </SecButton>
          </div>
        </div>
      )}

      {/* Companies List */}
      {!isLoading && !error && !isRefreshing && (
        <Cells
          data={displayedCompanies}
          onEdit={(item) => {
            // Fix: Pass the full item object
            setEditingId(item);
            setModalOpen(true);
          }}
          onDelete={handleDelete} // Fix: Use the handleDelete function
          isLoading={deleteMutation.isPending}
        />
      )}

      {/* Empty State */}
      {!isLoading && !error && displayedCompanies?.length === 0 && (
        <div className="text-center py-12">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-8">
            <Building2 size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {shouldSearch ? "No companies found" : "No companies yet"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {shouldSearch
                ? `No companies match "${debouncedSearchTerm}". Try a different search term.`
                : "Get started by creating your first company."}
            </p>
            {shouldSearch ? (
              <SecButton onPress={clearSearch} size="sm">
                Clear Search
              </SecButton>
            ) : (
              <PrimaryButton
                onPress={() => {
                  setEditingId(null);
                  setModalOpen(true);
                }}
                size="sm"
              >
                <Plus size={16} />
                Add First Company
              </PrimaryButton>
            )}
          </div>
        </div>
      )}

      {/* Modal */}
      <CompanyFormModal
        isOpen={isModalOpen}
        onOpenChange={setModalOpen}
        data={editingId} 
        user={user}
        setCompany={() => refetch()} 
      />
    </ListLayout>
  );
};

export default Page;
