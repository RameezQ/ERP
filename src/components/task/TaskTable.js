"use client";

import React, { useEffect, useState } from "react";
import {
  Button,
  Tooltip,
  Card,
  CardBody,
  Skeleton,
  Pagination,
  ButtonGroup,
} from "@heroui/react";
import {
  Play,
  Check,
  Eye,
  Trash2,
  Paperclip,
  ChevronDown,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import StatusBadge from "@/components/ui/Status";
import { taskStatuses, taskPriorities } from "@/utils/Enums";
import { tasksApi } from "@/lib/api/crudApi";
import TaskDetailDrawer from "@/components/task/TaskDetailDrawer";
import ConfirmModal from "../ui/ConfirmModal";
import AvatarComponent from "../ui/Avatar";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/lib/useAuth";

// Helpers
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

export default function TaskTable({
  tasks,
  setTasks,
  loading: loadingProp = false,
  onStartPause,
  onRefresh,
  refreshing,
  page = 1,
  pageSize = 10,
  total = 0,
  totalPages,
  onPageChange,
  onPageSizeChange,
  setResetDetail,
  onUpdate,
}) {
  const [openDetail, setOpenDetail] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [deleteConfirmation, setDeleteConfirmation] = useState({
    isOpen: false,
    taskId: null,
  });
  const [archiveConfirmation, setArchiveConfirmation] = useState({
    isOpen: false,
    taskId: null,
    isArchived: false,
  });
  const searchParams = useSearchParams();
  const taskId = searchParams.get("id");
  const { user } = useAuth();
  console.log(taskId, "taskId");
  // Local timers per task
  const [running, setRunning] = useState({});
  const [, setTick] = useState(0);

  useEffect(() => {
    const anyRunning = Object.values(running).some((v) => v && v.startAt);
    if (!anyRunning) return;
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (taskId) {
      const task = tasks.find((t) => t._id == taskId);
      if (task) {
        setSelected(task);
        setOpenDetail(true);
      }
    }
  }, [taskId, tasks]);

  const rows = Array.isArray(tasks) ? tasks : [];
  const resolvedPageSize = pageSize || rows.length || 10;
  const pageSizeOptions = [5, 10, 20, 50];
  if (!pageSizeOptions.includes(resolvedPageSize)) {
    pageSizeOptions.push(resolvedPageSize);
    pageSizeOptions.sort((a, b) => a - b);
  }
  const totalCount = typeof total === "number" ? total : rows.length || 0;
  const derivedTotalPages =
    typeof totalPages === "number"
      ? totalPages
      : resolvedPageSize > 0
      ? Math.ceil(totalCount / resolvedPageSize)
      : 0;
  const safePage =
    derivedTotalPages > 0 ? Math.min(Math.max(1, page), derivedTotalPages) : 1;
  const startIndex =
    totalCount === 0 ? 0 : (safePage - 1) * resolvedPageSize + 1;
  const endIndex = totalCount === 0 ? 0 : startIndex + rows.length - 1;

  const getRowId = (row, index) => row._id || row.id || `row-${index}`;

  const toggleRowExpansion = (id) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(id)) {
      newExpandedRows.delete(id);
    } else {
      newExpandedRows.add(id);
    }
    setExpandedRows(newExpandedRows);
  };

  const onSubtaskToggle = (taskId, subtaskIndex, completed) => {
    const task = tasks.find((t) => t._id === taskId);
    if (task) {
      const newSubtasks = [...task.subtasks];
      newSubtasks[subtaskIndex].completed = completed;
      onUpdate(taskId, { subtasks: newSubtasks });
    }
  };

  const toggleStartPause = (row, index) => {
    const id = getRowId(row, index);
    setRunning((prev) => {
      const cur = prev[id];
      if (cur && cur.startAt) {
        // pause
        const elapsed = Date.now() - cur.startAt;
        const next = { baseMs: cur.baseMs + elapsed, startAt: null };
        onStartPause?.(row, false, next.baseMs);
        return { ...prev, [id]: next };
      } else {
        // start
        const baseMs = cur?.baseMs ?? (row.duration || 0);
        const next = { baseMs, startAt: Date.now() };
        onStartPause?.(row, true, baseMs);
        tasksApi
          .patch(row._id, { status: "in_progress" })
          .then(() => {
            onRefresh?.();
          })
          .catch(() => {});
        return { ...prev, [id]: next };
      }
    });
  };
  const handleDeleteConfirm = async () => {
    const taskId = deleteConfirmation.taskId;
    if (!taskId) return;

    try {
      setDeletingId(taskId);
      await tasksApi.delete(taskId);
      onRefresh?.();
    } catch (e) {
      alert("Failed to delete task. Please try again.");
    } finally {
      setDeletingId(null);
      setDeleteConfirmation({ isOpen: false, taskId: null });
    }
  };

  const handleArchiveConfirm = async () => {
    const { taskId, isArchived } = archiveConfirmation;
    if (!taskId) return;

    try {
      const payload = {
        isArchived: !isArchived,
        archivedBy: user?.id || user?._id,
      };
      console.log(
        "Archiving task:",
        taskId,
        "Current isArchived:",
        isArchived,
        "Payload:",
        payload
      );

      const response = await tasksApi.patch(taskId, payload);
      console.log("Archive response:", response);

      toast.success(
        `Task ${isArchived ? "unarchived" : "archived"} successfully!`
      );
      onRefresh?.();
      setArchiveConfirmation({
        isOpen: false,
        taskId: null,
        isArchived: false,
      });
    } catch (e) {
      console.error("Archive error:", e);
      toast.error(
        `Failed to ${
          isArchived ? "unarchive" : "archive"
        } task. Please try again.`
      );
    }
  };
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, idx) => (
        <tr key={idx}>
          {Array.from({ length: 9 }).map((__, i) => (
            <td key={i} className="px-4 py-4">
              <Skeleton className="h-4 w-20 rounded" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  return (
    <>
      <Card className="w-full shadow-md border-0 rounded-xl overflow-hidden">
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 whitespace-nowrap">
                <tr className="border-b-2 border-gray-200">
                  {[
                    "Sr.",
                    "Task",
                    "Status",
                    "Assignee",
                    "Company",
                    "Assigned By",
                    "Due Date",
                    // "Files",
                    // "Subtasks",
                    "Actions",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-5 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100 cursor-pointer">
                {loadingProp ? (
                  <LoadingSkeleton />
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan="12"
                      className="px-6 py-12 text-center text-sm text-gray-500"
                    >
                      No tasks found
                    </td>
                  </tr>
                ) : (
                  rows.map((row, indexOnPage) => {
                    const index =
                      (safePage - 1) * resolvedPageSize + indexOnPage;
                    const id = getRowId(row, index);
                    const isExpanded = expandedRows.has(id);

                    const skills = Array.isArray(row.skills) ? row.skills : [];
                    const files = Array.isArray(row.attachments)
                      ? row.attachments
                      : [];

                    return (
                      <React.Fragment key={id}>
                        <tr
                          onClick={() => toggleRowExpansion(id)}
                          className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors cursor-pointer group"
                        >
                          <td className="px-5 py-4 text-sm font-semibold text-gray-500">
                            {index + 1}
                          </td>

                          <td className="px-5 py-4 max-w-[220px]">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span
                                title={row?.taskName || ""}
                                className="block truncate text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors"
                              >
                                {row.taskName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {(() => {
                                const prio = taskPriorities.find(
                                  (p) => p.value === row.priority
                                );

                                return prio ? (
                                  <span
                                    className={`
                                      inline-flex items-center rounded-full 
                                      px-2.5 py-1 
                                      text-[10px] font-semibold 
                                      ${prio.bgColor} ${prio.textColor}
                                    `}
                                  >
                                    {prio.label}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-medium bg-gray-100 text-gray-700">
                                    {row.priority || "N/A"}
                                  </span>
                                );
                              })()}
                              {row?.isRecurring && (
                                <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold bg-purple-100 text-purple-700">
                                  Recurring
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            {(() => {
                              const st = taskStatuses.find(
                                (s) => s.value === row.status
                              );
                              return st ? (
                                <StatusBadge {...st} />
                              ) : (
                                <StatusBadge
                                  label={row.status || "N/A"}
                                  bgColor="bg-gray-100"
                                  textColor="text-gray-700"
                                />
                              );
                            })()}
                          </td>
                          <td className="px-5 py-4">
                            {(() => {
                              const list = row.assignedTo ? row.assignedTo : [];

                              if (list.length === 0) {
                                return (
                                  <span className="text-gray-400 text-sm">
                                    N/A
                                  </span>
                                );
                              }

                              return (
                                <div className="flex items-center space-x-0">
                                  {list?.map((primary) => {
                                    return (
                                      <AvatarComponent
                                        data={primary}
                                        key={primary._id}
                                      />
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-700">
                            {(() => {
                              const assignees = Array.isArray(row.assignedTo)
                                ? row.assignedTo
                                : row.assignedTo
                                ? [row.assignedTo]
                                : [];
                              const companyEntries = assignees
                                .map((assignee) => {
                                  const company = assignee?.company;
                                  if (!company) return null;
                                  if (typeof company === "object") {
                                    const label =
                                      company.companyName ||
                                      company.name ||
                                      company.title ||
                                      "";
                                    const id =
                                      company._id ||
                                      company.id ||
                                      company.companyName ||
                                      label;
                                    if (!label && !id) return null;
                                    return {
                                      id: String(id || label),
                                      label: label || String(id),
                                    };
                                  }
                                  return {
                                    id: String(company),
                                    label: String(company),
                                  };
                                })
                                .filter(Boolean);

                              const unique = [];
                              const seen = new Set();
                              companyEntries.forEach((entry) => {
                                if (seen.has(entry.id)) return;
                                seen.add(entry.id);
                                unique.push(entry);
                              });

                              if (unique.length === 0) {
                                return (
                                  <span className="text-gray-400 text-sm">
                                    N/A
                                  </span>
                                );
                              }

                              return (
                                <div className="flex flex-col gap-0.5">
                                  {unique.map((company) => (
                                    <span key={company.id}>
                                      {company.label}
                                    </span>
                                  ))}
                                </div>
                              );
                            })()}
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-700">
                            {row.assignedBy?.firstName ||
                              row.assignedBy?.name ||
                              "N/A"}
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {formatDate(row.dueDate)}
                          </td>

                          {/* <td className="px-4 py-4 text-sm text-gray-700">
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="w-3.5 h-3.5 text-gray-500" />
                              {files.length}
                            </span>
                          </td> */}

                          {/* <td className="px-4 py-4 text-sm text-gray-700">
                            {row.subtasks && row.subtasks.length > 0 ? (
                              <span>
                                {
                                  row.subtasks.filter((st) => st.completed)
                                    .length
                                }{" "}
                                / {row.subtasks.length}
                              </span>
                            ) : (
                              <span className="text-gray-400">N/A</span>
                            )}
                          </td> */}

                          <td className="px-4 py-4">
                            <div className="flex items-center justify-center">
                              <ButtonGroup className="gap-0" radius="full">
                                {/* Start / Complete */}
                                {/* {row.status === "not_started" ? (
                                  <Tooltip content="Start">
                                    <Button
                                      size="sm"
                                      variant="flat"
                                      isIconOnly
                                      radius="full"
                                      className="bg-yellow-100 text-yellow-600 hover:bg-yellow-200 transition"
                                      onPress={() =>
                                        toggleStartPause(row, index)
                                      }
                                      isDisabled={!!refreshing}
                                    >
                                      <Play className="w-4 h-4" />
                                    </Button>
                                  </Tooltip>
                                ) : row.status !== "completed" ? (
                                  <Tooltip content="Mark as Completed">
                                    <Button
                                      size="sm"
                                      variant="flat"
                                      isIconOnly
                                      radius="full"
                                      className="bg-green-100 text-green-600 hover:bg-green-200 transition"
                                      isDisabled={!!refreshing}
                                      onPress={() => {
                                        const state = running[id];
                                        let finalMs = row.duration || 0;
                                        if (state?.startAt) {
                                          finalMs =
                                            (state.baseMs || 0) +
                                            (Date.now() - state.startAt);
                                        }
                                        setRunning((prev) => ({
                                          ...prev,
                                          [id]: {
                                            baseMs: finalMs,
                                            startAt: null,
                                          },
                                        }));
                                        onStartPause?.(row, false, finalMs);
                                        tasksApi
                                          .patch(row._id, {
                                            status: "completed",
                                            duration: finalMs,
                                          })
                                          .then(() => onRefresh?.())
                                          .catch(() => {});
                                      }}
                                    >
                                      <Check className="w-4 h-4" />
                                    </Button>
                                  </Tooltip>
                                ) : null} */}

                                {/* View */}
                                <Tooltip content="View">
                                  <Button
                                    size="sm"
                                    isIconOnly
                                    variant="flat"
                                    radius="full"
                                    className="bg-blue-100 text-blue-600 hover:bg-blue-200 transition"
                                    onPress={() => {
                                      setSelected(row);
                                      setOpenDetail(true);
                                    }}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                </Tooltip>

                                {/* Archive/Unarchive */}
                                <Tooltip
                                  content={
                                    row.isArchived ? "Unarchive" : "Archive"
                                  }
                                >
                                  <Button
                                    size="sm"
                                    isIconOnly
                                    variant="flat"
                                    radius="full"
                                    className="bg-amber-100 text-amber-600 hover:bg-amber-200 transition"
                                    isDisabled={!!refreshing}
                                    onPress={() => {
                                      setArchiveConfirmation({
                                        isOpen: true,
                                        taskId: row._id,
                                        isArchived: row.isArchived || false,
                                      });
                                    }}
                                  >
                                    {row.isArchived ? (
                                      <ArchiveRestore className="w-4 h-4" />
                                    ) : (
                                      <Archive className="w-4 h-4" />
                                    )}
                                  </Button>
                                </Tooltip>

                                {/* Delete */}
                                {/* <Tooltip content="Delete">
                                  <Button
                                    size="sm"
                                    isIconOnly
                                    variant="flat"
                                    radius="full"
                                    className="bg-red-100 text-red-600 hover:bg-red-200 transition"
                                    isDisabled={
                                      !!refreshing || deletingId === row._id
                                    }
                                    onPress={() => {
                                      setDeleteConfirmation({
                                        isOpen: true,
                                        taskId: row._id,
                                      });
                                    }}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </Tooltip> */}
                              </ButtonGroup>
                            </div>
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
      <ConfirmModal
        isOpen={deleteConfirmation.isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteConfirmation({ isOpen: false, taskId: null });
          }
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        message="Are you sure you want to delete this task? This action cannot be undone."
        confirmText="Delete"
        confirmColor="danger"
        cancelText="Cancel"
      />
      <ConfirmModal
        isOpen={archiveConfirmation.isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setArchiveConfirmation({
              isOpen: false,
              taskId: null,
              isArchived: false,
            });
          }
        }}
        onConfirm={handleArchiveConfirm}
        title={
          archiveConfirmation.isArchived ? "Unarchive Task" : "Archive Task"
        }
        message={
          archiveConfirmation.isArchived
            ? "Are you sure you want to unarchive this task? It will be visible in regular task views."
            : "Are you sure you want to archive this task? It will be hidden from regular views."
        }
        confirmText={archiveConfirmation.isArchived ? "Unarchive" : "Archive"}
        confirmColor="warning"
        cancelText="Cancel"
      />
      <TaskDetailDrawer
        isOpen={openDetail}
        onOpenChange={setOpenDetail}
        task={selected}
        setSelected={setSelected}
        setTasks={setTasks}
      />
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-4">
        <div className="text-sm text-gray-600">
          {totalCount === 0
            ? "No tasks to display"
            : `Showing ${startIndex}-${endIndex} of ${totalCount} tasks`}
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Rows
            <select
              className="border rounded-md px-2 py-1 text-sm text-gray-700"
              value={resolvedPageSize}
              onChange={(e) => onPageSizeChange?.(Number(e.target.value) || 10)}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <Pagination
            showControls
            isCompact
            isDisabled={derivedTotalPages === 0}
            page={safePage}
            total={Math.max(1, derivedTotalPages || 1)}
            onChange={(value) => onPageChange?.(value)}
          />
        </div>
      </div>
    </>
  );
}
