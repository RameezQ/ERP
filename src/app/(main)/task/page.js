"use client";
import { ListLayout } from "@/components/layouts";
import TaskTable from "@/components/task/TaskTable";
import { taskMetadata } from "@/utils/metaData";
import {
  Archive,
  CheckCircle2,
  Filter,
  ListChecks,
  PlusIcon,
  Search,
  User2,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import { companiesApi, tasksApi, usersApi } from "@/lib/api/crudApi";
import { useRouter, useSearchParams } from "next/navigation";
import { taskPriorities, taskStatuses } from "@/utils/Enums";
import { Button, Select, SelectItem, Tooltip } from "@heroui/react";
import IconButton from "@/components/ui/IconButton";
import InputField from "@/components/reports/InputFiled";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import { AnimatePresence, motion } from "framer-motion";

const defaultFilters = {
  search: "",
  view: "ALL",
  priority: "ALL",
  status: "ALL",
  company: "",
  assignee: "ALL",
  dueDate: "",
  page: 1,
  pageSize: 10,
};

const TaskPage = () => {
  const router = useRouter();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);
  const [searchInput, setSearchInput] = useState(defaultFilters.search);
  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [assignees, setAssignees] = useState([]);
  const [assigneesLoading, setAssigneesLoading] = useState(false);
  const [resetDetail, setResetDetail] = useState(false);
  const [pageMeta, setPageMeta] = useState({
    total: 0,
    totalPages: 0,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // const [filters, setFilters] = useState({
  //   status: "",
  //   companyId: "",
  //   templateId: "",
  //   startDate: "",
  //   endDate: "",
  //   dayOfWeek: "",
  // });
  // Check if any filter is active
  const hasActiveFilters = Object.values(filters).some((value) => value !== "");
  const activeFilterCount = Object.values(filters).filter((v) => v).length;
  const updateFilters = useCallback((patch, options = {}) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (options.resetPage) next.page = 1;
      const changed = Object.keys(next).some((key) => next[key] !== prev[key]);
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      updateFilters({ search: searchInput }, { resetPage: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, updateFilters]);

  useEffect(() => {
    let isMounted = true;
    const fetchCompanies = async () => {
      setCompaniesLoading(true);
      try {
        const data = await companiesApi.getAll({ limit: 200 });
        if (!isMounted) return;
        const list = Array.isArray(data?.companies)
          ? data.companies
          : Array.isArray(data?.data)
          ? data.data
          : [];
        setCompanies(list);
      } catch (error) {
        if (isMounted) setCompanies([]);
      } finally {
        if (isMounted) setCompaniesLoading(false);
      }
    };
    fetchCompanies();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchAssignees = async () => {
      setAssigneesLoading(true);
      try {
        const data = await usersApi.getAll({ limit: 200 });
        if (!isMounted) return;
        const list = Array.isArray(data?.users)
          ? data.users
          : Array.isArray(data?.data)
          ? data.data
          : [];
        setAssignees(list);
      } catch (error) {
        if (isMounted) setAssignees([]);
      } finally {
        if (isMounted) setAssigneesLoading(false);
      }
    };
    fetchAssignees();
    return () => {
      isMounted = false;
    };
  }, []);
  const searchParams = useSearchParams();
  const taskid = searchParams.get("id");
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    let nextPageOverride = null;
    try {
      const params = {
        status: filters.status,
        priority: filters.priority,
        view: filters.view,
        search: filters.search,
        page: filters.page,
        limit: filters.pageSize,
        assignee: filters.assignee,
        dueDate: filters.dueDate,
      };
      if (filters.company) {
        params.company = filters.company;
      }
      if (taskid) {
        params._id = taskid;
      }
      const data = await tasksApi.getAll(params);
      const list = Array.isArray(data?.tasks) ? data.tasks : [];
      const total =
        typeof data?.total === "number" ? data.total : list.length || 0;
      const limit =
        typeof data?.pageSize === "number" ? data.pageSize : filters.pageSize;
      const totalPages =
        typeof data?.totalPages === "number"
          ? data.totalPages
          : limit > 0
          ? Math.ceil(total / limit)
          : 0;

      if (
        (totalPages > 0 && filters.page > totalPages) ||
        (totalPages === 0 && filters.page !== 1)
      ) {
        nextPageOverride = totalPages === 0 ? 1 : totalPages;
      } else {
        setTasks(list);
        setPageMeta({
          total,
          totalPages,
        });
      }
    } catch (e) {
      setTasks([]);
      setPageMeta({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
      if (nextPageOverride !== null) {
        setFilters((prev) => ({
          ...prev,
          page: nextPageOverride,
        }));
      }
    }
  }, [filters]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks, taskid]);

  const handleClick = () => {
    router.push("task/addTask");
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchTasks();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
  };

  const handleViewChange = (value) => {
    updateFilters({ view: value }, { resetPage: true });
  };

  const handleStatusChange = (value) => {
    updateFilters(
      { status: filters.status === value ? "ALL" : value },
      { resetPage: true }
    );
  };

  const handlePriorityChange = (value) => {
    updateFilters(
      { priority: filters.priority === value ? "ALL" : value },
      { resetPage: true }
    );
  };

  const handlePageChange = (page) => {
    updateFilters({ page });
  };

  const handlePageSizeChange = (size) => {
    updateFilters({ pageSize: size }, { resetPage: true });
  };

  const handleCompanyChange = (value) => {
    updateFilters({ company: value }, { resetPage: true });
  };

  const handleAssigneeChange = (value) => {
    updateFilters({ assignee: value }, { resetPage: true });
  };

  const handleDueDateChange = (e) => {
    updateFilters({ dueDate: e.target.value }, { resetPage: true });
  };
  const handleClearFilters = () => {
    setFilters(defaultFilters);
    setSearchInput("");
  };
  const handlecloseDetails = () => {
    router.push("task");
  };

  const handleTaskUpdate = async (taskId, updateData) => {
    try {
      await tasksApi.patch(taskId, updateData);
      fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  return (
    <ListLayout
      metaData={taskMetadata}
      showBack={true}
      showHome={true}
      value={searchInput}
      onChange={handleSearchChange}
      handleRefresh={handleRefresh}
      startContent={<Search size={18} className="text-gray-400" />}
      inputClass="h-[32px]"
      className="h-[32px]"
      actions={
        <>
          <div className="flex items-center gap-2">
            <InputField
              placeholder="Search by Task and Assignee"
              value={searchInput}
              onChange={handleSearchChange}
              startContent={<Search size={18} className={`text-gray-400 `} />}
              inputClass="h-[32px]"
              className="h-[32px]"
            />
            <Button
              size="sm"
              variant={showFilters ? "solid" : "bordered"}
              color={hasActiveFilters ? "primary" : "default"}
              onPress={() => setShowFilters(!showFilters)}
              startContent={<Filter className="w-4 h-4" />}
            >
              Filters
            </Button>
            <Button
              size="sm"
              variant="flat"
              color="danger"
              onPress={handlecloseDetails}
              startContent={<X className="w-4 h-4" />}
            >
              Reset
            </Button>
          </div>
          <Tooltip
            content="Add Task"
            className="text-gray-700 text-xs"
            showArrow={true}
            closeDelay={100}
          >
            <IconButton onPress={handleClick} color="primary">
              <PlusIcon size={18} />
            </IconButton>
          </Tooltip>
        </>
      }
    >
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mb-6 bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-200 rounded-xl p-5 shadow-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Due Date */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Due Date
                </h3>
                <InputField
                  type="date"
                  value={filters.dueDate}
                  onChange={handleDueDateChange}
                  inputClass="h-[36px]"
                  className="w-full h-[36px]"
                />
              </div>

              {/* Assignee */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Assignee
                </h3>
                <SearchableEmployeeSelect
                  placeholder="Search assignee..."
                  value={filters.assignee === "ALL" ? "" : filters.assignee}
                  onSelectionChange={(selectedValue) => {
                    const newValue = selectedValue || "ALL";
                    handleAssigneeChange(newValue);
                  }}
                  className="w-full"
                />
              </div>

              {/* Active Filters Summary (optional, or leave blank) */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Active Filters
                </h3>
                <div className="space-y-1">
                  {hasActiveFilters ? (
                    <>
                      {filters.company && (
                        <div className="text-sm text-gray-600">
                          Company:{" "}
                          {companies.find((c) => c._id === filters.company)
                            ?.companyName || "Selected"}
                        </div>
                      )}
                      {filters.dueDate && (
                        <div className="text-sm text-gray-600">
                          Due Date: {filters.dueDate}
                        </div>
                      )}
                      {filters.assignee !== "ALL" && (
                        <div className="text-sm text-gray-600">
                          Assignee: {filters.assignee}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">No filters applied</p>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div>
                <h3 className="text-sm font-medium text-gray-700 mt-2">
                  Company
                </h3>
                {companiesLoading ? (
                  <div className="px-3 py-2 text-sm text-gray-500">
                    Loading...
                  </div>
                ) : (
                  <div className=" overflow-y-auto  grid grid-cols-4 gap-4">
                    {companies.map((company) => {
                      const id = String(company?._id || company?.id || "");
                      const label =
                        company?.companyName ||
                        company?.name ||
                        company?.title ||
                        "Unnamed Company";
                      return (
                        <button
                          key={id}
                          className={`w-full text-left px-3 py-2 rounded text-sm transition border border-gray-200 cursor-pointer  ${
                            filters.company === id
                              ? "bg-blue-100 text-blue-800 font-medium"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                          onClick={() =>
                            handleCompanyChange(
                              filters.company === id ? "" : id
                            )
                          }
                        >
                          {label}
                          {filters.company === id && (
                            <span className="ml-2 text-blue-500">✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="flat"
                  color="danger"
                  onPress={handleClearFilters}
                  startContent={<X className="w-4 h-4" />}
                >
                  Clear All
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-12 gap-4">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-4 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                Quick Filters
              </h3>
              <div className="flex flex-col gap-1">
                <button
                  className={`flex items-center cursor-pointer gap-2 px-3 py-2 rounded hover:bg-gray-100 text-sm transition ${
                    filters.view === "ALL"
                      ? "bg-gray-100 font-semibold text-gray-900"
                      : "text-gray-700"
                  }`}
                  onClick={() => handleViewChange("ALL")}
                >
                  <ListChecks className="w-4 h-4" /> All
                </button>
                <button
                  className={`flex items-center cursor-pointer gap-2 px-3 py-2 rounded hover:bg-gray-100 text-sm transition ${
                    filters.view === "MY_CREATED"
                      ? "bg-gray-100 font-semibold text-gray-900"
                      : "text-gray-700"
                  }`}
                  onClick={() => handleViewChange("MY_CREATED")}
                >
                  <User2 className="w-4 h-4" />
                  Created
                </button>
                <button
                  className={`flex items-center cursor-pointer gap-2 px-3 py-2 rounded hover:bg-gray-100 text-sm transition ${
                    filters.view === "ASSIGNED_TO_ME"
                      ? "bg-gray-100 font-semibold text-gray-900"
                      : "text-gray-700"
                  }`}
                  onClick={() => handleViewChange("ASSIGNED_TO_ME")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Assigned
                </button>
                <button
                  className={`flex items-center cursor-pointer gap-2 px-3 py-2 rounded hover:bg-gray-100 text-sm transition ${
                    filters.view === "ARCHIVED"
                      ? "bg-gray-100 font-semibold text-gray-900"
                      : "text-gray-700"
                  }`}
                  onClick={() => handleViewChange("ARCHIVED")}
                >
                  <Archive className="w-4 h-4" />
                  Archived
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                Status
              </h3>
              <div className="flex flex-col gap-1">
                {taskStatuses.map((s) => (
                  <label
                    key={s.value}
                    className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer text-sm transition ${
                      filters.status === s.value
                        ? "bg-gray-100 font-semibold text-gray-900"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={filters.status === s.value}
                      onChange={() => handleStatusChange(s.value)}
                      className="w-3 h-3 !accent-blue-500 !rounded-full border-gray-300 cursor-pointer"
                    />
                    {s.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                Priority
              </h3>
              <div className="flex flex-col gap-1">
                {taskPriorities.map((p) => (
                  <button
                    key={p.value}
                    value={p.value}
                    className={`flex items-center cursor-pointer gap-2 px-3 py-2 rounded hover:bg-gray-100 text-sm transition ${
                      filters.priority === p.value
                        ? "bg-gray-100 font-semibold text-gray-900"
                        : "text-gray-700"
                    }`}
                    onClick={() => handlePriorityChange(p.value)}
                  >
                    <input
                      type="checkbox"
                      checked={filters.priority === p.value}
                      onChange={() => handlePriorityChange(p.value)}
                      className="w-3 h-3 !accent-blue-500 !rounded-full border-gray-300 cursor-pointer"
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Table */}
        <section className="col-span-12 md:col-span-9 lg:col-span-10 space-y-4">
          <TaskTable
            tasks={tasks}
            setTasks={setTasks}
            loading={loading}
            onRefresh={fetchTasks}
            refreshing={isRefreshing}
            page={filters.page}
            pageSize={filters.pageSize}
            total={pageMeta.total}
            totalPages={pageMeta.totalPages}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            setResetDetail={setResetDetail}
            onUpdate={handleTaskUpdate}
            onStartPause={(row, isRunning, newMs) => {
              // Persist duration when paused
              if (!isRunning && typeof newMs === "number") {
                setTasks((prev) =>
                  prev.map((t) =>
                    t._id === row._id || t.id === row.id
                      ? { ...t, duration: newMs }
                      : t
                  )
                );
              }
            }}
          />
        </section>
      </div>
    </ListLayout>
  );
};

export default TaskPage;
