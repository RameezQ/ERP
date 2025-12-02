"use client";

import { useEffect, useState } from "react";
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useCrud } from "@/hooks/useCrud";
import { deductionsApi } from "@/lib/api/crudApi";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { toast } from "sonner";
import { useAuth } from "@/lib/useAuth.js";
import { formatCurrency } from "@/lib/utils.js";
import { ListLayout } from "@/components/layouts";
import {
  Input,
  Skeleton,
  Tooltip,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  Select,
  SelectItem,
  Checkbox,
} from "@heroui/react";
import { DeductionMetaData } from "@/utils/metaData";
import { PrimaryButton, SecButton } from "@/components/ui";
import { RefreshCcw } from "lucide-react";
import { currencyOptions } from "@/utils/Enums";
import InputField from "@/components/reports/InputFiled";
import IconButton from "@/components/ui/IconButton";

export default function Deductions() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    type: "Fixed",
    value: "",
    active: true,
    companyId: "",
    addInSalary: false,
    // New day-based fields
    daysBased: false,
    workingDays: [],
    ratePerDay: "",
  });

  const { currentCompanyId, currentCompany } = useCompanyContext();
  const { user } = useAuth();
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const { useGetAll, useCreate, useUpdate, useDelete } = useCrud(
    "payroll-deductions",
    deductionsApi,
    {
      enableRefetchOnWindowFocus: true,
      staleTime: 10_000,
    }
  );

  const { data, isLoading, error, refetch } = useGetAll(
    { companyId: currentCompanyId, search: search, _refreshKey: refreshKey },
    { enabled: !!currentCompanyId }
  );

  const rows = data?.deductions || [];
  const defaultCurrency = currentCompany?.currency || user?.currency || "PKR";

  const createMutation = useCreate({ onSuccess: () => setShowForm(false) });
  const updateMutation = useUpdate({ onSuccess: () => setShowForm(false) });
  const deleteMutation = useDelete();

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
  useEffect(() => {
    if (showForm) {
      fetchCompanies();
    }
  }, [showForm]);
  const openNew = () => {
    setEditing(null);
    setForm({
      name: "",
      type: "Fixed",
      value: "",
      currency: defaultCurrency,
      companyId: currentCompanyId || "",
      active: true,
      addInSalary: false,
      daysBased: false,
      workingDays: [],
      ratePerDay: "",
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
      addInSalary: row.addInSalary || false,
      daysBased: row.daysBased || false,
      workingDays: row.workingDays || [],
      ratePerDay: row.ratePerDay || "",
    });
    setShowForm(true);
  };

  const normalizeForm = (f) => ({
    name: f.name.trim(),
    type: f.type,
    value: f.daysBased
      ? 0
      : f.type === "Fixed"
      ? Number(f.value) || 0
      : Number(f.value) || 0,
    companyId: f.companyId || currentCompanyId,
    active: !!f.active,
    addInSalary: !!f.addInSalary,
    daysBased: !!f.daysBased,
    workingDays: f.daysBased ? f.workingDays || [] : [],
    ratePerDay: f.daysBased ? Number(f.ratePerDay) || 0 : 0,
  });

  const save = (e) => {
    e?.preventDefault?.();

    // Different validation for day-based vs standard deductions
    if (form.daysBased) {
      if (!form.name || !form.workingDays.length || form.ratePerDay === "") {
        toast.error(
          "Name, working days, and rate per day are required for day-based deductions"
        );
        return;
      }
    } else {
      if (!form.name || form.value === "") {
        toast.error("Name and value are required");
        return;
      }
    }

    if (!form.companyId) {
      toast.error("Please select a company");
      return;
    }

    const base = {
      ...normalizeForm(form),
      currency: form.currency || defaultCurrency,
      companyId: currentCompanyId,
      addInSalary: form.addInSalary,
    };
    if (!currentCompanyId) {
      toast.error("Select a company first");
      return;
    }
    if (editing) {
      updateMutation.mutate({ id: editing, data: base });
    } else {
      createMutation.mutate(base);
    }
  };

  const remove = (row) => deleteMutation.mutate(row._id);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
    refetch();
  };
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-32 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-32 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-32 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-4 w-32 rounded" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-32 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-40 rounded-full" />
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
      metaData={DeductionMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-2 items-center">
          <div className="">
            <InputField
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deductions..."
            />
          </div>
          <Tooltip
            content="Add Deduction"
            className="text-gray-700 text-xs"
            showArrow={true}
            closeDelay={100}
          >
            <IconButton color="primary" onClick={openNew}>
              <PlusIcon className="h-5 w-5 text-white" />
            </IconButton>
          </Tooltip>
        </div>
      }
    >
      <div className="">
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                  Name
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
                  <td colSpan={7} className="text-center py-4">
                    No deductions found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id || row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.daysBased ? "Day-based" : row.type}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.daysBased ? (
                        <div>
                          <div className="font-medium">
                            {formatCurrency(
                              row.ratePerDay,
                              row.currency || defaultCurrency
                            )}
                            /day
                          </div>
                          <div className="text-xs text-gray-500">
                            {row.workingDays?.length
                              ? `${row.workingDays.join(", ")}`
                              : "No days set"}
                          </div>
                        </div>
                      ) : row.type === "Fixed" ? (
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
                            className="rounded-md border cursor-pointer border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                          >
                            <PencilIcon className="h-4 w-4 text-green-400" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Delete" placement="top">
                          <button
                            onClick={() => remove(row)}
                            className="rounded-md border cursor-pointer border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                          >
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

        {showForm && (
          <Drawer
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            placement="right"
          >
            <DrawerContent>
              <DrawerHeader>
                {editing ? "Edit Deduction" : "New Deduction"}
              </DrawerHeader>
              <DrawerBody>
                <form onSubmit={save} className="space-y-4">
                  <Select
                    label="Company"
                    placeholder={
                      loadingCompanies
                        ? "Loading companies..."
                        : "Select a company"
                    }
                    selectedKeys={form.companyId ? [form.companyId] : []}
                    onSelectionChange={(keys) =>
                      setForm((f) => ({
                        ...f,
                        companyId: Array.from(keys)[0] || "",
                      }))
                    }
                    isRequired
                    isLoading={loadingCompanies}
                  >
                    {companies.map((company) => (
                      <SelectItem
                        key={company._id || company.id}
                        value={company._id || company.id}
                      >
                        {company.companyName}
                      </SelectItem>
                    ))}
                  </Select>
                  <Input
                    label="Name"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    isRequired
                  />

                  {/* Day-based deduction toggle */}
                  <Checkbox
                    isSelected={form.daysBased}
                    onValueChange={(checked) =>
                      setForm((f) => ({
                        ...f,
                        daysBased: checked,
                        // Reset fields when switching types
                        workingDays: checked ? f.workingDays : [],
                        ratePerDay: checked ? f.ratePerDay : "",
                        value: checked ? "" : f.value,
                      }))
                    }
                  >
                    Day-based Deduction
                  </Checkbox>

                  {/* Day-based fields */}
                  {form.daysBased && (
                    <>
                      <Select
                        label="Working Days"
                        placeholder="Select working days"
                        selectedKeys={form.workingDays}
                        onSelectionChange={(keys) =>
                          setForm((f) => ({
                            ...f,
                            workingDays: Array.from(keys),
                          }))
                        }
                        isRequired
                        selectionMode="multiple"
                      >
                        <SelectItem key="Monday">Monday</SelectItem>
                        <SelectItem key="Tuesday">Tuesday</SelectItem>
                        <SelectItem key="Wednesday">Wednesday</SelectItem>
                        <SelectItem key="Thursday">Thursday</SelectItem>
                        <SelectItem key="Friday">Friday</SelectItem>
                        <SelectItem key="Saturday">Saturday</SelectItem>
                        <SelectItem key="Sunday">Sunday</SelectItem>
                      </Select>
                      <Input
                        label="Rate per Day"
                        type="number"
                        value={form.ratePerDay}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, ratePerDay: e.target.value }))
                        }
                        step="0.01"
                        isRequired
                      />
                    </>
                  )}

                  {/* Standard deduction fields */}
                  {!form.daysBased && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Type"
                          selectedKeys={[form.type]}
                          onSelectionChange={(keys) =>
                            setForm((f) => ({
                              ...f,
                              type: Array.from(keys)[0],
                            }))
                          }
                        >
                          <SelectItem key="Fixed">Fixed</SelectItem>
                          <SelectItem key="Percentage">Percentage</SelectItem>
                        </Select>
                        <Input
                          label={form.type === "Fixed" ? "Amount" : "Rate (%)"}
                          type="number"
                          value={form.value}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, value: e.target.value }))
                          }
                          step="0.01"
                          isRequired
                        />
                      </div>
                    </>
                  )}
                  <Select
                    label="Currency"
                    selectedKeys={[form.currency || defaultCurrency]}
                    onSelectionChange={(keys) =>
                      setForm((f) => ({ ...f, currency: Array.from(keys)[0] }))
                    }
                  >
                    {currencyOptions.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </Select>
                  <div className="flex items-center gap-4">
                    <Checkbox
                      isSelected={form.addInSalary}
                      onValueChange={(checked) =>
                        setForm((f) => ({ ...f, addInSalary: checked }))
                      }
                    >
                      Add in Salary
                    </Checkbox>
                    <Checkbox
                      isSelected={form.active}
                      onValueChange={(checked) =>
                        setForm((f) => ({ ...f, active: checked }))
                      }
                    >
                      Active
                    </Checkbox>
                  </div>
                </form>
              </DrawerBody>
              <DrawerFooter>
                <Button
                  color="danger"
                  variant="light"
                  onPress={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  color="primary"
                  type="submit"
                  isLoading={
                    createMutation.isPending || updateMutation.isPending
                  }
                  onPress={save}
                >
                  Save
                </Button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        )}
      </div>
    </ListLayout>
  );
}
