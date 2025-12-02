"use client";
import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  GripVertical,
  Edit3,
  Save,
  AlertCircle,
  MessageSquare,
  Copy,
  Eye,
  Settings,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import QuestionForm from "./QuestionForm";
import { userStatus } from "@/utils/Enums";
import ReportPreviewModal from "./ReportPreviewModal";

export default function AddQuestionAccordion({
  onQuestionsChange,
  questions: initialQuestions = [],
  setQuestions: parentSetQuestions,
  reportName = "",
}) {
  const [items, setItems] = useState([]);
  const [questions, setQuestions] = useState({});
  const [editingTitle, setEditingTitle] = useState(null);
  const [draggedItem, setDraggedItem] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [expandedItems, setExpandedItems] = useState(new Set());
  const [dragOverItem, setDragOverItem] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Initialize component with data from parent
  useEffect(() => {
    if (initialQuestions && initialQuestions.length > 0 && !initialized) {
      console.log("Initializing with questions:", initialQuestions);

      // Create items array from initial questions
      const newItems = initialQuestions.map((question, index) => ({
        key: question.id || `question_${Date.now()}_${index}`,
        title: question.title || `Question ${index + 1}`,
        isNew: false,
      }));

      // Create questions object from initial questions
      const newQuestions = {};
      initialQuestions.forEach((question, index) => {
        const key = question.id || `question_${Date.now()}_${index}`;
        newQuestions[key] = {
          ...question,
          title: question.title || `Question ${index + 1}`,
          order: question.order || index + 1,
        };
      });

      setItems(newItems);
      setQuestions(newQuestions);
      setInitialized(true);

      console.log("Initialized items:", newItems);
      console.log("Initialized questions:", newQuestions);
    }
  }, [initialQuestions, initialized]);

  const updateQuestions = (key, payload) => {
    setQuestions((prev) => {
      const next = {
        ...prev,
        [key]: {
          ...payload,
          title: items.find((i) => i.key === key)?.title || "",
          order: items.findIndex((i) => i.key === key) + 1,
        },
      };

      const sortedQuestions = Object.values(next).sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      );

      // Update parent component
      if (onQuestionsChange) {
        onQuestionsChange(sortedQuestions);
      }
      if (parentSetQuestions) {
        parentSetQuestions(sortedQuestions);
      }

      return next;
    });
  };

  // Add new question
  const handleAddAccordion = () => {
    const newIndex = items.length + 1;
    const newKey = `question_${Date.now()}`;
    const newItem = {
      key: newKey,
      title: `Question ${newIndex}`,
      isNew: true,
    };
    setItems([...items, newItem]);
    setEditingTitle(newKey);

    // Auto-expand the new question (Google Forms behavior)
    setExpandedItems((prev) => new Set([...prev, newKey]));

    // If this is the first question, expand it automatically
    if (items.length === 0) {
      setTimeout(() => setExpandedItems(new Set([newKey])), 100);
    }
  };

  // Delete question with confirmation
  const handleDeleteAccordion = (key) => {
    if (items.length === 1) {
      alert("You must have at least one question.");
      return;
    }

    if (confirm("Are you sure you want to delete this question?")) {
      const newItems = items.filter((item) => item.key !== key);
      setItems(newItems);

      setQuestions((prev) => {
        const next = { ...prev };
        delete next[key];

        const sortedQuestions = Object.values(next);

        if (onQuestionsChange) {
          onQuestionsChange(sortedQuestions);
        }
        if (parentSetQuestions) {
          parentSetQuestions(sortedQuestions);
        }

        return next;
      });
    }
  };

  // Duplicate question
  const handleDuplicateQuestion = (key) => {
    const originalItem = items.find((item) => item.key === key);
    const originalQuestion = questions[key];

    if (originalItem && originalQuestion) {
      const newKey = `question_${Date.now()}`;
      const newItem = {
        key: newKey,
        title: `${originalItem.title} (Copy)`,
        isNew: true,
      };

      setItems([...items, newItem]);
      setQuestions((prev) => {
        const next = {
          ...prev,
          [newKey]: { ...originalQuestion, title: newItem.title },
        };

        const sortedQuestions = Object.values(next);

        if (onQuestionsChange) {
          onQuestionsChange(sortedQuestions);
        }
        if (parentSetQuestions) {
          parentSetQuestions(sortedQuestions);
        }

        return next;
      });
    }
  };

  // Update title with validation
  const handleEditTitle = (key, newTitle) => {
    if (!newTitle.trim()) {
      return;
    }

    setItems(
      items.map((item) =>
        item.key === key
          ? { ...item, title: newTitle.trim(), isNew: false }
          : item
      )
    );

    setQuestions((prev) => {
      const next = {
        ...prev,
        [key]: { ...(prev[key] || {}), title: newTitle.trim() },
      };

      const sortedQuestions = Object.values(next);

      if (onQuestionsChange) {
        onQuestionsChange(sortedQuestions);
      }
      if (parentSetQuestions) {
        parentSetQuestions(sortedQuestions);
      }

      return next;
    });

    setEditingTitle(null);
  };

  // Handle drag and drop reordering
  const handleDragStart = (e, key) => {
    if (previewMode) return;

    setDraggedItem(key);
    e.dataTransfer.effectAllowed = "move";

    // Create a custom drag image to prevent element going out of bounds
    const draggedElement = e.currentTarget;
    const rect = draggedElement.getBoundingClientRect();

    // Set drag image to a smaller version
    e.dataTransfer.setDragImage(
      draggedElement,
      rect.width / 2,
      rect.height / 2
    );

    // Add some visual feedback
    setTimeout(() => {
      draggedElement.style.opacity = "0.5";
    }, 0);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnter = (e, key) => {
    e.preventDefault();
    if (draggedItem && draggedItem !== key) {
      setDragOverItem(key);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    // Only clear if we're leaving the entire element, not just a child
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverItem(null);
    }
  };

  const handleDragEnd = (e) => {
    // Reset visual state
    e.currentTarget.style.opacity = "1";
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDrop = (e, targetKey) => {
    e.preventDefault();

    if (!draggedItem || draggedItem === targetKey) {
      setDraggedItem(null);
      return;
    }

    const draggedIndex = items.findIndex((item) => item.key === draggedItem);
    const targetIndex = items.findIndex((item) => item.key === targetKey);

    const newItems = [...items];
    const draggedElement = newItems.splice(draggedIndex, 1)[0];
    newItems.splice(targetIndex, 0, draggedElement);

    setItems(newItems);
    setDraggedItem(null);
    setDragOverItem(null);

    // Update question order
    const updatedQuestions = { ...questions };
    Object.keys(updatedQuestions).forEach((key) => {
      const newOrder = newItems.findIndex((item) => item.key === key) + 1;
      updatedQuestions[key] = { ...updatedQuestions[key], order: newOrder };
    });

    setQuestions(updatedQuestions);

    const sortedQuestions = Object.values(updatedQuestions).sort(
      (a, b) => (a.order || 0) - (b.order || 0)
    );

    if (onQuestionsChange) {
      onQuestionsChange(sortedQuestions);
    }
    if (parentSetQuestions) {
      parentSetQuestions(sortedQuestions);
    }
  };

  // Toggle question expansion (Google Forms-like accordion)
  const toggleExpanded = (key) => {
    setExpandedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };
  const getFormattedQuestions = () => {
    return Object.values(questions)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((question) => ({
        ...question,
        id: question.id || `question_${question.order}`,
      }));
  };
  // Toggle preview mode
  const togglePreviewMode = () => {
    setShowPreviewModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare size={24} />
            Report Questions
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Create dynamic questions for your report template
          </p>
        </div>
        <div className="flex items-center gap-3">
          <motion.button
            onClick={togglePreviewMode}
            className={`flex items-center gap-2 px-4 cursor-pointer py-2 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl ${
              previewMode
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-gray-200 hover:bg-gray-300 text-gray-800"
            }`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            title={previewMode ? "Exit Preview" : "Preview Form"}
          >
            {previewMode ? <Settings size={18} /> : <Eye size={18} />}
            {previewMode ? "Edit" : ""}
          </motion.button>

          {!previewMode && (
            <motion.button
              onClick={handleAddAccordion}
              className="flex items-center cursor-pointer gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Plus size={18} />
            </motion.button>
          )}
        </div>
      </div>

      {/* Questions List */}
      <AnimatePresence>
        <div className="space-y-4 relative min-h-32 bg-gray-50 bg-opacity-30 rounded-lg p-2">
          {items.map((item, index) => (
            <motion.div
              key={item.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`group border-2 rounded-xl overflow-hidden bg-white shadow-lg hover:shadow-xl transition-all duration-200 ${
                draggedItem === item.key
                  ? "border-blue-400 shadow-2xl opacity-60"
                  : dragOverItem === item.key
                  ? "border-blue-300 bg-blue-50"
                  : "border-gray-200"
              }`}
              style={{
                zIndex: draggedItem === item.key ? 1000 : "auto",
                position: draggedItem === item.key ? "relative" : "static",
              }}
              draggable={!previewMode}
              onDragStart={(e) => handleDragStart(e, item.key)}
              onDragOver={handleDragOver}
              onDragEnter={(e) => handleDragEnter(e, item.key)}
              onDragLeave={handleDragLeave}
              onDragEnd={handleDragEnd}
              onDrop={(e) => handleDrop(e, item.key)}
            >
              {/* Question Header - Clickable to expand/collapse */}
              <div
                className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 cursor-pointer hover:from-gray-100 hover:to-gray-200 transition-colors"
                onClick={() => toggleExpanded(item.key)}
              >
                <div className="flex items-center gap-3 flex-1">
                  {!previewMode && (
                    <div
                      className="cursor-move p-1 text-gray-400 hover:text-gray-600"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <GripVertical size={16} />
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                      Q{index + 1}
                    </span>
                  </div>

                  {editingTitle === item.key && !previewMode ? (
                    <div
                      className="flex items-center gap-2 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          setItems(
                            items.map((i) =>
                              i.key === item.key
                                ? { ...i, title: e.target.value }
                                : i
                            )
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter")
                            handleEditTitle(item.key, e.target.value);
                          if (e.key === "Escape") setEditingTitle(null);
                        }}
                        onBlur={(e) =>
                          handleEditTitle(item.key, e.target.value)
                        }
                        className="flex-1 text-lg font-semibold text-gray-900 bg-white border border-blue-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter question title..."
                        autoFocus
                      />
                      <button
                        onClick={() => handleEditTitle(item.key, item.title)}
                        className="p-2 text-green-600 cursor-pointer hover:bg-green-50 rounded-lg transition-colors"
                        title="Save Title"
                      >
                        <Save size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-1">
                      <span className="text-lg font-semibold text-gray-900 flex-1">
                        {item.title}
                      </span>
                      {!previewMode && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTitle(item.key);
                          }}
                          className="p-2 text-blue-600 cursor-pointer hover:bg-blue-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          title="Edit Title"
                        >
                          <Edit3 size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Buttons and Expand/Collapse */}
                <div className="flex items-center gap-1">
                  {!previewMode && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateQuestion(item.key);
                        }}
                        className="p-2 text-gray-600 cursor-pointer hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        title="Duplicate Question"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAccordion(item.key);
                        }}
                        className="p-2 text-red-600 cursor-pointer hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Question"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}

                  {/* Expand/Collapse Icon */}
                  <div className="p-2 text-gray-500">
                    {expandedItems.has(item.key) ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </div>
                </div>
              </div>

              {/* Question Content - Collapsible */}
              <AnimatePresence>
                {expandedItems.has(item.key) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="p-6 bg-white">
                      <QuestionForm
                        key={`${item.key}-${initialized}`}
                        onChange={(payload) =>
                          updateQuestions(item.key, payload)
                        }
                        initialData={questions[item.key]}
                        previewMode={previewMode}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>

      {/* Empty State */}
      {items.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-300"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-blue-100 rounded-full">
              <MessageSquare size={48} className="text-blue-600" />
            </div>
            <div>
              <h4 className="text-xl font-semibold text-gray-900 mb-2">
                No questions added yet
              </h4>
              <p className="text-gray-600 mb-4">
                Start building your report template by adding your first
                question
              </p>
              <motion.button
                onClick={handleAddAccordion}
                className="inline-flex items-center gap-2 px-6 py-3 cursor-pointer bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Plus size={20} />
                Create First Question
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Question Management Summary */}
      {items.length > 0 && (
        <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-4">
            <span>
              Total Questions:{" "}
              <strong className="text-gray-900">{items.length}</strong>
            </span>
            <span>
              Expanded:{" "}
              <strong className="text-gray-900">{expandedItems.size}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() =>
                setExpandedItems(new Set(items.map((item) => item.key)))
              }
              className="text-blue-600 cursor-pointer hover:text-blue-800 text-sm font-medium transition-colors"
            >
              Expand All
            </button>
            <button
              onClick={() => setExpandedItems(new Set())}
              className="text-blue-600 hover:text-blue-800 cursor-pointer text-sm font-medium transition-colors"
            >
              Collapse All
            </button>
            {!previewMode && (
              <span className="flex items-center gap-1 text-gray-500 text-xs">
                <AlertCircle size={12} />
                Drag to reorder • Click headers to expand
              </span>
            )}
          </div>
        </div>
      )}
      <ReportPreviewModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        questions={getFormattedQuestions()}
        reportName={reportName}
      />
    </div>
  );
}
