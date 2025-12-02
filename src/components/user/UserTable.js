"use client";

import React, { useState } from "react";
import {
  Pencil,
  Filter,
  TrashIcon,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { Pagination, Skeleton, Tooltip, Button } from "@heroui/react";
import { toast } from "sonner";

const UserTable = ({
  data = [],
  isLoading,
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const router = useRouter();
  const { permissions } = useAuth();
  const canEditUser = permissions?.hasPermission?.("user.edit");
  const [deletingId, setDeletingId] = useState(null);

  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-40 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-32 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-40 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-40 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-32 rounded-full" />
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <div className="overflow-x-auto rounded-2xl shadow border border-gray-200">
      <table className="min-w-full text-sm text-left table-auto">
        <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
          <tr>
            {["Employee", "Email", "Role", "Status", "Actions"].map(
              (head, idx) => (
                <th
                  key={idx}
                  className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap"
                >
                  {head}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody className="bg-white">
          {isLoading ? (
            <LoadingSkeleton />
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="7" className="px-6 py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                    <Filter className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-sm font-medium text-gray-900">
                    No users found
                  </h3>
                </div>
              </td>
            </tr>
          ) : (
            data.map((user, index) => (
              <tr
                key={user._id || index}
                className="hover:bg-gray-50 cursor-pointer hover:shadow-md even:bg-gray-50/50 transition-colors"
              >
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {user?.firstName}
                </td>
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {user.email}
                </td>
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {user.role || "N/A"}
                </td>
                <td className="p-3 border-b border-gray-100 text-center">
                  <div className="border border-gray-200 rounded-2xl bg-green-500 text-white">
                    {user.status}
                  </div>
                </td>
                <td className="p-3 border-b border-gray-100 text-center space-x-2">
                  {canEditUser && (
                    <Tooltip content="Edit" placement="top">
                      <button
                        onClick={() => router.push(`/admin/user/${user._id}`)}
                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 border border-gray-200 cursor-pointer rounded-md transition-colors duration-200 disabled:opacity-50"
                      >
                        <Pencil size={16} />
                      </button>
                    </Tooltip>
                  )}
                  <Tooltip content="Delete User" placement="top">
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          const res = await fetch(`/api/users?id=${user._id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            window.location.reload();
                            setDeletingId(user._id);
                            toast.success("User Deleted Successfully");
                          } else {
                            const err = await res.json();
                            alert(err.error || "Failed to Deleted");
                          }
                        } catch (err) {
                          alert("Network error");
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                      disabled={deletingId === user._id}
                      className="rounded-md border cursor-pointer border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                    >
                      {deletingId === user._id ? (
                        <div className="w-4 h-4 border-t-2 border-blue-500 rounded-full animate-spin"></div>
                      ) : (
                        <TrashIcon className="h-4 w-4 text-red-400" />
                      )}
                    </button>
                  </Tooltip>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* ✅ Pagination Section */}
      {totalPages > 1 && (!isLoading) ? (
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="flat"
              isIconOnly
              onPress={() => onPageChange(Math.max(1, currentPage - 1))}
              isDisabled={currentPage === 1 || isLoading}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <span className="text-sm text-gray-600 px-2">
              Page {currentPage} of {totalPages}
            </span>

            <Button
              size="sm"
              variant="flat"
              isIconOnly
              onPress={() =>
                onPageChange(Math.min(totalPages, currentPage + 1))
              }
              isDisabled={currentPage === totalPages || isLoading}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Pagination
            size="sm"
            total={totalPages}
            page={currentPage}
            onChange={onPageChange}
            showControls={false}
            className="hidden sm:flex"
            isDisabled={isLoading}
          />
        </div>
      ) : (
        ""
      )}
    </div>
  );
};

export default UserTable;
