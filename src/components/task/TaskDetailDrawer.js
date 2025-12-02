"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Button,
  Chip,
  Avatar,
  Input,
  Select,
  SelectItem,
  Textarea,
  DatePicker,
} from "@heroui/react";
import {
  CalendarDays,
  ClipboardList,
  Paperclip,
  Clock3,
  Send,
  Pencil,
  X as IconX,
} from "lucide-react";
import { parseDate } from "@internationalized/date";
import { toast } from "sonner";
import StatusBadge from "@/components/ui/Status";
import { taskPriorities, taskStatuses, notificationTypes } from "@/utils/Enums";
import { tasksApi } from "@/lib/api/crudApi";
import { useAuth } from "@/lib/useAuth";
import { PrimaryButton, SecButton, FileUpload } from "../ui";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import Tag from "@/components/ui/Tag";
import { useSkills } from "@/hooks/useCrud";
import AvatarComponent from "../ui/Avatar";
import SearchableEmployeeMultiSelect from "@/components/ui/SearchableEmployeeMultiSelect";
import TextEditor from "../ui/TextEditor";

function formatDate(value) {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

// Convert backend date (ISO or Date) to DateValue acceptable by DatePicker
function toDateValue(val) {
  if (!val) return null;
  try {
    if (typeof val === "string") {
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return parseDate(val);
      const d = new Date(val);
      if (!Number.isNaN(d.getTime())) {
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
        const dd = String(d.getUTCDate()).padStart(2, "0");
        return parseDate(`${yyyy}-${mm}-${dd}`);
      }
    }
    if (val && typeof val === "object") {
      const { year, month, day } = val;
      if (
        typeof year === "number" &&
        typeof month === "number" &&
        typeof day === "number"
      )
        return val; // already a DateValue (CalendarDate)
    }
  } catch (_) {}
  return null;
}

function getInitials(firstName = "", lastName = "") {
  const f = String(firstName || "").trim()[0] || "";
  const l = String(lastName || "").trim()[0] || "";
  return (f + l || f || "?").toUpperCase();
}

// Check if a recurring task is locked (cannot be edited)
function isTaskLocked(task) {
  if (!task?.isRecurring) return false;

  // If task is completed, it's not locked
  if (task?.status === "completed") return false;

  // Check if due date is in the past
  if (task?.dueDate) {
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDate.setHours(0, 0, 0, 0);

    if (dueDate < today) return true;
  }

  return false;
}

export default function TaskDetailDrawer({
  isOpen,
  onOpenChange,
  task,
  setTasks,
}) {
  const { user, permissions } = useAuth();
  const [selectedTask, setselectedTask] = useState(task);
  const [posting, setPosting] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentFiles, setCommentFiles] = useState([]);
  const [fileResetToken, setFileResetToken] = useState(0);
  const [comments, setComments] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);

  // Edit mode state
  const [editMode, setEditMode] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [edit, setEdit] = useState(null);
  // All edit fields live inside `edit`; assignees managed as edit.assignedTo

  // Load available skills for selection
  const { useGetAll: useGetSkills } = useSkills();
  const { data: allSkillsData } = useGetSkills();
  const availableSkills = (allSkillsData?.skills || [])
    .map((s) => s?.title)
    .filter(Boolean);

  // Timer state
  const [running, setRunning] = useState({ baseMs: 0, startAt: null });
  const [tick, setTick] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    setselectedTask(task);
    setComments(Array.isArray(task?.comments) ? task.comments : []);
    const baseMs = task?.duration || 0;
    setRunning({ baseMs, startAt: null });
    setCommentText("");
    setCommentFiles([]);
    setEditMode(false);
    setEdit(null);
  }, [task]);

  useEffect(() => {
    if (!running.startAt) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    intervalRef.current = setInterval(() => setTick((t) => t + 1), 500);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running.startAt]);

  const skills = Array.isArray(selectedTask?.skills)
    ? selectedTask?.skills
    : [];
  const attachments = Array.isArray(selectedTask?.attachments)
    ? selectedTask?.attachments
    : [];
  const thread = comments;

  // Check if task is locked
  const taskLocked = isTaskLocked(selectedTask);

  const enterEdit = useCallback(() => {
    const assignees = Array.isArray(selectedTask?.assignedTo)
      ? selectedTask?.assignedTo
      : selectedTask?.assignedTo
      ? [selectedTask?.assignedTo]
      : [];
    const notifMap = {};
    const existing = Array.isArray(selectedTask?.notifications)
      ? selectedTask.notifications
      : [];
    existing.forEach((n) => {
      const uid = String(
        (n?.user && (n.user._id || n.user.id || n.user)) || n?.userId || ""
      );
      if (!uid) return;
      const methods = Array.isArray(n?.methods)
        ? n.methods.filter(Boolean)
        : typeof n?.method === "string" && n.method
        ? [n.method]
        : [];
      notifMap[uid] = methods;
    });
    // Ensure an entry exists for each assignee
    assignees.forEach((p) => {
      const uid = String(p?._id || p?.id || p?.employeeId || p?.empNo || "");
      if (!uid) return;
      if (!Array.isArray(notifMap[uid])) notifMap[uid] = [];
    });
    setEdit({
      taskName: selectedTask?.taskName || "",
      dueDate: toDateValue(selectedTask?.dueDate) || null,
      priority: selectedTask?.priority || "medium",
      status: selectedTask?.status || "not_started",
      description: selectedTask?.description || "",
      skills: Array.isArray(selectedTask?.skills)
        ? [...selectedTask?.skills]
        : [],
      assignedTo: assignees,
      assignedBy: selectedTask?.assignedBy || null,
      notifications: notifMap,
    });
    setEditMode(true);
  }, [selectedTask]);

  const cancelEdit = useCallback(() => {
    setEditMode(false);
    setEdit(null);
  }, []);

  const handleEdit = useCallback((field, valueOrEvent) => {
    const value = valueOrEvent?.target
      ? valueOrEvent.target.value
      : valueOrEvent;
    setEdit((prev) => {
      const next = { ...(prev || {}), [field]: value };
      // Keep notifications map in sync with assignees
      if (field === "assignedTo") {
        const ids = (value || [])
          .map((e) => e._id || e.id || e.empNo || e.employeeId)
          .filter(Boolean)
          .map((v) => String(v));
        const current = { ...(prev?.notifications || {}) };
        const updated = {};
        ids.forEach((id) => {
          const arr = current[id];
          updated[id] = Array.isArray(arr)
            ? arr
            : typeof arr === "string" && arr
            ? [arr]
            : [];
        });
        next.notifications = updated;
      }
      return next;
    });
  }, []);

  // Prefill one skill from selected assignee if empty
  useEffect(() => {
    if (!editMode) return;
    const list = Array.isArray(edit?.assignedTo) ? edit.assignedTo : [];
    if (list.length === 0) return;
    const currentSkills = Array.isArray(edit?.skills) ? edit.skills : [];
    if (currentSkills.length > 0) return;
    const emp = list[0];
    const empSkills = Array.isArray(emp?.skills) ? emp.skills : [];
    const first = String(empSkills[0] || "").trim();
    if (first) setEdit((prev) => ({ ...(prev || {}), skills: [first] }));
  }, [editMode, edit?.assignedTo]);

  const handleStatusChange = useCallback(
    async (nextStatus) => {
      if (!selectedTask?._id) return;

      // Prevent status change if task is locked
      if (isTaskLocked(selectedTask)) {
        toast.error(
          "Cannot update recurring task that is overdue or incomplete."
        );
        return;
      }

      // Validate subtasks before marking as complete
      if (nextStatus === "completed") {
        const subtasks = selectedTask?.subtasks || [];
        const hasSubtasks = subtasks.length > 0;
        const allSubtasksCompleted = subtasks.every((st) => st.completed);

        if (hasSubtasks && !allSubtasksCompleted) {
          toast.error(
            "Please complete all subtasks before marking this task as complete."
          );
          return;
        }
      }

      const prevStatus = selectedTask?.status;

      try {
        setselectedTask((p) => ({ ...p, status: nextStatus }));

        const liveMs =
          (running?.baseMs || 0) +
          (running?.startAt ? Date.now() - running.startAt : 0);

        const patchBody =
          nextStatus === "completed"
            ? { status: nextStatus, duration: liveMs }
            : { status: nextStatus };

        const res = await tasksApi.patch(selectedTask?._id, patchBody);
        const updated = res?.task || null;
        if (updated) {
          setselectedTask(updated);
          toast.success(
            `Task status updated to ${nextStatus.replace("_", " ")}`
          );
          setTasks?.((pre = []) =>
            pre.map((item) => (item._id === updated._id ? updated : item))
          );
        }
      } catch (e) {
        setselectedTask((p) => ({ ...p, status: prevStatus }));
        toast.error("Failed to update task status. Please try again.");
      }
    },
    [selectedTask?._id, selectedTask?.subtasks, running, setTasks]
  );

  const saveEdit = useCallback(async () => {
    if (!edit || !selectedTask?._id) return;
    setSavingEdit(true);
    try {
      const firstAssignee = Array.isArray(edit?.assignedTo)
        ? edit.assignedTo[0]
        : null;
      const assigneeId = firstAssignee
        ? firstAssignee._id ||
          firstAssignee.id ||
          firstAssignee.empNo ||
          firstAssignee.employeeId
        : null;
      const payload = {
        taskName: edit.taskName,
        dueDate: edit.dueDate,
        priority: edit.priority,
        assignedBy: edit?.assignedBy?._id || edit?.assignedBy?.id,
        status: edit.status,
        description: (edit.description || "").trim(),
        assignedTo: assigneeId ? String(assigneeId) : undefined,
        skill:
          Array.isArray(edit.skills) && edit.skills.length
            ? edit.skills[0]
            : Array.isArray(edit.skill)
            ? edit.skill[0]
            : edit.skill || "",
        notifications: assigneeId
          ? [
              {
                user: String(assigneeId),
                methods: Array.isArray(
                  edit?.notifications?.[String(assigneeId)]
                )
                  ? edit.notifications[String(assigneeId)]
                  : [],
              },
            ]
          : [],
      };
      const res = await tasksApi.patch(selectedTask?._id, payload);
      const updated = res?.task || null;
      if (updated) {
        setselectedTask(updated);
        setTasks?.((prev = []) =>
          prev.map((t) => (t?._id === updated?._id ? updated : t))
        );
        toast.success("Task updated successfully!");
      }
      setEditMode(false);
      setEdit(null);
    } catch (e) {
      console.log(e);
      toast.error("Failed to update task. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  }, [edit, selectedTask?._id]);

  const handleSubtaskToggle = useCallback(
    async (subtaskIndex) => {
      if (!selectedTask?._id) return;

      // Prevent subtask toggle if task is locked
      if (isTaskLocked(selectedTask)) {
        toast.error(
          "Cannot update recurring task that is overdue or incomplete."
        );
        return;
      }

      const updatedSubtasks = [...(selectedTask?.subtasks || [])];
      updatedSubtasks[subtaskIndex] = {
        ...updatedSubtasks[subtaskIndex],
        completed: !updatedSubtasks[subtaskIndex].completed,
      };

      // Optimistically update UI
      setselectedTask((prev) => ({
        ...prev,
        subtasks: updatedSubtasks,
      }));

      try {
        const res = await tasksApi.patch(selectedTask._id, {
          subtasks: updatedSubtasks,
        });
        const updated = res?.task || null;
        if (updated) {
          setselectedTask(updated);
          setTasks?.((prev = []) =>
            prev.map((item) => (item._id === updated._id ? updated : item))
          );
          toast.success("Subtask updated successfully!");
        }
      } catch (e) {
        // Revert on error
        setselectedTask((prev) => ({
          ...prev,
          subtasks: selectedTask?.subtasks,
        }));
        toast.error("Failed to update subtask. Please try again.");
      }
    },
    [selectedTask?._id, selectedTask?.subtasks, setTasks]
  );

  const handleAddComment = async () => {
    const text = (commentText || "").trim();
    if (!text && commentFiles.length === 0) return;

    setPosting(true);
    try {
      const commentData = {
        text,
        user: user?.id || user?._id,
        attachments: (commentFiles || []).map((f) => ({
          name: f.name,
          url: f.url,
        })),
      };

      // Optimistically add comment to UI
      const tempComment = {
        ...commentData,
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => [...prev, tempComment]);

      // Use the new dedicated comment route for notifications
      const res = await fetch(`/api/tasks/${selectedTask?._id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(commentData),
      });

      if (!res.ok) {
        throw new Error("Failed to add comment");
      }

      const data = await res.json();
      const updated = data?.task;

      if (updated) {
        setselectedTask(updated);
        setComments(Array.isArray(updated.comments) ? updated.comments : []);
        toast.success("Comment added and notifications sent!");
      }
    } catch (e) {
      // Revert optimistic update on error
      setComments((prev) => prev.slice(0, -1));
      toast.error("Failed to add comment. Please try again.");
    } finally {
      setCommentText("");
      setCommentFiles([]);
      setFileResetToken((x) => x + 1);
      setPosting(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="right"
      size="4xl"
    >
      <DrawerContent>
        {(onClose) => (
          <div className="flex flex-col h-full ">
            {/* Static Header */}
            <DrawerHeader className="flex items-center justify-between gap-3 p-6 border-b bg-gray-50 flex-shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-gray-900">
                  Task Details
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {!editMode ? (
                  permissions.hasPermission("task.edit") && (
                    <PrimaryButton
                      size="sm"
                      onPress={enterEdit}
                      isDisabled={taskLocked}
                      startContent={<Pencil className="w-4 h-4" />}
                    >
                      Edit
                    </PrimaryButton>
                  )
                ) : (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="flat" onPress={cancelEdit}>
                      Cancel
                    </Button>
                    <PrimaryButton
                      size="sm"
                      isDisabled={savingEdit}
                      onPress={saveEdit}
                    >
                      Save
                    </PrimaryButton>
                  </div>
                )}
              </div>
            </DrawerHeader>

            <DrawerBody className="flex-1 p-6 space-y-5 bg-gray-50">
              {/* Locked Task Warning */}
              {taskLocked && (
                <div className="rounded-xl bg-amber-50 border-2 border-amber-300 p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <svg
                        className="w-5 h-5 text-amber-700"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-amber-900 mb-1">
                        Task Locked
                      </h4>
                      <p className="text-sm text-amber-800">
                        This recurring task cannot be edited because it is
                        overdue and not completed. Please complete this task
                        instance or wait for the next recurrence.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Top summary */}
              <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                {/* Task name */}
                <div className="mb-6">
                  {editMode ? (
                    <Input
                      size="lg"
                      value={edit?.taskName || ""}
                      onChange={(e) => handleEdit("taskName", e)}
                      placeholder="Enter task name..."
                      classNames={{
                        input: "text-2xl font-bold",
                        inputWrapper:
                          "border-2 border-gray-200 hover:border-primary-400 focus-within:border-primary-500",
                      }}
                    />
                  ) : (
                    <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                      {selectedTask?.taskName || "Untitled Task"}
                    </h2>
                  )}
                </div>

                {/* Compact Info Row - Due Date, Status, Priority, Recurring */}
                <div className="flex items-center justify-between gap-4 pb-6 border-b border-gray-100">
                  {/* Left side - Due Date */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                      <CalendarDays className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
                        Due Date
                      </p>
                      {editMode ? (
                        <DatePicker
                          size="sm"
                          showMonthAndYearPickers
                          value={toDateValue(edit?.dueDate) || null}
                          onChange={(val) => handleEdit("dueDate", val)}
                        />
                      ) : (
                        <p className="text-sm font-semibold text-gray-900">
                          {formatDate(selectedTask?.dueDate)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right side - Status, Priority & Tags */}
                  <div className="flex items-center gap-2">
                    {editMode ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-600">
                            Status:
                          </span>
                          <Select
                            size="sm"
                            selectedKeys={[edit?.status || "not_started"]}
                            onSelectionChange={(keys) =>
                              handleEdit("status", Array.from(keys)[0])
                            }
                            className="min-w-[140px]"
                          >
                            {taskStatuses.map((s) => (
                              <SelectItem key={s.value} value={s.value}>
                                {s.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-600">
                            Priority:
                          </span>
                          <Select
                            size="sm"
                            selectedKeys={[edit?.priority || "medium"]}
                            onSelectionChange={(keys) =>
                              handleEdit("priority", Array.from(keys)[0])
                            }
                            className="min-w-[120px]"
                          >
                            {taskPriorities.map((p) => (
                              <SelectItem key={p.value} value={p.value}>
                                {p.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </div>
                      </>
                    ) : (
                      <>
                        {(() => {
                          const st = taskStatuses.find(
                            (s) => s.value === selectedTask?.status
                          );
                          return st ? (
                            <StatusBadge {...st} />
                          ) : (
                            <StatusBadge
                              label={selectedTask?.status || "N/A"}
                              bgColor="bg-gray-100"
                              textColor="text-gray-700"
                            />
                          );
                        })()}
                        {(() => {
                          const pr = taskPriorities.find(
                            (p) => p.value === selectedTask?.priority
                          );
                          return pr ? (
                            <StatusBadge {...pr} />
                          ) : (
                            <StatusBadge
                              label={selectedTask?.priority || "N/A"}
                              bgColor="bg-gray-100"
                              textColor="text-gray-700"
                            />
                          );
                        })()}
                        {selectedTask?.isRecurring && (
                          <Chip
                            size="sm"
                            color="secondary"
                            variant="flat"
                            startContent={
                              <svg
                                className="w-3 h-3"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                />
                              </svg>
                            }
                          >
                            Recurring
                          </Chip>
                        )}
                        {selectedTask?.isArchived && (
                          <Chip
                            size="sm"
                            color="warning"
                            variant="flat"
                            startContent={
                              <svg
                                className="w-3 h-3"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                                />
                              </svg>
                            }
                          >
                            Archived
                          </Chip>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Archive Information */}
                {selectedTask?.isArchived && (
                  <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-4 h-4 text-amber-700"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                          />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-semibold text-amber-900 mb-2">
                          Archive Information
                        </h4>
                        <div className="space-y-1 text-sm text-amber-800">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Archived on:</span>
                            <span>{formatDate(selectedTask?.archivedAt)}</span>
                          </div>
                          {selectedTask?.archivedBy && (
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Archived by:</span>
                              <span>
                                {selectedTask.archivedBy.firstName ||
                                  selectedTask.archivedBy.name ||
                                  "Unknown"}
                                {selectedTask.archivedBy.employeeId &&
                                  ` (#${selectedTask.archivedBy.employeeId})`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                    <svg
                      className="w-4 h-4 text-gray-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h7"
                      />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    Description
                  </h3>
                </div>
                {editMode ? (
                  <TextEditor
                    value={edit?.description || ""}
                    onChange={(value) => handleEdit("description", value)}
                  />
                ) : (
                  <div
                    className="prose prose-sm max-w-none text-gray-700 leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html:
                        selectedTask?.description ||
                        "<p class='text-gray-400'>No description provided</p>",
                    }}
                  />
                )}
              </div>

              {/* Subtasks Display */}
              {selectedTask?.subtasks?.length > 0 && (
                <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                      <ClipboardList className="w-4 h-4 text-indigo-600" />
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                      Subtasks
                    </h3>
                    <span className="ml-auto text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                      {selectedTask.subtasks.filter((s) => s.completed).length}{" "}
                      / {selectedTask.subtasks.length}
                    </span>
                  </div>

                  {/* Info banner */}
                  {selectedTask.subtasks.some((s) => !s.completed) && (
                    <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                      <svg
                        className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <p className="text-xs text-amber-800">
                        All subtasks must be completed before this task can be
                        marked as complete.
                      </p>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {selectedTask.subtasks.map((subtask, index) => (
                      <div
                        key={index}
                        className={`flex items-center justify-between p-3.5 rounded-lg border transition-all ${
                          subtask.completed
                            ? "bg-gray-50 border-gray-200"
                            : "bg-white border-gray-200 hover:border-indigo-200 hover:shadow-sm"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSubtaskToggle(index)}
                            className="focus:outline-none"
                          >
                            <div
                              className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all cursor-pointer ${
                                subtask.completed
                                  ? "bg-indigo-600 border-indigo-600"
                                  : "border-gray-300 hover:border-indigo-400"
                              }`}
                            >
                              {subtask.completed && (
                                <svg
                                  className="w-3.5 h-3.5 text-white"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </div>
                          </button>
                          <span
                            className={`text-sm ${
                              subtask.completed
                                ? "line-through text-gray-400"
                                : "text-gray-900 font-medium"
                            }`}
                          >
                            {subtask.text}
                          </span>
                        </div>
                        {subtask.assignedTo && (
                          <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg">
                            <AvatarComponent
                              data={subtask.assignedTo}
                              size="sm"
                            />
                            <span className="text-xs text-gray-700 font-medium">
                              {subtask.assignedTo.firstName}{" "}
                              {subtask.assignedTo.lastName}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* People */}
              <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
                    <svg
                      className="w-4 h-4 text-green-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    Team Members
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Assigned To */}
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {(() => {
                        const list = Array.isArray(selectedTask?.assignedTo)
                          ? selectedTask?.assignedTo
                          : selectedTask?.assignedTo
                          ? [selectedTask?.assignedTo]
                          : [];

                        if (list.length === 0) {
                          return (
                            <span className="text-gray-400 text-sm">N/A</span>
                          );
                        }

                        return (
                          <div className="flex items-center space-x-0">
                            {list.slice(0, 5).map((primary, i) => (
                              <AvatarComponent
                                key={
                                  (primary._id ||
                                    primary.id ||
                                    primary.employeeId ||
                                    primary.empNo ||
                                    i) + "-assignee-detail"
                                }
                                data={primary}
                              />
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Assigned To</p>

                      {editMode ? (
                        <div className="max-w-xl">
                          {/* <SearchableEmployeeMultiSelect
                          selected={edit?.assignedTo || []}
                          onSelectionChange={(selectedEmployeesArray) => {
                            handleEdit("assignedTo", selectedEmployeesArray);
                          }}
                          placeholder="Search and select employees..."
                        /> */}
                          <SearchableEmployeeSelect
                            className="w-[300px]"
                            value={
                              edit?.assignedTo?.[0]?.empNo ||
                              edit?.assignedTo?.[0]?.employeeId
                            }
                            onSelectionChange={(empNoOrId, empObj) =>
                              handleEdit("assignedTo", empObj ? [empObj] : [])
                            }
                            placeholder="Search and select employee..."
                          />
                        </div>
                      ) : (
                        <p className="text-sm font-medium text-gray-900">
                          {(() => {
                            const list = Array.isArray(selectedTask?.assignedTo)
                              ? selectedTask?.assignedTo
                              : selectedTask?.assignedTo
                              ? [selectedTask?.assignedTo]
                              : [];
                            if (!list.length) return "N/A";
                            const first = list[0];
                            const name = [first?.firstName, first?.lastName]
                              .filter(Boolean)
                              .join(" ");
                            const extra = Math.max(0, list.length - 1);
                            return (
                              <>
                                {name}
                                {extra > 0 && (
                                  <span className="ml-1 text-xs text-gray-500">
                                    +{extra} more
                                  </span>
                                )}
                              </>
                            );
                          })()}
                        </p>
                      )}
                      {(() => {
                        const list = Array.isArray(selectedTask?.assignedTo)
                          ? selectedTask?.assignedTo
                          : selectedTask?.assignedTo
                          ? [selectedTask?.assignedTo]
                          : [];
                        const first = list[0];
                        return first?.employeeId ? (
                          <p className="text-xs text-gray-500">
                            #{first.employeeId}
                          </p>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  {/* Assigned By */}
                  <div className="flex items-center gap-3">
                    {selectedTask?.assignedBy ? (
                      <AvatarComponent
                        data={selectedTask.assignedBy}
                        key={
                          selectedTask.assignedBy._id || "assigned-by-avatar"
                        }
                      />
                    ) : (
                      <span className="text-gray-400 text-sm">N/A</span>
                    )}
                    <div>
                      <p className="text-sm text-gray-500">Assigned By</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedTask?.assignedBy?.firstName ||
                          selectedTask?.assignedBy?.name ||
                          "N/A"}
                      </p>
                      {selectedTask?.assignedBy?.employeeId && (
                        <p className="text-xs text-gray-500">
                          #{selectedTask?.assignedBy.employeeId}
                        </p>
                      )}
                    </div>

                    {editMode && (
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="text-sm text-gray-500">Assigned By</p>
                          <SearchableEmployeeSelect
                            className="w-[220px]"
                            value={
                              edit?.assignedBy?._id || edit?.assignedBy?.id
                            }
                            onSelectionChange={(_, empObj) => {
                              handleEdit("assignedBy", empObj);
                            }}
                            placeholder="Select Owner "
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="rounded-2xl p-4 shadow grid gap-4">
                <p className="text-sm text-gray-500">Skills</p>
                {editMode ? (
                  <div>
                    {/* Single select for available skills */}
                    <Select
                      size="sm"
                      variant="bordered"
                      placeholder="Select one skill"
                      selectedKeys={
                        new Set(
                          edit?.skills?.length &&
                          availableSkills.includes(edit.skills[0])
                            ? [edit.skills[0]]
                            : []
                        )
                      }
                      onSelectionChange={(keys) => {
                        const first = Array.from(keys || [])[0];
                        setEdit((prev) => ({
                          ...(prev || {}),
                          skills: first ? [first] : [],
                        }));
                      }}
                    >
                      {availableSkills.map((title) => (
                        <SelectItem key={title} value={title}>
                          {title}
                        </SelectItem>
                      ))}
                    </Select>

                    {(edit?.skills || []).length > 0 ? (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {edit.skills.slice(0, 1).map((s) => (
                          <Tag
                            key={s}
                            label={s}
                            color="primary"
                            size="sm"
                            className="capitalize"
                            onRemove={() => {
                              setEdit((prev) => ({
                                ...(prev || {}),
                                skills: [],
                              }));
                            }}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : skills.length ? (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <Chip
                        key={s}
                        size="sm"
                        variant="flat"
                        color="primary"
                        className="capitalize"
                      >
                        {s}
                      </Chip>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">N/A</p>
                )}
              </div>

              {/* Attachments */}
              <div className="rounded-2xl p-4 shadow grid gap-4">
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-gray-400" /> Attachments
                </p>
                {attachments.length ? (
                  <ul className="list-disc pl-5 space-y-1">
                    {attachments.map((f, idx) => (
                      <li
                        key={`${f.url || f.name || idx}-${idx}`}
                        className="text-sm text-gray-700"
                      >
                        {f.url ? (
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline break-all"
                          >
                            {f.name || f.url}
                          </a>
                        ) : (
                          <span className="break-all">{f.name || "File"}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-400">No attachments</p>
                )}
              </div>

              {/* Comments Thread */}
              <div className="rounded-2xl p-5 shadow bg-white space-y-4">
                {/* Heading */}
                <p className="text-sm font-medium text-gray-700">Comments</p>

                {/* Thread */}
                <div className="space-y-4">
                  {thread.length === 0 ? (
                    <p className="text-sm text-gray-400">No comments yet</p>
                  ) : (
                    thread.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3"
                      >
                        <Avatar size="sm" className="bg-gray-200 text-gray-600">
                          {getInitials(
                            c?.user?.firstName || "",
                            c?.user?.lastName || ""
                          )}
                        </Avatar>
                        <div className="flex-1">
                          {/* Name + Date */}
                          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                            <span className="font-medium text-gray-800">
                              {c?.user?.firstName || c?.user?.name || "User"}
                            </span>
                            <span>•</span>
                            <span>{formatDate(c?.createdAt)}</span>
                          </div>

                          {/* Comment text */}
                          <div className="text-sm text-gray-800 whitespace-pre-wrap">
                            {c?.text}
                          </div>

                          {/* Attachments */}
                          {Array.isArray(c?.attachments) &&
                            c.attachments.length > 0 && (
                              <ul className="mt-2 list-disc pl-5 space-y-1 text-sm">
                                {c.attachments.map((f, i) => (
                                  <li key={(f.url || f.name || i) + "-ca"}>
                                    {f?.url ? (
                                      <a
                                        href={f.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-600 hover:underline break-all"
                                      >
                                        {f.name || f.url}
                                      </a>
                                    ) : (
                                      <span className="break-all">
                                        {f.name || "File"}
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Input box (only if task not completed) */}
                {selectedTask?.status !== "completed" && (
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {/* Input + Upload */}
                      <Input
                        size="sm"
                        className="flex-1 px-3 text-sm rounded-xl border-none focus:ring-0"
                        placeholder="Write a comment..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleAddComment();
                          }
                        }}
                      />

                      <FileUpload
                        name="commentFiles"
                        label=""
                        designType="icon-only"
                        folderName="task-comments"
                        maxFiles={5}
                        initialValues={[]}
                        updateFiles={setCommentFiles}
                        title=""
                        showList={false}
                        query={String(fileResetToken)}
                        className=""
                      />

                      {/* Send button */}
                      <PrimaryButton
                        size="sm"
                        isDisabled={
                          posting ||
                          (!commentText.trim() && commentFiles.length === 0)
                        }
                        onPress={handleAddComment}
                        startContent={<Send className="w-4 h-4" />}
                      >
                        Send
                      </PrimaryButton>
                    </div>

                    {/* File previews */}
                    {commentFiles.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {commentFiles.map((file, idx) => (
                          <div
                            key={(file.key || file.url || idx) + "-preview"}
                            className="relative rounded-md  p-1 bg-gray-50 flex flex-col items-center text-center shadow-sm"
                          >
                            {/* Delete button */}
                            <button
                              type="button"
                              onClick={() => {
                                setCommentFiles((prev) => {
                                  const updated = prev.filter(
                                    (_, i) => i !== idx
                                  );
                                  return updated;
                                });
                                // Force FileUpload to reset after deletion
                                setFileResetToken((t) => t + 1);
                              }}
                              className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 shadow"
                            >
                              ✕
                            </button>

                            {/* Image preview */}
                            {String(file.type || "")?.startsWith("image/") &&
                            file.url ? (
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 w-full"
                              >
                                <img
                                  src={file.url}
                                  alt={file.name || "preview"}
                                  className="w-10 h-10 object-cover rounded-md mb-1"
                                />
                                <p
                                  className="text-xs truncate text-gray-700"
                                  title={file.name}
                                >
                                  {file.name}
                                </p>
                              </a>
                            ) : (
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 break-all hover:underline"
                              >
                                {file.name || file.url}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </DrawerBody>

            <DrawerFooter className="border-t p-4 bg-gray-50 flex-shrink-0 sticky bottom-0 z-10">
              <div className="flex flex-col gap-3 w-full">
                {/* Row 1: Created + Updated */}
                <div className="flex justify-between text-xs text-gray-500">
                  <div>Created: {formatDate(selectedTask?.createdAt)}</div>
                  <div>Updated: {formatDate(selectedTask?.updatedAt)}</div>
                </div>

                {/* Row 2: Status Select + Close */}
                <div className="flex items-center justify-end w-full gap-2">
                  <SecButton onPress={onClose} size="sm">
                    Close
                  </SecButton>

                  {/* Status Select styled like button */}
                  <Select
                    size="sm"
                    color="primary"
                    selectedKeys={[selectedTask?.status || "not_started"]}
                    onSelectionChange={(keys) => {
                      if (taskLocked) {
                        toast.error(
                          "Cannot update recurring task that is overdue or incomplete."
                        );
                        return;
                      }
                      const nextStatus = Array.from(keys)[0];
                      handleStatusChange(nextStatus);
                    }}
                    isDisabled={taskLocked}
                    className="max-w-3xs"
                  >
                    {taskStatuses.map((s) => (
                      <SelectItem key={s.value} value={s.value} color="primary">
                        {s.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>
            </DrawerFooter>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
