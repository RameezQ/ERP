import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  GripVertical,
  Calendar,
  User,
  CheckCircle2,
} from "lucide-react";
import SearchableEmployeeSelect from "../ui/SearchableEmployeeSelect";

const SubtaskSection = ({ subtasks, setSubtasks }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);

  const handleAddSubtask = () => {
    const newSubtask = {
      id: Date.now(),
      text: "",
      completed: false,
      dueDate: null,
      assignee: null,
      assigneeData: null,
      isNew: true,
    };
    setSubtasks([...subtasks, newSubtask]);
    setEditingIndex(subtasks.length);
    setIsExpanded(true);
  };

  const handleUpdateSubtask = (index, field, value) => {
    const updated = [...subtasks];
    updated[index] = { ...updated[index], [field]: value, isNew: false };
    setSubtasks(updated);
  };

  const handleUpdateSubtaskFields = (index, updates) => {
    const updated = [...subtasks];
    updated[index] = { ...updated[index], ...updates, isNew: false };
    setSubtasks(updated);
  };

  const handleRemoveSubtask = (index) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
    if (editingIndex === index) setEditingIndex(null);
  };

  const handleToggleComplete = (index) => {
    const updated = [...subtasks];
    updated[index].completed = !updated[index].completed;
    setSubtasks(updated);
  };

  const completedCount = subtasks.filter((s) => s.completed).length;
  const totalCount = subtasks.length;

  return (
    <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div
        className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 cursor-pointer hover:from-indigo-100 hover:to-purple-100 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <CheckCircle2 className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Subtasks</h3>
              <p className="text-sm text-gray-600">
                {totalCount === 0
                  ? "No subtasks added yet"
                  : `${completedCount} of ${totalCount} completed`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isExpanded && totalCount > 0 && (
              <div className="flex items-center gap-2 mr-4">
                <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                    style={{
                      width: `${
                        totalCount > 0 ? (completedCount / totalCount) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
                <span className="text-xs font-medium text-gray-600">
                  {totalCount > 0
                    ? Math.round((completedCount / totalCount) * 100)
                    : 0}
                  %
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddSubtask();
              }}
              className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5 text-sm font-medium shadow-sm">
              <Plus className="w-4 h-4" />
              Add Subtask
            </button>
            {isExpanded ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="p-4 space-y-3">
          {subtasks.length === 0 ? (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                <CheckCircle2 className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 text-sm">
                No subtasks yet. Click "Add Subtask" to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {subtasks.map((subtask, index) => (
                <SubtaskItem
                  key={subtask.id || index}
                  subtask={subtask}
                  index={index}
                  isEditing={editingIndex === index}
                  onToggleComplete={() => handleToggleComplete(index)}
                  onUpdate={(field, value) =>
                    handleUpdateSubtask(index, field, value)
                  }
                  onUpdateFields={(updates) =>
                    handleUpdateSubtaskFields(index, updates)
                  }
                  onRemove={() => handleRemoveSubtask(index)}
                  onStartEdit={() => setEditingIndex(index)}
                  onFinishEdit={() => setEditingIndex(null)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const SubtaskItem = ({
  subtask,
  index,
  isEditing,
  onToggleComplete,
  onUpdate,
  onUpdateFields,
  onRemove,
  onStartEdit,
  onFinishEdit,
}) => {
  const [showDetails, setShowDetails] = useState(subtask.isNew || false);

  return (
    <div
      className={`border rounded-lg transition-all ${
        subtask.completed
          ? "bg-gray-50 border-gray-200"
          : "bg-white border-gray-300"
      } ${isEditing ? "ring-2 ring-indigo-500" : ""}`}>
      {/* Main Row */}
      <div className="p-3">
        <div className="flex items-start gap-3">
          {/* Drag Handle */}
          <button
            type="button"
            className="mt-1 cursor-move text-gray-400 hover:text-gray-600">
            <GripVertical className="w-4 h-4" />
          </button>

          {/* Checkbox */}
          <button type="button" onClick={onToggleComplete} className="mt-1">
            <div
              className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                subtask.completed
                  ? "bg-indigo-600 border-indigo-600"
                  : "border-gray-300 hover:border-indigo-400"
              }`}>
              {subtask.completed && (
                <svg
                  className="w-3 h-3 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor">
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

          {/* Content */}
          <div className="flex-1 min-w-0">
            {isEditing || !subtask.text ? (
              <input
                type="text"
                value={subtask.text}
                onChange={(e) => onUpdate("text", e.target.value)}
                onBlur={onFinishEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onFinishEdit();
                  if (e.key === "Escape") onFinishEdit();
                }}
                placeholder="Enter subtask description..."
                className="w-full px-2 py-1 border border-indigo-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                autoFocus
              />
            ) : (
              <div className="flex items-center gap-2">
                <span
                  onClick={onStartEdit}
                  className={`cursor-pointer text-sm ${
                    subtask.completed
                      ? "line-through text-gray-500"
                      : "text-gray-800 hover:text-indigo-600"
                  }`}>
                  {subtask.text}
                </span>
                {(subtask.dueDate || subtask.assignee) && (
                  <div className="flex items-center gap-2">
                    {subtask.dueDate && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {subtask.dueDate}
                      </span>
                    )}
                    {subtask.assignee && (
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {subtask.assigneeData
                          ? `${subtask.assigneeData.firstName} ${
                              subtask.assigneeData.lastName || ""
                            }`
                          : subtask.assignee}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Details Toggle */}
            {subtask.text && (
              <button
                type="button"
                onClick={() => setShowDetails(!showDetails)}
                className="text-xs text-indigo-600 hover:text-indigo-700 mt-1 flex items-center gap-1">
                {showDetails ? "Hide details" : "Add details"}
                {showDetails ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}

            {/* Extended Details */}
            {showDetails && subtask.text && (
              <div className="mt-3 space-y-2 pl-2 border-l-2 border-indigo-200">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={subtask.dueDate || ""}
                    onChange={(e) => onUpdate("dueDate", e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">
                    Assignee
                  </label>
                  <SearchableEmployeeSelect
                    value={subtask.assignee}
                    selectedEmployee={subtask.assigneeData}
                    onSelectionChange={(val, emp) => {
                      onUpdateFields({
                        assignee: val,
                        assigneeData: emp,
                      });
                    }}
                    placeholder="Assign to..."
                    className="w-full"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <button
            type="button"
            onClick={onRemove}
            className="mt-1 text-gray-400 hover:text-red-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SubtaskSection;
