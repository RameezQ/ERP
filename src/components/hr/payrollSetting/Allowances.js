"use client";

import { useState, useEffect } from "react";
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useCrud } from "@/hooks/useCrud";
import { allowancesApi } from "@/lib/api/crudApi";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { toast } from "sonner";
import { useAuth } from "@/lib/useAuth.js";
import { formatCurrency } from "@/lib/utils.js";
import { ListLayout } from "@/components/layouts";
import { AllowanceMetaData } from "@/utils/metaData";
import { Input, Skeleton, Tooltip } from "@heroui/react";
import { currencyOptions } from "@/utils/Enums";
import InputField from "@/components/reports/InputFiled";
import IconButton from "@/components/ui/IconButton";
import { PrimaryButton, SecButton } from "@/components/ui";
import { ArrowDownUp } from "lucide-react";
import Sorting from "@/components/ui/Sorting";

export default function Allowances() {
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [form, setForm] = useState({
    name: "",
    type: "Fixed",
    value: "",
    currency: "PKR",
    companyId: "",
    active: true,
  });

  const { currentCompanyId, currentCompany } = useCompanyContext();
  const { user } = useAuth();

  const { useGetAll, useCreate, useUpdate, useDelete } = useCrud(
    "payroll-allowances",
    allowancesApi,
    {
      enableRefetchOnWindowFocus: true,
      staleTime: 10_000,
    }
  );

  // Include refreshKey in the query to force refetch
  const { data, isLoading, error, refetch } = useGetAll(
    {
      companyId: currentCompanyId,
      search: search,
      sortBy,
      sortOrder,
      _refreshKey: refreshKey,
    },
    { enabled: !!currentCompanyId }
  );

  const rows = data?.allowances || [];
  const defaultCurrency = currentCompany?.currency || user?.currency || "PKR";

  // Handle refresh button click
  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    refetch();
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  // Fetch companies when modal opens
  useEffect(() => {
    if (showForm) {
      fetchCompanies();
    }
  }, [showForm]);

  const fetchCompanies = async () => {
    setLoadingCompanies(true);
    try {
      const response = await fetch("/api/setup/companies");
      const data = await response.json();
      console.log("Company Data", data);
      setCompanies(data.companies || data || []);
    } catch (error) {
      console.error("Error fetching companies:", error);
      toast.error("Failed to load companies");
    } finally {
      setLoadingCompanies(false);
    }
  };

  const createMutation = useCreate({
    onSuccess: () => {
      setShowForm(false);
      setRefreshKey((prev) => prev + 1);
      refetch();
      toast.success("Allowance created successfully");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to create allowance");
    },
  });

  const updateMutation = useUpdate({
    onSuccess: () => {
      setShowForm(false);
      setRefreshKey((prev) => prev + 1);
      refetch();
      toast.success("Allowance updated successfully");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to update allowance");
    },
  });

  const deleteMutation = useDelete({
    onSuccess: () => {
      setRefreshKey((prev) => prev + 1);
      refetch();
      toast.success("Allowance deleted successfully");
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to delete allowance");
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: "",
      type: "Fixed",
      value: "",
      currency: defaultCurrency,
      companyId: currentCompanyId || "",
      active: true,
    });
    setShowForm(true);
  };

  const openEdit = (row) => {
    setEditing(row._id);
    setForm({
      name: row.name,
      type: row.type,
      value: row.value,
      currency: row.currency || defaultCurrency,
      companyId: row.companyId?._id || row.companyId || currentCompanyId || "",
      active: row.active,
    });
    setShowForm(true);
  };

  const normalizeForm = (f) => ({
    name: f.name.trim(),
    type: f.type,
    value: f.type === "Fixed" ? Number(f.value) || 0 : Number(f.value) || 0,
    currency: f.currency || defaultCurrency,
    companyId: f.companyId || currentCompanyId,
    active: !!f.active,
    createdBy: user?._id || user?.id,
  });

  const save = (e) => {
    e?.preventDefault?.();
    if (!form.name || form.value === "") {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!form.companyId) {
      toast.error("Please select a company");
      return;
    }

    const base = {
      ...normalizeForm(form),
      currency: form.currency || defaultCurrency,
      companyId: form.companyId,
    };

    if (editing) {
      updateMutation.mutate({
        id: editing,
        data: { ...base, updatedBy: user?._id || user?.id },
      });
    } else {
      createMutation.mutate(base);
    }
  };

  const remove = (row) => {
    if (confirm("Are you sure you want to delete this allowance?")) {
      deleteMutation.mutate(row._id);
    }
  };
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-52 rounded" />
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
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-16 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-16 rounded-full" />
          </td>
        </tr>
      ))}
    </>
  );
  return (
    <ListLayout
      metaData={AllowanceMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-2 items-center">
          <div>
            <InputField
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search allowances..."
            />
          </div>

          <Tooltip
            content="Add Allowances"
            className="text-gray-700 text-xs"
            showArrow={true}
            closeDelay={100}>
            <IconButton color="primary" onClick={openNew}>
              <PlusIcon className="h-5 w-5 text-white" />
            </IconButton>
          </Tooltip>
        </div>
      }>
      <div className="">
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-100"
                 >
                  <Sorting
                    label="Name"
                    columnKey="name"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    handleSort={handleSort}
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Value
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Created By
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Company
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {isLoading ? (
                <LoadingSkeleton />
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    className="px-4 py-8 text-center text-sm text-gray-500"
                    colSpan={7}>
                    No allowances found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id || row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.type}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.type === "Fixed" ? (
                        <span>
                          {formatCurrency(
                            row.value,
                            row.currency || defaultCurrency
                          )}
                        </span>
                      ) : (
                        <span>{row.value}%</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {row.active ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-300">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.createdBy?.name || "Unknown"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.companyId?.companyName || "Unknown"}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      <div className="inline-flex items-center gap-2">
                        <Tooltip content="Edit" placement="top">
                          <button
                            onClick={() => openEdit(row)}
                            className="rounded-md border cursor-pointer border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100">
                            <PencilIcon className="h-4 w-4 text-green-400" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Delete" placement="top">
                          <button
                            onClick={() => remove(row)}
                            className="rounded-md border cursor-pointer border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100">
                            <TrashIcon className="h-4 w-4 text-red-400" />
                          </button>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
              <div className="flex items-center justify-between border-b px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-800">
                  {editing ? "Edit Allowance" : "New Allowance"}
                </h3>
                <Tooltip content="Close" placement="top">
                  <button
                    onClick={() => setShowForm(false)}
                    className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 cursor-pointer">
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </Tooltip>
              </div>
              <form onSubmit={save} className="space-y-4 px-4 py-4">
                {/* Company Select Field */}
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Company <span className="text-red-500">*</span>
                  </label>
                  <select
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={form.companyId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, companyId: e.target.value }))
                    }
                    required
                    disabled={loadingCompanies}>
                    <option value="">
                      {loadingCompanies
                        ? "Loading companies..."
                        : "Select a company"}
                    </option>
                    {companies.map((company) => (
                      <option
                        key={company._id || company.id}
                        value={company._id || company.id}>
                        {company.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700">
                      Type
                    </label>
                    <select
                      className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      value={form.type}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, type: e.target.value }))
                      }>
                      <option>Fixed</option>
                      <option>Percentage</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700">
                      {form.type === "Fixed" ? "Amount" : "Rate (%)"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      value={form.value}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, value: e.target.value }))
                      }
                      step="0.01"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700">
                    Currency
                  </label>
                  <select
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={form.currency || defaultCurrency}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, currency: e.target.value }))
                    }>
                    {currencyOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, active: e.target.checked }))
                      }
                    />
                    Active
                  </label>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <Tooltip content="Cancel" placement="top">
                    <SecButton
                      size="sm"
                      type="button"
                      onClick={() => setShowForm(false)}>
                      Cancel
                    </SecButton>
                  </Tooltip>
                  <Tooltip content="Save" placement="top">
                    <PrimaryButton
                      size="sm"
                      type="submit"
                      disabled={
                        createMutation.isPending || updateMutation.isPending
                      }>
                      {createMutation.isPending || updateMutation.isPending
                        ? "Saving..."
                        : "Save"}
                    </PrimaryButton>
                  </Tooltip>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ListLayout>
  );
}
