"use client";

import { ListLayout } from "@/components/layouts";
import { PrimaryButton, SecButton } from "@/components/ui";
import { userMetaData } from "@/utils/metaData";
import { Tooltip } from "@heroui/react";
import { Search, UserPlus } from "lucide-react";
import React, { useState, useEffect } from "react";
import { useSearch } from "@/hooks/useDebounce";
import { useRouter } from "next/navigation";
import UserTable from "@/components/user/UserTable";
import { useEmployees } from "@/hooks/useCrud";
import { useUsers } from "@/hooks/useCrud";
import InputField from "@/components/reports/InputFiled";
import { useAuth } from "@/lib/useAuth";

const Page = () => {
  const { useGetAll: useGetUsers } = useUsers();
  const { permissions } = useAuth();
  const canCreateUser = permissions?.hasPermission?.("users.create");
  const router = useRouter();

  const [filters, setFilters] = useState({
    search: "",
    page: 1,
    pageSize: 12,
    sortBy: "createdAt",
    sortOrder: "desc",
    status: "all",
    department: "all",
    company: "all",
    designation: "all",
    isUser: true,
  });

  const { data, isLoading, isRefetching, refetch } = useGetUsers(filters);
  const { searchTerm, debouncedSearchTerm, setSearchTerm } = useSearch("");

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: debouncedSearchTerm,
      page: 1,
    }));
  }, [debouncedSearchTerm]);

  const handlePageChange = (page) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  // ✅ Simplified refresh
  const handleRefresh = () => {
    refetch();
  };

  return (
    <ListLayout
      metaData={userMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-3 items-center">
          <InputField
            size="sm"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            startContent={<Search size={18} className="text-gray-400" />}
          />
          {canCreateUser && (
            <Tooltip content="Add New User" showArrow={true} closeDelay={100}>
              <PrimaryButton
                size="sm"
                onClick={() => router.push("/admin/user/addUser")}
              >
                <UserPlus />
              </PrimaryButton>
            </Tooltip>
          )}
        </div>
      }
    >
      <UserTable
        data={data?.users || []}
        isLoading={isLoading || isRefetching} // ✅
        currentPage={data?.page || 1}
        totalPages={data?.total || 1}
        onPageChange={handlePageChange}
      />
    </ListLayout>
  );
};
export default Page;
