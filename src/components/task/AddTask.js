"use client";

import React, { useState, useCallback } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import {
  Input,
  Select,
  SelectItem,
  Textarea,
  Button,
  DatePicker,
  Checkbox,
  Toast,
} from "@heroui/react";
import {
  User as UserIcon,
  Flag,
  Activity,
  Hash,
  Paperclip,
  Save,
  Calendar,
  Bell,
} from "lucide-react";

import { FileUpload } from "@/components/ui";
import Tag from "@/components/ui/Tag";
import SearchableEmployeeMultiSelect from "@/components/ui/SearchableEmployeeMultiSelect";
import { useSkills } from "@/hooks/useCrud";
import { useAuth } from "@/lib/useAuth";
import { useRouter } from "next/navigation";
import { taskPriorities, taskStatuses, notificationTypes } from "@/utils/Enums";
import { tasksApi } from "@/lib/api/crudApi";
import { ListLayout } from "../layouts";
import { taskMetadata } from "@/utils/metaData";
import Editor from "react-simple-wysiwyg";
import toast from "react-hot-toast";
import TextEditor from "../ui/TextEditor";
import SubtaskSection from "./SubtaskSection";

// Validation schema
const TaskSchema = Yup.object().shape({
  taskName: Yup.string().trim().required("Task name is required"),
  dueDate: Yup.mixed().nullable().required("Due date is required"),
  assignedTo: Yup.array()
    .of(Yup.string().trim().required())
    .min(1, "Select at least one assignee"),
  notifyOnlyUsers: Yup.array().of(Yup.string().trim()),
  priority: Yup.string().required("Priority is required"),
  status: Yup.string().required("Status is required"),
  description: Yup.string().test(
    "maxLength",
    "Description too long",
    (value) => {
      const length = (value || "").replace(/<[^>]+>/g, "").trim().length;
      return length <= 10000;
    }
  ),
});

export default function AddTask() {
  const { user } = useAuth();
  const router = useRouter();

  const [subtasks, setSubtasks] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [notifyOnlyEmployees, setNotifyOnlyEmployees] = useState([]);
  const [assigneeNotifyPrefs, setAssigneeNotifyPrefs] = useState({});
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState("");
  const [recurrenceDays, setRecurrenceDays] = useState([]);

  // Load available skills for selection
  const { useGetAll: useGetSkills } = useSkills();
  const { data: allSkillsData } = useGetSkills();
  const availableSkills = (allSkillsData?.skills || [])

    .map((s) => s?.title)
    .filter(Boolean);

  const [skill, setSkill] = useState("");
  const plainTextLength = (html = "") =>
    html.replace(/<[^>]+>/g, "").trim().length;

  const handleAddSkill = useCallback((value) => {
    const trimmed = String(value || "").trim();
    if (!trimmed) return;
    setSkill(trimmed);
  }, []);

  const removeSkill = () => {
    setSkill("");
  };

  const getEmployeeId = useCallback((emp) => {
    if (!emp) return "";
    const raw =
      emp._id || emp.id || emp.empNo || emp.employeeId || emp.userId || "";
    return String(raw);
  }, []);

  const getEmployeeLabel = useCallback(
    (emp) => {
      if (!emp) return "";
      const fullName = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim();
      if (fullName) return fullName;
      const code = emp.employeeId || emp.empNo || getEmployeeId(emp);
      return code ? `#${code}` : "Unnamed";
    },
    [getEmployeeId]
  );
  return (
    <ListLayout
      metaData={taskMetadata}
      showBack={true}
      showHome={true}
      isForm={true}
    >
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        {/* Page Hero */}
        <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 shadow-md">
          <div className="p-6 sm:p-8 text-white">
            <div className="flex items-start gap-4">
              <div className="shrink-0 rounded-xl bg-white/15 p-3 backdrop-blur-sm">
                <Hash className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl sm:text-2xl font-semibold">
                  Create New Task
                </h2>
                <p className="mt-1 text-sm sm:text-base text-white/90">
                  Capture details, set responsibilities, and share context with
                  your team.
                </p>
              </div>
            </div>
          </div>
        </div>

        <Formik
          enableReinitialize
          initialValues={{
            taskName: "",
            dueDate: null,
            assignedBy: user?.id || user?._id || "",
            assignedTo: [],
            notifyOnlyUsers: [],
            priority: "medium",
            status: "not_started",
            description: "",
            subtasks: [],
            isRecurring: false,
            recurrenceType: "",
            recurrenceDays: [],
          }}
          validationSchema={TaskSchema}
          onSubmit={async (values, { setSubmitting, resetForm }) => {
            try {
              const currentUserId = user?.id || user?._id || values.assignedBy;
              const {
                assignedBy,
                assignedTo,
                notifyOnlyUsers,
                description,
                ...rest
              } = values;
              const assigneeIds = Array.isArray(assignedTo)
                ? assignedTo.filter(Boolean)
                : [];
              const notifyOnlyIds = Array.isArray(notifyOnlyUsers)
                ? notifyOnlyUsers
                    .filter(Boolean)
                    .filter((id) => !assigneeIds.includes(id))
                : [];
              const notificationRecords = [
                ...assigneeIds.map((id) => ({
                  user: id,
                  methods: Array.isArray(assigneeNotifyPrefs[String(id)])
                    ? assigneeNotifyPrefs[String(id)]
                    : ["in_app"],
                })),
              ];
              notifyOnlyIds.forEach((id) => {
                if (notificationRecords.find((record) => record.user === id))
                  return;
                notificationRecords.push({
                  user: id,
                  methods: ["in_app"],
                });
              });

              const payload = {
                ...rest,
                assignedBy: currentUserId,
                assignedTo: assigneeIds,
                notifyOnlyUsers: notifyOnlyIds,
                skill: skill || undefined,
                attachments,
                duration: 0,
                description: (description || "").trim(),
                notifications: notificationRecords,
                subtasks,
                isRecurring,
                recurrenceType: isRecurring ? recurrenceType : null,
                recurrenceDays:
                  isRecurring && recurrenceType === "weekly"
                    ? recurrenceDays
                    : [],
              };

              await tasksApi.create(payload, currentUserId);
              toast.success("Task created successfully!");
              resetForm();
              setSkill("");
              setAttachments([]);
              setSelectedEmployees([]);
              setNotifyOnlyEmployees([]);
              setAssigneeNotifyPrefs({});
              setSubtasks([]);
              setIsRecurring(false);
              setRecurrenceType("");
              setRecurrenceDays([]);

              router.push("/task");
            } catch (error) {
              console.error("Failed to create task:", error);
              Toast.error(
                error?.response?.data?.message ||
                  error?.message ||
                  "Failed to create task. Please try again."
              );
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, errors, touched, isSubmitting }) => {
            const assignedToIds = Array.isArray(values.assignedTo)
              ? values.assignedTo
              : [];
            const assignedToError =
              touched.assignedTo && typeof errors.assignedTo === "string"
                ? errors.assignedTo
                : undefined;
            const handleAssigneeChange = (selectedList = []) => {
              const normalized = Array.isArray(selectedList)
                ? selectedList
                : [];
              const ids = normalized.map(getEmployeeId).filter(Boolean);
              setSelectedEmployees(normalized);
              setNotifyOnlyEmployees((prev) => {
                return prev.filter((emp) => !ids.includes(getEmployeeId(emp)));
              });

              setFieldValue("assignedTo", ids);

              // Update notification prefs
              const newPrefs = {};
              ids.forEach((id) => {
                newPrefs[id] =
                  assigneeNotifyPrefs[id] && assigneeNotifyPrefs[id].length
                    ? assigneeNotifyPrefs[id]
                    : ["in_app"];
              });
              setAssigneeNotifyPrefs(newPrefs);

              // Now safely update notifyOnlyUsers in Formik
              const newNotifyOnly = notifyOnlyEmployees
                .filter((emp) => !ids.includes(getEmployeeId(emp)))
                .map(getEmployeeId)
                .filter(Boolean);

              setFieldValue("notifyOnlyUsers", newNotifyOnly);
            };

            const renderAssigneeSummary = () => {
              if (!selectedEmployees.length) return "Unassigned";
              const [first, ...rest] = selectedEmployees;
              const label = getEmployeeLabel(first);
              return rest.length ? `${label} +${rest.length} more` : label;
            };

            const handleNotificationMethodChange = (
              employeeId,
              method,
              isSelected
            ) => {
              if (!employeeId || !method) return;
              setAssigneeNotifyPrefs((prev) => {
                const current = Array.isArray(prev[employeeId])
                  ? prev[employeeId]
                  : ["in_app"];
                let nextPrefs = [...current];

                if (method === "none") {
                  nextPrefs = isSelected
                    ? ["none"]
                    : nextPrefs.filter((m) => m !== "none");
                } else {
                  nextPrefs = nextPrefs.filter((m) => m !== "none");
                  if (isSelected) {
                    if (!nextPrefs.includes(method)) nextPrefs.push(method);
                  } else {
                    nextPrefs = nextPrefs.filter((m) => m !== method);
                  }
                }

                if (nextPrefs.length === 0) {
                  nextPrefs = ["in_app"];
                }

                return {
                  ...prev,
                  [employeeId]: nextPrefs,
                };
              });
            };

            const handleNotifyOnlyChange = (selectedList = []) => {
              const normalized = Array.isArray(selectedList)
                ? selectedList
                : [];
              const filtered = normalized.filter((emp) => {
                const id = getEmployeeId(emp);
                return id && !assignedToIds.includes(id);
              });
              setNotifyOnlyEmployees(filtered);
              setFieldValue(
                "notifyOnlyUsers",
                filtered.map(getEmployeeId).filter(Boolean)
              );
            };

            const renderNotifyOnlySummary = () => {
              if (!notifyOnlyEmployees.length) return "None";
              const [first, ...rest] = notifyOnlyEmployees;
              const label = getEmployeeLabel(first);
              return rest.length ? `${label} +${rest.length} more` : label;
            };

            const renderNotificationSummary = () => {
              if (!selectedEmployees.length) return "None";
              return selectedEmployees
                .map((emp) => {
                  const id = getEmployeeId(emp);
                  const methods = assigneeNotifyPrefs[id] || ["in_app"];
                  return `${getEmployeeLabel(emp)} (${methods.join(", ")})`;
                })
                .join("; ");
            };

            return (
              <Form>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Main Form */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Section 1: Task Details */}
                    <div className="p-6 space-y-6 border border-gray-200 rounded-xl bg-white shadow-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Hash className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-lg font-semibold">Task Details</h3>
                      </div>
                      {/* Task Name */}
                      <div>
                        <label
                          htmlFor="taskName"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Task Name
                        </label>
                        <Input
                          id="taskName"
                          variant="bordered"
                          isRequired
                          placeholder="e.g., Design marketing campaign page"
                          value={values.taskName}
                          onChange={(e) =>
                            setFieldValue("taskName", e.target.value)
                          }
                          startContent={
                            <Hash className="w-4 h-4 text-gray-400" />
                          }
                          isInvalid={touched.taskName && !!errors.taskName}
                          errorMessage={touched.taskName && errors.taskName}
                        />
                      </div>
                      {/* Description */}
                      <div>
                        <label
                          htmlFor="description"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Description
                        </label>
                        <div
                          className={
                            touched.description && errors.description
                              ? "border border-red-500 rounded-lg"
                              : ""
                          }
                        >
                          <TextEditor
                            className="h-[190px]"
                            value={values.description}
                            onChange={(value) =>
                              setFieldValue("description", value)
                            }
                            placeholder="Add any additional details..."
                          />
                        </div>
                        <div className="text-right text-xs text-gray-500 mt-1">
                          {plainTextLength(values.description)} / 10000
                        </div>
                        {touched.description && errors.description && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Section 1.5: Subtasks */}
                    <SubtaskSection
                      subtasks={subtasks}
                      setSubtasks={setSubtasks}
                    />

                    {/* Section 2: Assignment & Deadlines */}
                    <div className="p-6 space-y-6 border border-gray-200 rounded-xl bg-white shadow-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Calendar className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-lg font-semibold">
                          Assignment & Deadlines
                        </h3>
                      </div>
                      {/* Assigned To */}
                      <div>
                        <label
                          htmlFor="assignedTo"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Assign To
                        </label>
                        <SearchableEmployeeMultiSelect
                          showCompanyFilter={true}
                          selected={selectedEmployees}
                          onChange={handleAssigneeChange}
                          placeholder="Search and select an employee..."
                          isInvalid={Boolean(assignedToError)}
                          errorMessage={assignedToError}
                        />
                        {/* <SearchableEmployeeMultiSelect
                        value={
                          selectedEmployees[0]?.empNo ||
                          selectedEmployees[0]?.employeeId
                        }
                        onSelectionChange={(empId, empObj) => {
                          const list = empObj ? [empObj] : [];
                          setSelectedEmployees(list);
                          const id = empId ? String(empId) : "";
                          setAssigneeNotifyPrefs((prev) => ({
                            ...prev,
                            [id]: prev[id] || [],
                          }));
                          setFieldValue("assignedTo", id);
                        }}
                        placeholder="Search and select an employee..."
                        isInvalid={touched.assignedTo && !!errors.assignedTo}
                        errorMessage={touched.assignedTo && errors.assignedTo}
                      /> */}
                      </div>
                      {/* Due Date & Assigned By (Grouped) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label
                            htmlFor="dueDate"
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Due Date
                          </label>
                          <DatePicker
                            showMonthAndYearPickers
                            variant="bordered"
                            value={values.dueDate}
                            onChange={(val) => setFieldValue("dueDate", val)}
                          />
                          {touched.dueDate && errors.dueDate && (
                            <p className="text-red-500 text-sm mt-1">
                              {errors.dueDate}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Assigned By
                          </label>
                          <Input
                            variant="bordered"
                            value={user?.name || "You"}
                            startContent={
                              <UserIcon className="w-4 h-4 text-gray-400" />
                            }
                            disabled
                          />
                        </div>
                      </div>
                      {/* Priority & Status */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label
                            htmlFor="priority"
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Priority
                          </label>
                          <Select
                            id="priority"
                            variant="bordered"
                            selectedKeys={[values.priority]}
                            onChange={(e) =>
                              setFieldValue("priority", e.target.value)
                            }
                            startContent={
                              <Flag className="w-4 h-4 text-gray-400" />
                            }
                            isInvalid={touched.priority && !!errors.priority}
                            errorMessage={touched.priority && errors.priority}
                          >
                            {taskPriorities.map((p) => (
                              <SelectItem key={p.value} value={p.value}>
                                {p.label}
                              </SelectItem>
                            ))}
                          </Select>
                          {/* Priority preview chip */}
                          <div className="mt-2">
                            <span
                              className={
                                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
                                (values.priority === "high"
                                  ? "bg-red-100 text-red-700"
                                  : values.priority === "medium"
                                  ? "bg-amber-100 text-amber-700"
                                  : values.priority === "low"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-gray-100 text-gray-700")
                              }
                            >
                              <Flag className="mr-1 h-3 w-3" />{" "}
                              {values.priority || "unset"}
                            </span>
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor="status"
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Status
                          </label>
                          <Select
                            id="status"
                            variant="bordered"
                            selectedKeys={[values.status]}
                            onChange={(e) =>
                              setFieldValue("status", e.target.value)
                            }
                            startContent={
                              <Activity className="w-4 h-4 text-gray-400" />
                            }
                            isInvalid={touched.status && !!errors.status}
                            errorMessage={touched.status && errors.status}
                          >
                            {taskStatuses.map((s) => (
                              <SelectItem key={s.value} value={s.value}>
                                {s.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Additional Info */}
                    <div className="p-6 space-y-6 border border-gray-200 rounded-xl bg-white shadow-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Activity className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-lg font-semibold">
                          Additional Information
                        </h3>
                      </div>
                      {/* Skills Required */}
                      <div>
                        <label
                          htmlFor="skills"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Skills Required
                        </label>
                        <Select
                          id="skills"
                          variant="bordered"
                          placeholder="Select a required skill"
                          selectedKeys={new Set(skill ? [skill] : [])}
                          onSelectionChange={(keys) =>
                            handleAddSkill(Array.from(keys)[0])
                          }
                        >
                          {availableSkills.map((title) => (
                            <SelectItem key={title} value={title}>
                              {title}
                            </SelectItem>
                          ))}
                        </Select>
                        {skill && (
                          <div className="mt-3">
                            <Tag
                              label={skill}
                              color="primary"
                              size="sm"
                              onRemove={removeSkill}
                            />
                          </div>
                        )}
                      </div>
                      {/* Notify Only Users */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Notify (not assigned)
                        </label>
                        <SearchableEmployeeMultiSelect
                          selected={notifyOnlyEmployees}
                          onChange={handleNotifyOnlyChange}
                          placeholder="Select teammates to notify..."
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          These teammates are only notified; they are not
                          accountable for the task.
                        </p>
                      </div>
                      {/* Attachments */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Attachments
                        </label>
                        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50">
                          <FileUpload
                            name="attachments"
                            folderName="tasks"
                            maxFiles={5}
                            updateFiles={setAttachments}
                            title="Drag & drop files or click to browse"
                            icon={<Paperclip className="w-6 h-6" />}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 4: Recurring Task Settings */}
                    <div className="p-6 space-y-6 border border-gray-200 rounded-xl bg-white shadow-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Calendar className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-lg font-semibold">
                          Recurring Task (Ritual)
                        </h3>
                      </div>

                      {/* Enable Recurring */}
                      <div>
                        <Checkbox
                          isSelected={isRecurring}
                          onValueChange={(checked) => {
                            setIsRecurring(checked);
                            setFieldValue("isRecurring", checked);
                            if (!checked) {
                              setRecurrenceType("");
                              setRecurrenceDays([]);
                              setFieldValue("recurrenceType", "");
                              setFieldValue("recurrenceDays", []);
                            }
                          }}
                        >
                          <span className="text-sm font-medium text-gray-700">
                            Make this a recurring task
                          </span>
                        </Checkbox>
                        <p className="text-xs text-gray-500 mt-1 ml-6">
                          Task will repeat based on the schedule you set
                        </p>
                      </div>

                      {isRecurring && (
                        <>
                          {/* Recurrence Type */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Recurrence Pattern
                            </label>
                            <Select
                              variant="bordered"
                              placeholder="Select recurrence pattern"
                              selectedKeys={
                                recurrenceType ? [recurrenceType] : []
                              }
                              onChange={(e) => {
                                const value = e.target.value;
                                setRecurrenceType(value);
                                setFieldValue("recurrenceType", value);
                                if (value !== "weekly") {
                                  setRecurrenceDays([]);
                                  setFieldValue("recurrenceDays", []);
                                }
                              }}
                            >
                              <SelectItem key="daily" value="daily">
                                Daily
                              </SelectItem>
                              <SelectItem key="weekly" value="weekly">
                                Weekly
                              </SelectItem>
                              <SelectItem key="monthly" value="monthly">
                                Monthly
                              </SelectItem>
                            </Select>
                          </div>

                          {/* Weekly Days Selection */}
                          {recurrenceType === "weekly" && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Select Days
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {[
                                  "Monday",
                                  "Tuesday",
                                  "Wednesday",
                                  "Thursday",
                                  "Friday",
                                  "Saturday",
                                  "Sunday",
                                ].map((day) => (
                                  <Checkbox
                                    key={day}
                                    isSelected={recurrenceDays.includes(day)}
                                    onValueChange={(checked) => {
                                      const updated = checked
                                        ? [...recurrenceDays, day]
                                        : recurrenceDays.filter(
                                            (d) => d !== day
                                          );
                                      setRecurrenceDays(updated);
                                      setFieldValue("recurrenceDays", updated);
                                    }}
                                  >
                                    <span className="text-sm">{day}</span>
                                  </Checkbox>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-200">
                      <Button
                        variant="bordered"
                        color="default"
                        type="button"
                        onPress={() => router.back?.()}
                      >
                        Cancel
                      </Button>
                      <Button
                        color="primary"
                        type="submit"
                        isDisabled={isSubmitting}
                        isLoading={isSubmitting}
                        endContent={
                          !isSubmitting && <Save className="w-4 h-4" />
                        }
                      >
                        {isSubmitting ? "Saving..." : "Save Task"}
                      </Button>
                    </div>
                  </div>
                  {/* Live Summary */}
                  <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <Bell className="h-5 w-5 text-indigo-500" />
                      <h4 className="text-base font-semibold text-gray-800">
                        Task Summary
                      </h4>
                    </div>
                    <div className="space-y-4 text-sm">
                      <div className="flex items-start gap-3">
                        <Hash className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Title</p>
                          <p className="font-medium text-gray-800 break-words">
                            {values.taskName || "Untitled task"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <UserIcon className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Assignee</p>
                          <p className="font-medium text-gray-800">
                            {renderAssigneeSummary()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Due Date</p>
                          <p className="font-medium text-gray-800">
                            {values.dueDate
                              ? String(values.dueDate)
                              : "Not set"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Flag className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-gray-500">Priority</p>
                          <div>
                            <span
                              className={
                                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize " +
                                (values.priority === "high"
                                  ? "bg-red-100 text-red-700"
                                  : values.priority === "medium"
                                  ? "bg-amber-100 text-amber-700"
                                  : values.priority === "low"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-gray-100 text-gray-700")
                              }
                            >
                              {values.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Activity className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Status</p>
                          <p className="font-medium text-gray-800 capitalize">
                            {values.status}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Activity className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Skill</p>
                          <p className="font-medium text-gray-800">
                            {skill || "None"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Bell className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Notifications</p>
                          <p className="font-medium text-gray-800">
                            {renderNotificationSummary()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Bell className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Notify Only</p>
                          <p className="font-medium text-gray-800">
                            {renderNotifyOnlySummary()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Paperclip className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Attachments</p>
                          <p className="font-medium text-gray-800">
                            {attachments?.length || 0} file(s)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-gray-500">Recurring</p>
                          <p className="font-medium text-gray-800">
                            {isRecurring ? (
                              <span>
                                {recurrenceType
                                  ? recurrenceType.charAt(0).toUpperCase() +
                                    recurrenceType.slice(1)
                                  : "Yes"}
                                {recurrenceType === "weekly" &&
                                  recurrenceDays.length > 0 && (
                                    <span className="text-xs block text-gray-600 mt-1">
                                      {recurrenceDays.join(", ")}
                                    </span>
                                  )}
                              </span>
                            ) : (
                              "No"
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Form>
            );
          }}
        </Formik>
      </div>
    </ListLayout>
  );
}
