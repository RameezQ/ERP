"use client";

import { useState } from "react";
import { Spinner } from "@heroui/react";
import { Search, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ListLayout } from "@/components/layouts";
import { team as teamMetaData } from "@/utils/metaData";
import { SecButton } from "@/components/ui";
import TeamCard from "@/components/setup/team/TeamCard";
import { useSearch } from "@/hooks/useDebounce";
import { useTeams } from "@/hooks/useCrud";
import { useAuth } from "@/lib/useAuth";
import IconButton from "@/components/ui/IconButton";
import InputField from "@/components/reports/InputFiled";

const Page = () => {
  const router = useRouter();
  const { permissions } = useAuth();
  const [query, setQuery] = useState(0);
  const canCreateTeam = permissions?.hasPermission?.("team.create");
  const handleRefresh = () => {
    setQuery((prev) => prev + 1);
  };
  // Search
  const {
    searchTerm,
    debouncedSearchTerm,
    setSearchTerm,
    clearSearch,
    isSearching,
  } = useSearch("", 300);

  // CRUD hooks
  const { useGetAll, useDelete } = useTeams();

  const {
    data: teamsData,
    isLoading,
    error,
    refetch,
  } = useGetAll({
    search: debouncedSearchTerm,
    searchFields: ["teamName", "description"], // adjust fields
  });
  console.log(teamsData);
  const deleteMutation = useDelete();
  const teams = Array.isArray(teamsData?.data) ? teamsData?.data : [];
  console.log("Teams", teams);
  const shouldSearch = Boolean(debouncedSearchTerm?.trim());
  const displayedTeams = teams;

  async function handleDelete(item) {
    try {
      await deleteMutation.mutateAsync(item._id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  }

  return (
    <ListLayout
      metaData={teamMetaData}
      showBack={true}
      backUrl="/setup"
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex items-center flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:flex-initial sm:min-w-[280px]">
            <InputField
              size="sm"
              placeholder="Search teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-[32px]"
              inputClass="h-[32px]"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            {/* <SecButton
              size="sm"
              onPress={() => refetch()}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2"
            >
              <RefreshCcw
                size={16}
                className={isLoading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </SecButton> */}
            {canCreateTeam && (
              <motion.a>
                <IconButton
                  onPress={() => router.push("/config/team/addTeam")}
                  variant="shadow"
                >
                  <Plus />
                </IconButton>
              </motion.a>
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
            {!isSearching && Array.isArray(displayedTeams) && (
              <span className="text-xs bg-blue-100 dark:bg-blue-800 px-2 py-1 rounded-full">
                {displayedTeams.length} found
              </span>
            )}
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <Spinner size="lg" color="primary" />
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-2">
            Loading teams...
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="text-center py-12">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
            <p className="text-red-600 dark:text-red-400 font-medium">
              Error loading teams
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

      {/* Teams */}
      {!isLoading && !error && (
        <TeamCard teams={displayedTeams} refresh={refetch} />
      )}
    </ListLayout>
  );
};

export default Page;
