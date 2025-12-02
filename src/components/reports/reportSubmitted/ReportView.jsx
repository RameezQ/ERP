"use client";
import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Send,
  Save,
  CheckCircle,
  AlertCircle,
  ListChecks,
  Star,
  Upload,
  MapPin,
  PenTool,
  Calendar,
  MessageSquare,
  User,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Card,
  CardBody,
  Divider,
  Input,
  Progress,
  Select,
  SelectItem,
  Textarea,
  Checkbox,
  CheckboxGroup,
  Radio,
  RadioGroup,
  Chip,
} from "@heroui/react";
import { QUESTION_TYPES } from "@/utils/reportValidation";
import { useAuth } from "@/lib/useAuth";
import { useReportTemplates } from "@/hooks/useReportTemplates";
import {
  useReportResponse,
  useReportResponses,
} from "@/hooks/useReportResponses";
import { ListLayout } from "@/components/layouts";
import { FileUpload, PrimaryButton, SecButton } from "@/components/ui";
import { useReportAssignment } from "@/hooks/useReportAssignments";
import apiClient from "@/lib/api/client";

const DEBOUNCE_MS = 1200;

const normalizeAnswerValue = (incoming) => {
  // Accept either synthetic event or direct value
  if (incoming == null) return incoming;
  if (typeof incoming === "object" && "target" in incoming) {
    const val = incoming.target?.value;
    return val !== undefined ? val : incoming;
  }
  return incoming;
};

const mergeAnswerObjects = (existing = {}, patch = {}) => {
  // keep files, location, signature if not overwritten
  return {
    files: patch.files ?? existing.files ?? [],
    location: patch.location ?? existing.location ?? null,
    signature: patch.signature ?? existing.signature ?? null,
    answer: patch.answer !== undefined ? patch.answer : existing.answer,
  };
};

const ReportView = ({ id }) => {
  const router = useRouter();

  const { user } = useAuth();

  // Get the date parameter from URL (for submitting reports for previous dates)
  const [selectedDate, setSelectedDate] = useState(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const dateParam = urlParams.get("date");
      return dateParam ? new Date(dateParam) : new Date();
    }
    return new Date();
  });

  const [existingResponse, setExistingResponse] = useState(null);
  const [responses, setResponses] = useState({}); // map questionId -> { answer, files, location, signature }
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // State for question scores and remarks (for reporting managers)
  const [questionScores, setQuestionScores] = useState({}); // questionId -> { score, remarks }
  const [isSavingScores, setIsSavingScores] = useState(false);

  // State for remarks history visibility
  const [showRemarksHistory, setShowRemarksHistory] = useState({}); // questionId -> boolean

  const debounceRef = useRef(null);

  const isMountedRef = useRef(true);

  const { data, templateLoading, error } = useReportResponse(id);
  const [template, setTemplate] = useState({});
  const [assignment, setAssignment] = useState(null);

  const handleReviewed = async () => {
    try {
      await apiClient.put(`report-responses/ViewedBy/${id}`);
    } catch (error) {
      console.error("Pause error:", error);
      // toast.error("Something went wrong while viewing");
    }
  };

  useEffect(() => {
    if (data) {
      if (
        data.status !== "reviewed" &&
        data.reportingTo.some(
          (u) => u.userId === user.id || u.userId?._id === user.id
        )
      ) {
        handleReviewed();
      }
      setTemplate(data?.templateId);
      setAssignment(data?.assignmentId);
      // Load existing comments from comments or create empty array
      if (data?.comments) {
        try {
          const parsedComments =
            typeof data.comments === "string"
              ? JSON.parse(data.comments)
              : data.comments;
          setComments(Array.isArray(parsedComments) ? parsedComments : []);
        } catch (e) {
          setComments([]);
        }
      }
    }
  }, [data]);

  const groupedQuestions = useMemo(() => {
    if (!template?.questions) return [];
    const groups = [];
    let current = { title: "", items: [] };
    template.questions.forEach((q) => {
      const sec = (q.section || "").trim();
      if (sec !== current.title) {
        if (current.items.length) groups.push(current);
        current = { title: sec, items: [] };
      }
      current.items.push(q);
    });
    if (current.items.length) groups.push(current);
    return groups;
  }, [template]);

  // Global question numbering map
  const questionIndexMap = useMemo(() => {
    const map = {};
    if (template?.questions) {
      template.questions.forEach((q, idx) => {
        map[q._id] = idx + 1;
      });
    }
    return map;
  }, [template]);

  // Progress calculation
  const totalQuestions = template?.questions?.length || 0;
  const answeredCount = useMemo(() => {
    if (!template?.questions?.length) return 0;
    return template.questions.filter((q) => {
      const ansObj = responses[q._id];
      const ans = ansObj?.answer;
      if (Array.isArray(ans)) return ans.length > 0;
      return ans !== undefined && ans !== null && ans.toString().trim() !== "";
    }).length;
  }, [template, responses]);

  const progress = useMemo(() => {
    if (!totalQuestions) return 0;
    return Math.round((answeredCount / totalQuestions) * 100);
  }, [answeredCount, totalQuestions]);

  // Load existing response
  useEffect(() => {
    isMountedRef.current = true;
    const loadExistingResponse = async () => {
      if (!id) return;

      try {
        if (data) {
          setExistingResponse(data);
          const populatedResponses = {};
          (data.answers || []).forEach((answer) => {
            populatedResponses[answer.questionId] = {
              answer: answer.answer,
              files: answer.files || [],
              location: answer.location || null,
              signature: answer.signature || null,
            };
          });
          setResponses(populatedResponses);

          // Initialize question scores from existing response
          if (data.questionScores) {
            setQuestionScores(data.questionScores);
          }
        }
      } catch (error) {
        console.error("Error loading existing response:", error);
        toast.error("Failed to load existing response");
      }
    };

    loadExistingResponse();

    return () => {
      isMountedRef.current = false;
    };
  }, [data, id]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const isSubmitted =
    !!existingResponse?.status && existingResponse.status === "submitted";

  // Check if current user is in reportingTo array
  const isReportingManager = useMemo(() => {
    if (!existingResponse?.reportingTo || !user?.id) return false;
    return existingResponse.reportingTo.some(
      (rt) => rt.userId === user.id || rt.userId?._id === user.id
    );
  }, [existingResponse, user]);

  // Automatically calculate scores for percentage questions based on target
  useEffect(() => {
    if (!data?.answers || !Array.isArray(data.answers)) return;

    const autoCalculatedScores = {};

    data.answers.forEach((answer) => {
      if (answer.questionType === "percentage" && answer.target !== undefined) {
        if (
          answer.answer !== undefined &&
          answer.answer !== null &&
          answer.answer !== ""
        ) {
          const achievedPercentage = parseFloat(answer.answer);
          const targetPercentage = parseFloat(answer.target);
          const questionMarks = parseFloat(answer.marks) || 100; // Get the weighted marks for this question

          // Calculate score as percentage of target achieved, then apply to question marks
          let calculatedScore = 0;
          if (targetPercentage > 0) {
            let achievementRatio = Math.min(
              achievedPercentage / targetPercentage,
              1 // Cap at 100% achievement
            );
            achievementRatio = Math.max(achievementRatio, 0); // Don't allow negative ratios

            // Apply the achievement ratio to the question's marks
            calculatedScore = achievementRatio * questionMarks;
            calculatedScore = Math.round(calculatedScore * 100) / 100; // Round to 2 decimal places
          }
          autoCalculatedScores[answer.questionId] = {
            score: calculatedScore,
            remarks: `Auto-calculated: ${achievedPercentage}% achieved out of ${targetPercentage}% target (${calculatedScore}/${questionMarks} marks)`,
          };
        }
      }
    });

    // Only update if there are auto-calculated scores and they're different from current scores
    if (Object.keys(autoCalculatedScores).length > 0) {
      setQuestionScores((prevScores) => {
        const updatedScores = { ...prevScores };
        let hasChanges = false;

        Object.entries(autoCalculatedScores).forEach(
          ([questionId, autoScore]) => {
            // Only auto-set if there's no existing manual score or if the score is different
            if (
              !prevScores[questionId] ||
              prevScores[questionId].score !== autoScore.score
            ) {
              updatedScores[questionId] = {
                ...prevScores[questionId],
                ...autoScore,
              };
              hasChanges = true;
            }
          }
        );

        return hasChanges ? updatedScores : prevScores;
      });
    }
  }, [data?.answers]);

  // Handle comment submission
  const handleSubmitComment = async () => {
    if (!newComment.trim() || !user) return;

    setIsSubmittingComment(true);
    try {
      const response = await fetch(`/api/report-responses/comment/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comment: newComment.trim() }),
      });

      const result = await response.json();

      if (!response.ok)
        throw new Error(result.error || "Failed to add comment");

      setComments([...comments, result.comment]);
      setNewComment("");
      toast.success("Comment added successfully");
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error(error.message || "Failed to add comment");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  // Handle score change for a question
  const handleScoreChange = useCallback((questionId, score) => {
    setQuestionScores((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        score: score,
      },
    }));
  }, []);

  // Handle remarks change for a question
  const handleRemarksChange = useCallback((questionId, remarks) => {
    setQuestionScores((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        remarks: remarks,
      },
    }));
  }, []);

  // Calculate overall score statistics
  const overallScoreStats = useMemo(() => {
    if (
      !data?.answers ||
      !Array.isArray(data.answers) ||
      Object.keys(questionScores).length === 0
    ) {
      return {
        totalScore: 0,
        maxPossibleScore: 0,
        averageScore: 0,
        scoredQuestions: 0,
        totalQuestions: 0,
        percentage: 0,
      };
    }

    let totalScore = 0;
    let maxPossibleScore = 0;
    let scoredQuestions = 0;

    data.answers.forEach((answer) => {
      const questionScore = questionScores[answer.questionId];
      if (
        questionScore &&
        questionScore.score !== undefined &&
        questionScore.score !== null
      ) {
        totalScore += parseFloat(questionScore.score) || 0;
        scoredQuestions++;
        // Use answer marks if available, otherwise default to 100
        maxPossibleScore += parseFloat(answer.marks) || 100;
      }
    });

    const averageScore = scoredQuestions > 0 ? totalScore / scoredQuestions : 0;
    const percentage =
      maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;

    return {
      totalScore: Math.round(totalScore * 100) / 100,
      maxPossibleScore: Math.round(maxPossibleScore * 100) / 100,
      averageScore: Math.round(averageScore * 100) / 100,
      scoredQuestions,
      totalQuestions: data.answers.length,
      percentage: Math.round(percentage * 100) / 100,
    };
  }, [questionScores, data?.answers]);

  // Save scores and remarks
  const handleSaveScores = useCallback(async () => {
    if (!isReportingManager || !id) return;

    setIsSavingScores(true);
    try {
      const response = await fetch(`/api/report-responses/scores/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionScores,
          managerId: user?.id,
        }),
      });

      const result = await response.json();

      if (!response.ok)
        throw new Error(result.error || "Failed to save scores");

      toast.success("Scores and remarks saved successfully");

      // Update existing response with new scores
      setExistingResponse((prev) => ({
        ...prev,
        questionScores: {
          ...prev?.questionScores,
          ...questionScores,
        },
      }));
    } catch (error) {
      console.error("Error saving scores:", error);
      toast.error(error.message || "Failed to save scores");
    } finally {
      setIsSavingScores(false);
    }
  }, [questionScores, isReportingManager, id, user]);

  // Handle sending individual remark for a specific question
  const handleSendIndividualRemark = useCallback(
    async (questionId) => {
      if (!isReportingManager || !id) return;

      const remarkData = questionScores[questionId];
      if (!remarkData?.remarks?.trim()) {
        toast.error("Please enter a remark before sending");
        return;
      }

      try {
        const response = await fetch(`/api/report-responses/remarks/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId,
            remark: remarkData.remarks.trim(),
            score: remarkData.score || null,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to send remark");
        }

        toast.success("Remark sent successfully");

        // Refresh the existing response to get updated remarks history
        try {
          const refreshResponse = await fetch(`/api/report-responses/${id}`);
          const refreshedData = await refreshResponse.json();
          if (refreshResponse.ok && refreshedData.success) {
            // API may return payload as `result` or `data` depending on route
            const payload =
              refreshedData.result || refreshedData.data || refreshedData;
            setExistingResponse(payload);

            // Keep remarks history visible for this question if it was visible
            if (showRemarksHistory[questionId]) {
              setShowRemarksHistory((prev) => ({
                ...prev,
                [questionId]: true,
              }));
            }
          }
        } catch (refreshError) {
          console.error("Error refreshing data:", refreshError);
        }

        // Optionally clear the remark after sending
        setQuestionScores((prev) => ({
          ...prev,
          [questionId]: {
            ...prev[questionId],
            remarks: "",
          },
        }));
      } catch (error) {
        console.error("Error sending remark:", error);
        toast.error(error.message || "Failed to send remark");
      }
    },
    [questionScores, isReportingManager, id]
  );

  // Handle creating a task for a specific question
  const handleCreateTask = useCallback(
    async (questionId, question) => {
      if (!isReportingManager || !id) return;

      try {
        // Get the current answer and remark for context
        const answerData = responses[questionId];
        const remarkData = questionScores[questionId];

        // Prepare task data using the existing Task model fields
        const taskData = {
          taskName: `Follow-up: ${question.title}`,
          description: `Task created from report question: "${
            question.title
          }"\n\nEmployee Answer: ${
            answerData?.answer || "No answer provided"
          }\n\nManager Remarks: ${remarkData?.remarks || "No remarks"}`,
          priority: "medium",
          status: "not_started",
          assignedTo: existingResponse?.respondentId,
          assignedBy: user?.id,
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          tags: ["report-followup"],
          relatedReport: {
            responseId: id,
            questionId: questionId,
            questionTitle: question.title,
            templateId: template?._id,
          },
          companyId: user?.companyId,
        };

        // API call to create task
        const response = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(taskData),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to create task");
        }

        const createdTask = result.task || result;
        console.log("createdTask", createdTask);
        // If there's a remark for this question, update it to link with the created task
        if (remarkData?.remarks?.trim()) {
          try {
            // Show remarks history immediately when creating task
            setShowRemarksHistory((prev) => ({
              ...prev,
              [questionId]: true,
            }));

            const remarkResponse = await fetch(
              `/api/report-responses/remarks/${id}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  questionId,
                  remark: `Task created with remarks: ${remarkData.remarks.trim()}`,
                  score: remarkData.score || null,
                  taskId: createdTask._id,
                  taskStatus: "pending",
                }),
              }
            );

            if (remarkResponse.ok) {
              // Refresh the existing response to get updated remarks history
              const refreshResponse = await fetch(
                `/api/report-responses/${id}`
              );
              const refreshedData = await refreshResponse.json();
              if (refreshResponse.ok) {
                const payload =
                  refreshedData.result || refreshedData.data || refreshedData;
                setExistingResponse(payload);

                // Keep remarks history visible for this question after refresh
                setShowRemarksHistory((prev) => ({
                  ...prev,
                  [questionId]: true,
                }));
              }
            }
          } catch (remarkError) {
            console.error("Error linking task to remark:", remarkError);
            // Don't fail the whole operation if remark linking fails
          }
        }

        toast.success("Task created successfully");
      } catch (error) {
        console.error("Error creating task:", error);
        toast.error(error.message || "Failed to create task");
      }
    },
    [
      questionScores,
      responses,
      isReportingManager,
      id,
      user,
      existingResponse,
      template,
    ]
  );

  // Get remarks history for a specific question from existing data
  const getRemarksHistory = useCallback(
    (questionId) => {
      if (!existingResponse?.answers) return [];

      const answer = existingResponse.answers.find(
        (ans) => ans.questionId === questionId
      );

      const history = answer?.remarksHistory || [];

      // Sort by assessedAt date (newest first) and ensure latest remarks are shown first
      return history.sort((a, b) => {
        // First prioritize by isLatest flag
        if (a.isLatest && !b.isLatest) return -1;
        if (!a.isLatest && b.isLatest) return 1;

        // Then sort by date (newest first)
        return new Date(b.assessedAt) - new Date(a.assessedAt);
      });
    },
    [existingResponse]
  );

  // Handle toggling remarks history visibility
  const toggleRemarksHistory = useCallback((questionId) => {
    setShowRemarksHistory((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  }, []);

  // Render helpers for inputs
  const renderQuestionInput = (question) => {
    const qid = question._id;
    const valueObj = responses[qid] ?? {};
    const currentValue = valueObj.answer ?? "";
    const isDisabled = isSubmitted;

    if (["text", "short_text", "shorttext", "short"].includes(question.type)) {
      return (
        <div className="space-y-1">
          <div className="p-3 bg-gray-50 rounded text-gray-800">
            {String(currentValue || "—")}
          </div>
          {question.validation?.maxLength && (
            <div className="text-xs text-gray-500 text-right">
              {currentValue.length}/{question.validation.maxLength} characters
            </div>
          )}
        </div>
      );
    }

    if (
      ["textarea", "long_text", "longtext", "paragraph"].includes(question.type)
    ) {
      return (
        <div className="space-y-1">
          <div className="p-3 bg-gray-50 rounded text-gray-800 whitespace-pre-wrap">
            {String(currentValue || "—")}
          </div>
          {question.validation?.maxLength && (
            <div className="text-xs text-gray-500 text-right">
              {currentValue.length}/{question.validation.maxLength} characters
            </div>
          )}
        </div>
      );
    }

    if (["select", "dropdown"].includes(question.type)) {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {question.options?.find((o) => o.value === currentValue)?.label ||
            String(currentValue || "—")}
        </div>
      );
    }

    if (question.type === "multiselect") {
      const selectedCount = Array.isArray(currentValue)
        ? currentValue.length
        : 0;
      const minSelections = question.validation?.minSelections;
      const maxSelections = question.validation?.maxSelections;

      return (
        <div className="space-y-2">
          <div className="p-3 bg-gray-50 rounded text-gray-800">
            {(Array.isArray(currentValue) ? currentValue : [])
              .map(
                (v) => question.options?.find((o) => o.value === v)?.label || v
              )
              .join(", ") || "—"}
          </div>
          {(minSelections || maxSelections) && (
            <div className="text-xs text-gray-500">
              Selected: {selectedCount}
              {minSelections && ` (min: ${minSelections})`}
              {maxSelections && ` (max: ${maxSelections})`}
            </div>
          )}
        </div>
      );
    }

    if (question.type === "radio") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {question.options?.find((o) => o.value === currentValue)?.label ||
            String(currentValue || "—")}
        </div>
      );
    }

    if (question.type === "checkbox") {
      const selectedCount = Array.isArray(currentValue)
        ? currentValue.length
        : 0;
      const minSelections = question.validation?.minSelections;
      const maxSelections = question.validation?.maxSelections;

      return (
        <div className="space-y-2">
          <div className="p-3 bg-gray-50 rounded text-gray-800">
            {(Array.isArray(currentValue) ? currentValue : [])
              .map(
                (v) => question.options?.find((o) => o.value === v)?.label || v
              )
              .join(", ") || "—"}
          </div>
          {(minSelections || maxSelections) && (
            <div className="text-xs text-gray-500">
              Selected: {selectedCount}
              {minSelections && ` (min: ${minSelections})`}
              {maxSelections && ` (max: ${maxSelections})`}
            </div>
          )}
        </div>
      );
    }

    if (question.type === "rating") {
      const scale =
        question.validation?.ratingScale || question.defaultScale || 5;
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue ? `${currentValue}/${scale}` : "—"}
        </div>
      );
    }

    if (question.type === "number") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue !== "" ? currentValue : "—"}
        </div>
      );
    }

    if (question.type === "percentage") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue !== "" ? `${currentValue}%` : "—"}
        </div>
      );
    }

    if (question.type === "date") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue ? new Date(currentValue).toLocaleDateString() : "—"}
        </div>
      );
    }

    if (question.type === "time") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue || "—"}
        </div>
      );
    }

    if (question.type === "datetime") {
      return (
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {currentValue ? new Date(currentValue).toLocaleString() : "—"}
        </div>
      );
    }

    if (question.type === "file") {
      return (
        <div className="space-y-2">
          <div className="space-y-2">
            {(valueObj.files || []).length === 0 ? (
              <div className="p-3 bg-gray-50 rounded text-gray-500">
                No files uploaded
              </div>
            ) : (
              <ul className="space-y-1">
                {(valueObj.files || []).map((f, idx) => (
                  <li key={idx} className="text-sm">
                    <a
                      href={f.url || f.path}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline">
                      {f.name || `File ${idx + 1}`}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* File constraints info */}
          <div className="text-xs text-gray-500 space-y-1">
            <p>
              {question.validation?.allowedFileTypes?.length
                ? `Allowed types: ${question.validation.allowedFileTypes.join(
                    ", "
                  )}`
                : "All file types allowed"}
            </p>
            {question.validation?.maxFileSize && (
              <p>Max size: {question.validation.maxFileSize}MB per file</p>
            )}
            {question.validation?.allowMultiple ? (
              <p>Multiple files allowed</p>
            ) : (
              <p>Single file only</p>
            )}
          </div>
        </div>
      );
    }

    if (question.type === "signature") {
      return (
        <div className="space-y-2">
          <div className="p-3 bg-gray-50 rounded text-gray-800">
            {valueObj.signature ? "✓ Signature captured" : "—"}
          </div>
        </div>
      );
    }

    if (question.type === "location") {
      return (
        <div className="space-y-2">
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            {valueObj.location ? (
              <>
                <p>📍 Location captured</p>
                <p>Lat: {valueObj.location.latitude?.toFixed(6)}</p>
                <p>Lng: {valueObj.location.longitude?.toFixed(6)}</p>
                {valueObj.location.accuracy && (
                  <p>Accuracy: {Math.round(valueObj.location.accuracy)}m</p>
                )}
              </>
            ) : (
              <p>No location captured</p>
            )}
          </div>
        </div>
      );
    }

    // fallback: read-only display for unknown types
    return (
      <div className="space-y-2">
        <div className="p-3 bg-gray-50 rounded text-gray-800">
          {String(currentValue || "—")}
        </div>
        <p className="text-xs text-amber-600">
          ⚠️ Question type "{question.type}" - showing read-only value
        </p>
      </div>
    );
  };

  // Simple loading skeleton
  if (templateLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ListLayout
      title={
        <div className="flex flex-col">
          <span>{template?.reportName || "Respond to Report"}</span>
          {selectedDate.toDateString() !== new Date().toDateString() && (
            <span className="text-sm text-orange-600 font-normal">
              Submitting for:{" "}
              {selectedDate.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          )}
        </div>
      }
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={<div />}>
      {/* Date Information Card - Show when submitting for previous date */}
      {selectedDate.toDateString() !== new Date().toDateString() && (
        <div className="max-w-4xl mx-auto px-6 py-2">
          <Card className="bg-orange-50 border border-orange-200">
            <CardBody className="p-4">
              <div className="flex items-center gap-2">
                <Calendar className="text-orange-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-orange-800">
                    Submitting for Previous Date
                  </p>
                  <p className="text-xs text-orange-600">
                    This report will be recorded as submitted on{" "}
                    {selectedDate.toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Form Questions Section */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Questions */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8">
              {template && groupedQuestions.length > 0 && (
                <Card className="shadow-xl">
                  <CardBody className="p-6 sm:p-8">
                    <div className="space-y-6">
                      <div>
                        <h2 className="text-2xl font-bold mb-1 text-gray-900">
                          Questions
                        </h2>

                        <Divider className="mt-4" />
                      </div>

                      {/* Question Groups */}
                      {groupedQuestions.map((group, gIdx) => (
                        <div key={`group_${gIdx}`} className="space-y-2">
                          {(group.title || gIdx > 0) && (
                            <div className="flex items-center pt-2">
                              <h3 className="text-xl font-bold text-gray-800 border-primary pl-3">
                                {group.title || "General Questions"}
                              </h3>
                              <Divider className="flex-1 ml-4" />
                            </div>
                          )}

                          <Card className=" shadow-md">
                            <div className="">
                              {group.items.map((question) => {
                                const qIndex = questionIndexMap[question._id];
                                const isAnswered =
                                  !!responses[question._id]?.answer;

                                return (
                                  <div
                                    key={question._id}
                                    id={`q_${question._id}`}
                                    className={` ${
                                      isAnswered
                                        ? "pl-0 relative before:absolute before:left-0 before:top-0 before:w-1 before:h-full "
                                        : ""
                                    }`}
                                    aria-labelledby={`label_${question._id}`}>
                                    <div className="space-y-4 px-4">
                                      <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1">
                                          <h4
                                            id={`label_${question._id}`}
                                            className="font-semibold text-gray-900 text-lg">
                                            <span className="text-primary mr-2">
                                              {qIndex}.
                                            </span>
                                            {question.title}
                                          </h4>
                                          {question.description && (
                                            <p className="text-sm text-gray-500 mt-1">
                                              {question.description}
                                            </p>
                                          )}
                                        </div>
                                        {/* Render the input for this question */}
                                        {renderQuestionInput(question)}
                                      </div>

                                      {/* Optional: Help text */}
                                      {question.helpText && (
                                        <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded mt-2 border border-gray-100">
                                          {question.helpText}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </CardBody>
                </Card>
              )}

              {/* Already submitted message */}
              {isSubmitted && (
                <Card className="border-t-4 border-success-500 bg-success-50 shadow-lg">
                  <CardBody className="p-6 flex flex-row items-center gap-4">
                    <CheckCircle
                      size={36}
                      className="text-success-600 flex-shrink-0"
                    />
                    <div>
                      <h3 className="text-lg font-semibold text-success-800">
                        Report Submitted Successfully!
                      </h3>
                      <p className="text-success-700 text-sm">
                        Thank you. This report was submitted on{" "}
                        {existingResponse?.submittedAt
                          ? new Date(
                              existingResponse.submittedAt
                            ).toLocaleString()
                          : "—"}
                        .
                      </p>
                    </div>
                  </CardBody>
                </Card>
              )}
            </motion.div>
          </div>

          {/* Right Sidebar - Stats and Comments Section */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Report Statistics Card */}
              <Card className="shadow-xl">
                <CardBody className="p-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center gap-2 pb-4 border-b">
                      <ListChecks className="text-primary" size={20} />
                      <h3 className="text-lg font-bold text-gray-900">
                        Report Statistics
                      </h3>
                    </div>

                    {/* Stats Grid */}
                    <div className="space-y-4">
                      {/* Submission Info */}
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="text-sm font-semibold text-blue-800 mb-3">
                          Submission Details
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Status:</span>
                            <Chip
                              size="sm"
                              color={
                                existingResponse?.status === "approved"
                                  ? "success"
                                  : existingResponse?.status === "rejected"
                                  ? "danger"
                                  : existingResponse?.status === "reviewed"
                                  ? "primary"
                                  : existingResponse?.status === "submitted"
                                  ? "warning"
                                  : "default"
                              }
                              variant="flat">
                              {existingResponse?.status || "Draft"}
                            </Chip>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Progress:</span>
                            <span className="font-medium">{progress}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Questions:</span>
                            <span className="font-medium">
                              {answeredCount}/{totalQuestions}
                            </span>
                          </div>
                          {existingResponse?.submittedAt && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Submitted:</span>
                              <span className="font-medium text-xs">
                                {new Date(
                                  existingResponse.submittedAt
                                ).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Comments Card */}
              <Card className="shadow-xl">
                <CardBody className="p-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center gap-2 pb-4 border-b">
                      <MessageSquare className="text-primary" size={20} />
                      <h3 className="text-lg font-bold text-gray-900">
                        Comments
                      </h3>
                      <Chip size="sm" variant="flat" color="primary">
                        {comments.length}
                      </Chip>
                    </div>

                    {/* Reporting To List */}
                    {assignment?.reportingTo &&
                      assignment.reportingTo.length > 0 && (
                        <div className="bg-blue-50 rounded-lg p-3">
                          <p className="text-xs font-semibold text-blue-800 mb-2">
                            Reporting To:
                          </p>
                          <div className="space-y-2">
                            {assignment.reportingTo.map((manager, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 text-sm">
                                <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">
                                  {manager.firstName?.charAt(0) || "?"}
                                </div>
                                <span className="text-gray-700">
                                  {manager.firstName} {manager.lastName || ""}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Comments List */}
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {comments.length === 0 ? (
                        <div className="text-center py-8">
                          <MessageSquare
                            className="mx-auto text-gray-300 mb-2"
                            size={32}
                          />
                          <p className="text-sm text-gray-500">
                            No comments yet
                          </p>
                        </div>
                      ) : (
                        comments.map((comment, idx) => (
                          <div
                            key={idx}
                            className="bg-gray-50 rounded-lg p-3 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold">
                                  {comment.userName?.charAt(0) || "U"}
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-gray-900">
                                    {comment.userName || "Unknown User"}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {new Date(comment.timestamp).toLocaleString(
                                      "en-US",
                                      {
                                        month: "short",
                                        day: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      }
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <p className="text-sm text-gray-700 pl-10">
                              {comment.comment}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Add Comment Form - Only for reporting managers */}
                    {isReportingManager && (
                      <div className="space-y-2 pt-4 border-t">
                        <Textarea
                          placeholder="Add a comment..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          minRows={3}
                          maxRows={6}
                          className="w-full"
                        />
                        <Button
                          color="primary"
                          size="sm"
                          onPress={handleSubmitComment}
                          isDisabled={!newComment.trim() || isSubmittingComment}
                          isLoading={isSubmittingComment}
                          startContent={<Send size={16} />}
                          className="w-full">
                          Add Comment
                        </Button>
                      </div>
                    )}

                    {/* Info for non-managers */}
                    {!isReportingManager && isSubmitted && (
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-gray-600">
                          Only reporting managers can add comments
                        </p>
                      </div>
                    )}
                  </div>
                </CardBody>
              </Card>

              {/* Save Scores Card - Only for reporting managers */}
              {isReportingManager && (
                <Card className="shadow-xl border-2 border-blue-200">
                  <CardBody className="p-6">
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-center gap-2 pb-4 border-b">
                        <Star className="text-blue-600" size={20} />
                        <h3 className="text-lg font-bold text-gray-900">
                          Assessment Summary
                        </h3>
                      </div>

                      {/* Overall Score Display */}
                      {overallScoreStats.scoredQuestions > 0 && (
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
                          <h4 className="font-semibold text-gray-900 mb-3">
                            Weighted Scoring Summary
                          </h4>

                          <div className="grid grid-cols-2 gap-4 mb-4">
                            {/* Weighted Score Achievement */}
                            <div className="text-center bg-white rounded-lg p-3 border">
                              <div className="text-3xl font-bold text-blue-600">
                                {overallScoreStats.totalScore}/
                                {overallScoreStats.maxPossibleScore}
                              </div>
                              <div className="text-xs text-gray-600">
                                Weighted Score Achieved
                              </div>
                            </div>

                            {/* Overall Performance */}
                            <div className="text-center bg-white rounded-lg p-3 border">
                              <div className="text-3xl font-bold text-purple-600">
                                {overallScoreStats.percentage}%
                              </div>
                              <div className="text-xs text-gray-600">
                                Overall Performance
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            {/* Questions Statistics */}
                            <div className="text-center">
                              <div className="text-xl font-bold text-green-600">
                                {overallScoreStats.scoredQuestions}/
                                {overallScoreStats.totalQuestions}
                              </div>
                              <div className="text-xs text-gray-600">
                                Questions Assessed
                              </div>
                            </div>

                            {/* Average per Question */}
                            <div className="text-center">
                              <div className="text-xl font-bold text-indigo-600">
                                {overallScoreStats.averageScore}
                              </div>
                              <div className="text-xs text-gray-600">
                                Avg Score per Question
                              </div>
                            </div>
                          </div>

                          {/* Assessment Progress */}
                          <div className="mt-4 bg-white rounded-lg p-3 border">
                            <div className="flex justify-between text-sm text-gray-600 mb-2">
                              <span className="font-medium">
                                Assessment Progress
                              </span>
                              <span className="font-semibold">
                                {overallScoreStats.scoredQuestions} of{" "}
                                {overallScoreStats.totalQuestions} questions
                                scored
                              </span>
                            </div>
                            <Progress
                              value={
                                (overallScoreStats.scoredQuestions /
                                  overallScoreStats.totalQuestions) *
                                100
                              }
                              color="primary"
                              size="sm"
                            />
                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                              <span>
                                Weighted marks applied per question importance
                              </span>
                              <span>
                                {Math.round(
                                  (overallScoreStats.scoredQuestions /
                                    overallScoreStats.totalQuestions) *
                                    100
                                )}
                                % complete
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Individual Question Scores Summary */}
                      {Object.keys(questionScores).length > 0 && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3">
                            Individual Question Scores
                          </h4>
                          <div className="space-y-2 max-h-60 overflow-y-auto">
                            {data?.answers?.map((answer, index) => {
                              const score = questionScores[answer.questionId];
                              if (!score || score.score === undefined)
                                return null;

                              return (
                                <div
                                  key={answer.questionId}
                                  className="flex justify-between items-center py-2 px-3 bg-white rounded border">
                                  <div className="flex-1">
                                    <div className="text-sm font-medium text-gray-700 truncate">
                                      Q{index + 1}: {answer.questionTitle}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {answer.questionType === "percentage" &&
                                        answer.target && (
                                          <span>
                                            Target: {answer.target}% |{" "}
                                          </span>
                                        )}
                                      Max: {answer.marks || 100}
                                    </div>
                                  </div>
                                  <div className="text-right ml-4">
                                    <div className="font-bold text-blue-600">
                                      {score.score}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {(
                                        (score.score / (answer.marks || 100)) *
                                        100
                                      ).toFixed(1)}
                                      %
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Save Scores Button */}
                      <Button
                        color="primary"
                        size="lg"
                        onPress={handleSaveScores}
                        isDisabled={
                          !Object.keys(questionScores).length || isSavingScores
                        }
                        isLoading={isSavingScores}
                        startContent={<Save size={20} />}
                        className="w-full">
                        {isSavingScores ? "Saving..." : "Save Scores & Remarks"}
                      </Button>

                      {/* Info */}
                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs text-blue-800">
                          Save your scores and remarks for all questions.
                          Changes are saved automatically when you click this
                          button.
                        </p>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating action bar (desktop/mobile friendly) */}
    </ListLayout>
  );
};

export default ReportView;
