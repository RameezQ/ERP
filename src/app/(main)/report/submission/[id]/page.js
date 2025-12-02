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
import { useReportResponses } from "@/hooks/useReportResponses";
import { ListLayout } from "@/components/layouts";
import { FileUpload, PrimaryButton, SecButton } from "@/components/ui";
import { useReportAssignment } from "@/hooks/useReportAssignments";

const DEBOUNCE_MS = 2000; // Increased to 2 seconds for better typing experience

// Validation indicator component
const ValidationIndicator = ({ question, currentValue, valueObj }) => {
  const validationMessages = [];

  // Text length validation
  if (
    (question.type === "text" || question.type === "textarea") &&
    currentValue
  ) {
    const minLength = question.validation?.minLength;
    const maxLength = question.validation?.maxLength;

    if (minLength && currentValue.length < minLength) {
      validationMessages.push(`Minimum ${minLength} characters required`);
    }
  }

  // Multi-selection validation
  if (
    (question.type === "multiselect" || question.type === "checkbox") &&
    Array.isArray(currentValue)
  ) {
    const minSelections = question.validation?.minSelections;

    if (minSelections && currentValue.length < minSelections) {
      validationMessages.push(`Select at least ${minSelections} option(s)`);
    }
  }

  // Number validation
  if (question.type === "number" && currentValue) {
    const numValue = parseFloat(currentValue);
    const min = question.validation?.min;
    const max = question.validation?.max;

    if (min !== undefined && numValue < min) {
      validationMessages.push(`Value must be at least ${min}`);
    }
    if (max !== undefined && numValue > max) {
      validationMessages.push(`Value must not exceed ${max}`);
    }
  }

  // Percentage validation
  if (question.type === "percentage" && currentValue) {
    const numValue = parseFloat(currentValue);
    const min = question.validation?.min || 0;
    const max = question.validation?.max || 100;

    if (numValue < min) {
      validationMessages.push(`Percentage must be at least ${min}%`);
    }
    if (numValue > max) {
      validationMessages.push(`Percentage must not exceed ${max}%`);
    }
    if (question.validation?.allowDecimals === false && numValue % 1 !== 0) {
      validationMessages.push(`Only whole numbers allowed`);
    }
  }

  if (validationMessages.length === 0) return null;

  return (
    <div className="text-xs text-amber-600 mt-1 space-y-1">
      {validationMessages.map((msg, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <AlertCircle size={12} />
          {msg}
        </div>
      ))}
    </div>
  );
};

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
  // keep files, location, signature, marks, target if not overwritten
  return {
    files: patch.files ?? existing.files ?? [],
    location: patch.location ?? existing.location ?? null,
    signature: patch.signature ?? existing.signature ?? null,
    answer: patch.answer !== undefined ? patch.answer : existing.answer,
    marks: patch.marks !== undefined ? patch.marks : existing.marks,
    target: patch.target !== undefined ? patch.target : existing.target,
  };
};

const RespondPage = () => {
  const router = useRouter();
  const { id } = useParams();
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState("saved"); // 'unsaved' | 'saved' | 'error'
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState(false);
  const debounceRef = useRef(null);
  const pendingAutoSaveRef = useRef(null); // last questionId/value waiting to be saved
  const isMountedRef = useRef(true);
  const responsesRef = useRef({}); // Store current responses for auto-save

  const { data, templateLoading, error } = useReportAssignment(id);
  const [template, setTemplate] = useState({});

  useEffect(() => {
    if (data) {
      setTemplate(data?.reportTemplate);
    }
  }, [data]);
  const {
    createResponse,
    updateResponse,
    getByTemplateAndUser,
    isLoading: responseLoading,
  } = useReportResponses();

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
    setIsInitialLoadComplete(false); // Reset load completion flag

    const loadExistingResponse = async () => {
      if (!template?._id || !user?.id) return;

      try {
        const existingData = await getByTemplateAndUser(
          id,
          selectedDate,
          user.id,
          template._id
        );
        console.log("Existing response found:", existingData);
        if (existingData) {
          setExistingResponse(existingData);
          const populatedResponses = {};
          (existingData.answers || []).forEach((answer) => {
            populatedResponses[answer.questionId] = {
              answer: answer.answer,
              files: answer.files || [],
              location: answer.location || null,
              signature: answer.signature || null,
              marks: answer.marks || null,
              target: answer.target || null,
            };
          });
          setResponses(populatedResponses);
          responsesRef.current = populatedResponses; // Keep ref in sync
          console.log(
            "Loaded existing draft with",
            Object.keys(populatedResponses).length,
            "answers"
          );
        } else {
          console.log(
            "No existing response found for this assignment and date"
          );
        }
      } catch (error) {
        console.error("Error loading existing response:", error);
        toast.error("Failed to load existing response");
      } finally {
        // Mark initial load as complete regardless of success/failure
        setIsInitialLoadComplete(true);
      }
    };

    loadExistingResponse();

    return () => {
      isMountedRef.current = false;
    };
  }, [template, user?.id, id, selectedDate, getByTemplateAndUser]);

  // Create draft if none exists (used by autosave / first save)
  const createDraftIfNeeded = useCallback(
    async (initialAnswers = []) => {
      if (existingResponse) {
        console.log(
          "Draft already exists, using existing response:",
          existingResponse._id
        );
        return existingResponse;
      }
      if (!data?._id || !template?._id || !user?.id) {
        console.warn("Cannot create draft: missing required data");
        return null;
      }

      console.log(
        "Creating new draft for assignment:",
        data._id,
        "template:",
        template._id,
        "user:",
        user.id
      );
      try {
        const responseData = {
          assignmentId: data._id,
          templateId: template._id,
          userId: user.id,
          companyId: user.companyId,
          selectedDate,
          status: "draft",
          answers: Object.entries(responses).map(([questionId, value]) => {
            // Find the question template to get target and marks for percentage questions
            const questionTemplate = template.questions?.find(
              (q) => q._id === questionId
            );
            const answerObj = {
              questionId,
              ...value,
            };

            // For percentage questions, include target and marks from template if they exist
            if (questionTemplate?.type === "percentage") {
              if (questionTemplate.target !== undefined) {
                answerObj.target = questionTemplate.target;
              }
              if (questionTemplate.marks !== undefined) {
                answerObj.marks = questionTemplate.marks;
              }
            }

            return answerObj;
          }),
        };
        const newResponse = await createResponse(responseData);
        const saved = newResponse?.result || newResponse;
        // update local state optimistically
        setExistingResponse(saved);
        return saved;
      } catch (err) {
        console.error("Error creating draft:", err);
        toast.error("Failed to create draft for autosave");
        throw err;
      }
    },
    [
      existingResponse,
      data,
      template,
      user,
      selectedDate,
      responses,
      createResponse,
    ]
  );

  // Auto-save functionality with debouncing
  const scheduleAutoSave = useCallback(() => {
    // Don't auto-save if required data isn't loaded yet
    if (!data?._id || !template?._id || !user?.id) {
      console.warn("Skipping auto-save: required data not loaded yet");
      return;
    }

    // Don't auto-save if we're still loading existing responses or initial load not complete
    if (responseLoading || !isInitialLoadComplete) {
      console.warn(
        "Skipping auto-save: still loading existing responses or initial load not complete"
      );
      return;
    }

    // Clear any pending timers
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    // Mark as unsaved
    setAutoSaveStatus("unsaved");

    // Schedule auto-save after debounce period
    debounceRef.current = setTimeout(async () => {
      try {
        setAutoSaveStatus("saving");
        console.log(
          "Auto-save starting. Existing response:",
          existingResponse?._id
        );

        // Create draft if it doesn't exist yet
        let responseToUpdate = existingResponse;
        if (!responseToUpdate) {
          console.log("No existing response, creating draft...");
          responseToUpdate = await createDraftIfNeeded();
          if (!responseToUpdate) {
            // Failed to create draft
            console.error("Failed to create draft");
            setAutoSaveStatus("error");
            return;
          }
          console.log("Created new draft:", responseToUpdate._id);
        } else {
          console.log(
            "Using existing response for auto-save:",
            responseToUpdate._id
          );
        }

        // Prepare response data using current responses from ref
        const responseData = {
          assignmentId: data._id,
          templateId: template?._id,
          userId: user.id,
          selectedDate,
          companyId: user.companyId,
          answers: Object.entries(responsesRef.current).map(
            ([questionId, value]) => {
              const questionTemplate = template.questions?.find(
                (q) => q._id === questionId
              );
              const answerObj = {
                questionId,
                ...value,
              };

              // For percentage questions, include target and marks from template
              if (questionTemplate?.type === "percentage") {
                if (questionTemplate.target !== undefined) {
                  answerObj.target = questionTemplate.target;
                }
                if (questionTemplate.marks !== undefined) {
                  answerObj.marks = questionTemplate.marks;
                }
              }

              return answerObj;
            }
          ),
          status: "draft",
        };

        // Update the response
        if (responseToUpdate) {
          await updateResponse({
            id: responseToUpdate._id,
            data: responseData,
          });
        } else {
          const newResponse = await createResponse(responseData);
          const saved = newResponse?.result || newResponse;
          setExistingResponse(saved);
        }

        setAutoSaveStatus("saved");
      } catch (error) {
        console.error("Auto-save error:", error);
        setAutoSaveStatus("error");
      }
    }, DEBOUNCE_MS);
  }, [
    existingResponse,
    data,
    template,
    user,
    selectedDate,
    responseLoading,
    isInitialLoadComplete,
    createDraftIfNeeded,
    updateResponse,
    createResponse,
  ]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // General change handler (safe for different input shapes)
  const handleResponseChange = useCallback((questionId, incomingValue) => {
    const normalized = normalizeAnswerValue(incomingValue);

    setResponses((prev) => {
      const prevObj = prev[questionId] || {};
      const nextObj = mergeAnswerObjects(prevObj, { answer: normalized });
      const newResponses = {
        ...prev,
        [questionId]: nextObj,
      };
      // Update ref with latest responses
      responsesRef.current = newResponses;
      return newResponses;
    });

    // Mark as unsaved but don't save immediately (like Google Forms)
    setAutoSaveStatus("unsaved");
  }, []);

  // Handle blur events for auto-save on focus out
  const handleFieldBlur = useCallback(
    (questionId) => {
      // Only save if there are unsaved changes and field has value
      if (autoSaveStatus === "unsaved" && responsesRef.current[questionId]) {
        scheduleAutoSave();
      }
    },
    [autoSaveStatus, scheduleAutoSave]
  );

  // Programmatic scroll to question
  const scrollToQuestion = (questionId) => {
    if (typeof document === "undefined") return;
    const el = document.getElementById(`q_${questionId}`);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Save as draft (explicit)
  const handleSaveDraft = async () => {
    try {
      setIsSubmitting(true);
      // Enhanced validation with all validation rules
      const validationErrors = [];

      template?.questions?.forEach((question) => {
        const response = responses[question._id];
        const answer = response?.answer;
        const qNum =
          template.questions.findIndex((q) => q._id === question._id) + 1;

        // Check required fields
        if (question.required) {
          if (
            Array.isArray(answer)
              ? answer.length === 0
              : !answer || answer.toString().trim() === ""
          ) {
            validationErrors.push(
              `Question ${qNum}: Required field cannot be empty`
            );
            return;
          }
        }

        // Skip validation if field is empty and not required
        if (!answer && !question.required) return;

        // Text/Textarea length validation
        if (
          (question.type === "text" || question.type === "textarea") &&
          answer
        ) {
          const minLength = question.validation?.minLength;
          const maxLength = question.validation?.maxLength;

          if (minLength && answer.length < minLength) {
            validationErrors.push(
              `Question ${qNum}: Minimum ${minLength} characters required`
            );
          }
          if (maxLength && answer.length > maxLength) {
            validationErrors.push(
              `Question ${qNum}: Maximum ${maxLength} characters allowed`
            );
          }
        }

        // Number validation
        if (question.type === "number" && answer) {
          const numValue = parseFloat(answer);
          const min = question.validation?.min;
          const max = question.validation?.max;

          if (min !== undefined && numValue < min) {
            validationErrors.push(
              `Question ${qNum}: Value must be at least ${min}`
            );
          }
          if (max !== undefined && numValue > max) {
            validationErrors.push(
              `Question ${qNum}: Value must not exceed ${max}`
            );
          }
        }

        // Percentage validation
        if (question.type === "percentage" && answer) {
          const numValue = parseFloat(answer);
          const min = question.validation?.min || 0;
          const max = question.validation?.max || 100;

          if (numValue < min) {
            validationErrors.push(
              `Question ${qNum}: Percentage must be at least ${min}%`
            );
          }
          if (numValue > max) {
            validationErrors.push(
              `Question ${qNum}: Percentage must not exceed ${max}%`
            );
          }
          if (
            question.validation?.allowDecimals === false &&
            numValue % 1 !== 0
          ) {
            validationErrors.push(
              `Question ${qNum}: Only whole number percentages allowed`
            );
          }
        }

        // Multi-selection validation
        if (
          (question.type === "multiselect" || question.type === "checkbox") &&
          Array.isArray(answer)
        ) {
          const minSelections = question.validation?.minSelections;
          const maxSelections = question.validation?.maxSelections;

          if (minSelections && answer.length < minSelections) {
            validationErrors.push(
              `Question ${qNum}: Select at least ${minSelections} option(s)`
            );
          }
          if (maxSelections && answer.length > maxSelections) {
            validationErrors.push(
              `Question ${qNum}: Select no more than ${maxSelections} option(s)`
            );
          }
        }

        // Date validation
        if (
          (question.type === "date" || question.type === "datetime") &&
          answer
        ) {
          const answerDate = new Date(answer);
          const minDate = question.validation?.minDate
            ? new Date(question.validation.minDate)
            : null;
          const maxDate = question.validation?.maxDate
            ? new Date(question.validation.maxDate)
            : null;

          if (minDate && answerDate < minDate) {
            validationErrors.push(
              `Question ${qNum}: Date cannot be before ${minDate.toLocaleDateString()}`
            );
          }
          if (maxDate && answerDate > maxDate) {
            validationErrors.push(
              `Question ${qNum}: Date cannot be after ${maxDate.toLocaleDateString()}`
            );
          }
        }
      });

      if (validationErrors.length > 0) {
        toast.error("Please fix validation errors", {
          description: validationErrors[0], // Show first error
        });

        // Find the first question with error and scroll to it
        const firstErrorQuestion = template.questions.find((q, idx) =>
          validationErrors.some((err) => err.includes(`Question ${idx + 1}:`))
        );
        if (firstErrorQuestion) {
          scrollToQuestion(firstErrorQuestion._id);
        }
        return;
      }
      const responseData = {
        assignmentId: data._id,
        templateId: template?._id,
        userId: user.id,
        selectedDate,
        companyId: user.companyId,
        answers: Object.entries(responses).map(([questionId, value]) => {
          // Find the question template to get target and marks for percentage questions
          const questionTemplate = template.questions?.find(
            (q) => q._id === questionId
          );
          const answerObj = {
            questionId,
            ...value,
          };

          // For percentage questions, include target and marks from template if they exist
          if (questionTemplate?.type === "percentage") {
            if (questionTemplate.target !== undefined) {
              answerObj.target = questionTemplate.target;
            }
            if (questionTemplate.marks !== undefined) {
              answerObj.marks = questionTemplate.marks;
            }
          }

          return answerObj;
        }),
        status: "draft",
      };

      if (existingResponse) {
        await updateResponse({ id: existingResponse._id, data: responseData });
        setAutoSaveStatus("saved");
        toast.success("Draft saved successfully");
      } else {
        const newResponse = await createResponse(responseData);
        const saved = newResponse?.result || newResponse;
        setExistingResponse(saved);
        setAutoSaveStatus("saved");
        toast.success("Draft saved successfully");
      }
    } catch (error) {
      console.error("Save draft error:", error);
      toast.error("Failed to save draft");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit handler
  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);

      // Check if a submitted report already exists for this date and assignment
      if (existingResponse?.status === "submitted") {
        toast.warning("Report has already been submitted for this date", {
          description: "You cannot submit the same report twice.",
        });
        return;
      }

      // Enhanced validation with all validation rules
      const validationErrors = [];

      template?.questions?.forEach((question) => {
        const response = responses[question._id];
        const answer = response?.answer;
        const qNum =
          template.questions.findIndex((q) => q._id === question._id) + 1;

        // Check required fields
        if (question.required) {
          if (
            Array.isArray(answer)
              ? answer.length === 0
              : !answer || answer.toString().trim() === ""
          ) {
            validationErrors.push(
              `Question ${qNum}: Required field cannot be empty`
            );
            return;
          }
        }

        // Skip validation if field is empty and not required
        if (!answer && !question.required) return;

        // Text/Textarea length validation
        if (
          (question.type === "text" || question.type === "textarea") &&
          answer
        ) {
          const minLength = question.validation?.minLength;
          const maxLength = question.validation?.maxLength;

          if (minLength && answer.length < minLength) {
            validationErrors.push(
              `Question ${qNum}: Minimum ${minLength} characters required`
            );
          }
          if (maxLength && answer.length > maxLength) {
            validationErrors.push(
              `Question ${qNum}: Maximum ${maxLength} characters allowed`
            );
          }
        }

        // Number validation
        if (question.type === "number" && answer) {
          const numValue = parseFloat(answer);
          const min = question.validation?.min;
          const max = question.validation?.max;

          if (min !== undefined && numValue < min) {
            validationErrors.push(
              `Question ${qNum}: Value must be at least ${min}`
            );
          }
          if (max !== undefined && numValue > max) {
            validationErrors.push(
              `Question ${qNum}: Value must not exceed ${max}`
            );
          }
        }

        // Percentage validation
        if (question.type === "percentage" && answer) {
          const numValue = parseFloat(answer);
          const min = question.validation?.min || 0;
          const max = question.validation?.max || 100;

          if (numValue < min) {
            validationErrors.push(
              `Question ${qNum}: Percentage must be at least ${min}%`
            );
          }
          if (numValue > max) {
            validationErrors.push(
              `Question ${qNum}: Percentage must not exceed ${max}%`
            );
          }
          if (
            question.validation?.allowDecimals === false &&
            numValue % 1 !== 0
          ) {
            validationErrors.push(
              `Question ${qNum}: Only whole number percentages allowed`
            );
          }
        }

        // Multi-selection validation
        if (
          (question.type === "multiselect" || question.type === "checkbox") &&
          Array.isArray(answer)
        ) {
          const minSelections = question.validation?.minSelections;
          const maxSelections = question.validation?.maxSelections;

          if (minSelections && answer.length < minSelections) {
            validationErrors.push(
              `Question ${qNum}: Select at least ${minSelections} option(s)`
            );
          }
          if (maxSelections && answer.length > maxSelections) {
            validationErrors.push(
              `Question ${qNum}: Select no more than ${maxSelections} option(s)`
            );
          }
        }

        // Date validation
        if (
          (question.type === "date" || question.type === "datetime") &&
          answer
        ) {
          const answerDate = new Date(answer);
          const minDate = question.validation?.minDate
            ? new Date(question.validation.minDate)
            : null;
          const maxDate = question.validation?.maxDate
            ? new Date(question.validation.maxDate)
            : null;

          if (minDate && answerDate < minDate) {
            validationErrors.push(
              `Question ${qNum}: Date cannot be before ${minDate.toLocaleDateString()}`
            );
          }
          if (maxDate && answerDate > maxDate) {
            validationErrors.push(
              `Question ${qNum}: Date cannot be after ${maxDate.toLocaleDateString()}`
            );
          }
        }
      });

      if (validationErrors.length > 0) {
        toast.error("Please fix validation errors", {
          description: validationErrors[0], // Show first error
        });

        // Find the first question with error and scroll to it
        const firstErrorQuestion = template.questions.find((q, idx) =>
          validationErrors.some((err) => err.includes(`Question ${idx + 1}:`))
        );
        if (firstErrorQuestion) {
          scrollToQuestion(firstErrorQuestion._id);
        }
        return;
      }

      const responseData = {
        assignmentId: data._id,
        templateId: template?._id,
        userId: user.id,
        companyId: user.companyId,
        selectedDate,
        questions: template.questions,
        answers: Object.entries(responses).map(([questionId, value]) => {
          // Find the question template to get target and marks for percentage questions
          const questionTemplate = template.questions?.find(
            (q) => q._id === questionId
          );
          const answerObj = {
            questionId,
            ...value,
          };

          // For percentage questions, include target and marks from template if they exist
          if (questionTemplate?.type === "percentage") {
            if (questionTemplate.target !== undefined) {
              answerObj.target = questionTemplate.target;
            }
            if (questionTemplate.marks !== undefined) {
              answerObj.marks = questionTemplate.marks;
            }
          }

          return answerObj;
        }),
        status: "submitted",
        submittedAt: new Date().toISOString(),
      };

      if (existingResponse) {
        await updateResponse({ id: existingResponse._id, data: responseData });
      } else {
        await createResponse(responseData);
      }
      setAutoSaveStatus("saved");

      toast.success("Report submitted successfully!");
      router.push("/report/submission");
    } catch (error) {
      console.error("Submit error:", error);
      toast.error("Failed to submit report");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSubmitted =
    !!existingResponse?.status && existingResponse.status === "submitted";

  // Render helpers for inputs
  const renderQuestionInput = (question) => {
    const qid = question._id;
    const valueObj = responses[qid] ?? {};
    const currentValue = valueObj.answer ?? "";
    const isDisabled = isSubmitted;

    // shared change wrapper - Accept both events and values from different components
    const wrapOnChange = (handler) => (v) => {
      const normalized = normalizeAnswerValue(v);
      handler(normalized);
    };

    if (["text", "short_text", "shorttext", "short"].includes(question.type)) {
      return (
        <div className="space-y-1">
          <Input
            placeholder={question.placeholder || "Enter your answer"}
            value={currentValue}
            onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
            onBlur={() => handleFieldBlur(qid)}
            disabled={isDisabled}
            aria-label={question.title}
            maxLength={question.validation?.maxLength}
            pattern={question.validation?.pattern}
          />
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
          <Textarea
            placeholder={question.placeholder || "Enter your answer"}
            value={currentValue}
            onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
            onBlur={() => handleFieldBlur(qid)}
            minRows={4}
            disabled={isDisabled}
            aria-label={question.title}
            maxLength={question.validation?.maxLength}
          />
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
        <Select
          placeholder="Choose an option"
          selectedKeys={currentValue ? [currentValue] : []}
          onSelectionChange={(keys) => {
            const v = Array.from(keys)[0];
            handleResponseChange(qid, v);
            // Auto-save immediately for select inputs
            setTimeout(() => scheduleAutoSave(), 100);
          }}
          disabled={isDisabled}
          variant="bordered"
          aria-label={question.title}
        >
          {question.options?.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </Select>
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
          <Select
            placeholder="Choose one or more"
            selectionMode="multiple"
            selectedKeys={
              new Set(Array.isArray(currentValue) ? currentValue : [])
            }
            onSelectionChange={(keys) => {
              const newSelection = Array.from(keys);
              if (maxSelections && newSelection.length > maxSelections) {
                toast.warning(`Maximum ${maxSelections} selections allowed`);
                return;
              }
              handleResponseChange(qid, newSelection);
              // Auto-save immediately for multiselect inputs
              setTimeout(() => scheduleAutoSave(), 100);
            }}
            disabled={isDisabled}
            variant="bordered"
            aria-label={question.title}
          >
            {question.options?.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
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
        <RadioGroup
          value={currentValue || ""}
          onValueChange={(value) => {
            handleResponseChange(qid, value);
            setTimeout(() => scheduleAutoSave(), 100);
          }}
          isDisabled={isDisabled}
          color="primary"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options?.map((option) => (
              <Radio key={option.value} value={option.value} size="sm">
                {option.label}
              </Radio>
            ))}
          </div>
        </RadioGroup>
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
          <CheckboxGroup
            value={Array.isArray(currentValue) ? currentValue : []}
            onValueChange={(vals) => {
              if (maxSelections && vals.length > maxSelections) {
                toast.warning(`Maximum ${maxSelections} selections allowed`);
                return;
              }
              handleResponseChange(qid, vals);
              // Auto-save immediately for checkbox inputs
              setTimeout(() => scheduleAutoSave(), 100);
            }}
            isDisabled={isDisabled}
            color="primary"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {question.options?.map((option) => (
                <Checkbox key={option.value} value={option.value} size="sm">
                  {option.label}
                </Checkbox>
              ))}
            </div>
          </CheckboxGroup>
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
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {Array.from({ length: scale }, (_, i) => (
              <Button
                key={i + 1}
                size="sm"
                variant={currentValue >= i + 1 ? "solid" : "bordered"}
                color={currentValue >= i + 1 ? "warning" : "default"}
                onPress={() => {
                  handleResponseChange(qid, i + 1);
                  setTimeout(() => scheduleAutoSave(), 100);
                }}
                isDisabled={isDisabled}
                className="min-w-unit-8 h-8"
              >
                <Star
                  size={16}
                  fill={currentValue >= i + 1 ? "currentColor" : "none"}
                />
              </Button>
            ))}
            {currentValue && (
              <span className="text-sm text-gray-600 ml-2">
                {currentValue}/{scale}
              </span>
            )}
          </div>
        </div>
      );
    }

    if (question.type === "number") {
      return (
        <Input
          type="number"
          placeholder={question.placeholder || "Enter a number"}
          value={currentValue}
          onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
          onBlur={() => handleFieldBlur(qid)}
          disabled={isDisabled}
          min={question.validation?.min}
          max={question.validation?.max}
          step={question.validation?.step || "any"}
          aria-label={question.title}
          onWheel={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onFocus={(e) =>
            e.target.addEventListener("wheel", (ev) => ev.preventDefault(), {
              passive: false,
            })
          }
        />
      );
    }

    if (question.type === "percentage") {
      return (
        <div className="space-y-2">
          <Input
            type="text"
            placeholder={question.placeholder || "Enter percentage"}
            value={currentValue}
            onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
            onBlur={() => handleFieldBlur(qid)}
            disabled={isDisabled}
            min={question.validation?.min ?? 0}
            max={question.validation?.max ?? 100}
            step={question.validation?.step ?? 0.1}
            endContent={<span className="text-gray-500">%</span>}
            aria-label={question.title}
            inputMode="decimal"
          />
          {question.validation && (
            <div className="text-xs text-gray-500">
              Range: {question.validation?.min ?? 0}% -{" "}
              {question.validation?.max ?? 100}%
              {question.validation?.allowDecimals === false
                ? " (Whole numbers only)"
                : question.validation?.step != null
                ? ` (Step: ${question.validation.step})`
                : " (Decimals allowed)"}
            </div>
          )}
        </div>
      );
    }

    if (question.type === "date") {
      return (
        <Input
          type="date"
          placeholder={question.placeholder}
          value={currentValue}
          onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
          onBlur={() => handleFieldBlur(qid)}
          disabled={isDisabled}
          min={question.validation?.minDate}
          max={question.validation?.maxDate}
          aria-label={question.title}
        />
      );
    }

    if (question.type === "time") {
      return (
        <Input
          type="time"
          placeholder={question.placeholder}
          value={currentValue}
          onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
          onBlur={() => handleFieldBlur(qid)}
          disabled={isDisabled}
          aria-label={question.title}
        />
      );
    }

    if (question.type === "datetime") {
      return (
        <Input
          type="datetime-local"
          placeholder={question.placeholder}
          value={currentValue}
          onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
          onBlur={() => handleFieldBlur(qid)}
          disabled={isDisabled}
          min={question.validation?.minDate}
          max={question.validation?.maxDate}
          aria-label={question.title}
        />
      );
    }

    if (question.type === "file") {
      return (
        <div className="space-y-2">
          <FileUpload
            accept={
              question.validation?.allowedFileTypes?.length
                ? question.validation.allowedFileTypes
                    .map((type) => `.${type}`)
                    .join(",")
                : "*"
            }
            label={question.placeholder || "Upload your files "}
            maxFiles={question.validation?.allowMultiple ? 10 : 1}
            maxSize={question.validation?.maxFileSize || 10}
            disabled={isDisabled}
            currentFiles={valueObj.files || []}
            updateFiles={(files) => {
              // Validate files before updating
              const maxFileSize = question.validation?.maxFileSize || 10; // MB
              const allowedTypes = question.validation?.allowedFileTypes;
              const allowMultiple = question.validation?.allowMultiple;

              if (!files || files.length === 0) {
                // Clear files
                setResponses((prev) => ({
                  ...prev,
                  [qid]: mergeAnswerObjects(prev[qid] || {}, { files: [] }),
                }));
                scheduleAutoSave();
                return;
              }

              // Validate file size and type
              const validFiles = files.filter((file) => {
                // Check file size
                if (file.size > maxFileSize * 1024 * 1024) {
                  toast.error(
                    `File "${file.name}" exceeds ${maxFileSize}MB limit`
                  );
                  return false;
                }

                // Check file type
                if (allowedTypes && allowedTypes.length > 0) {
                  const fileExtension = file.name
                    .split(".")
                    .pop()
                    ?.toLowerCase();
                  if (!allowedTypes.includes(fileExtension)) {
                    toast.error(
                      `File type "${fileExtension}" not allowed for "${file.name}"`
                    );
                    return false;
                  }
                }

                return true;
              });

              // Handle single vs multiple files
              const finalFiles = allowMultiple
                ? validFiles
                : validFiles.slice(0, 1);

              if (finalFiles.length !== files.length) {
                toast.warning(
                  `${
                    files.length - finalFiles.length
                  } file(s) were rejected due to validation`
                );
              }

              setResponses((prev) => ({
                ...prev,
                [qid]: mergeAnswerObjects(prev[qid] || {}, {
                  files: finalFiles,
                }),
              }));
              scheduleAutoSave();
            }}
          />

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
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <PenTool size={48} className="mx-auto mb-4 text-gray-400" />
            <p className="text-sm text-gray-600 mb-4">
              Digital signature capture would go here
            </p>
            <Button
              variant="bordered"
              onPress={() => {
                // Placeholder for signature capture implementation
                toast.info("Signature feature coming soon!");
              }}
              isDisabled={isDisabled}
            >
              Add Signature
            </Button>
          </div>
          {valueObj.signature && (
            <div className="text-sm text-green-600">✓ Signature captured</div>
          )}
        </div>
      );
    }

    if (question.type === "location") {
      return (
        <div className="space-y-2">
          <Button
            variant="bordered"
            startContent={<MapPin size={16} />}
            onPress={() => {
              if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                  (position) => {
                    const locationData = {
                      latitude: position.coords.latitude,
                      longitude: position.coords.longitude,
                      accuracy: position.coords.accuracy,
                      timestamp: new Date().toISOString(),
                    };
                    setResponses((prev) => ({
                      ...prev,
                      [qid]: mergeAnswerObjects(prev[qid] || {}, {
                        location: locationData,
                      }),
                    }));
                    scheduleAutoSave();
                  },
                  (error) => {
                    toast.error("Failed to get location", {
                      description: error.message,
                    });
                  }
                );
              } else {
                toast.error("Geolocation is not supported by this browser");
              }
            }}
            isDisabled={isDisabled}
          >
            {valueObj.location ? "Update Location" : "Get Current Location"}
          </Button>
          {valueObj.location && (
            <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
              <p>📍 Location captured</p>
              <p>Lat: {valueObj.location.latitude?.toFixed(6)}</p>
              <p>Lng: {valueObj.location.longitude?.toFixed(6)}</p>
              {valueObj.location.accuracy && (
                <p>Accuracy: {Math.round(valueObj.location.accuracy)}m</p>
              )}
            </div>
          )}
        </div>
      );
    }

    // fallback: simple input for unknown types
    return (
      <div className="space-y-2">
        <Input
          placeholder={question.placeholder || "Enter your answer"}
          value={currentValue}
          onChange={(e) => handleResponseChange(qid, normalizeAnswerValue(e))}
          onBlur={() => handleFieldBlur(qid)}
          disabled={isDisabled}
          aria-label={question.title}
        />
        <p className="text-xs text-amber-600">
          ⚠️ Question type &quot;{question.type}&quot; - using text input as
          fallback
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
      actions={
        <div>
          {autoSaveStatus === "saving" && (
            <div className="flex items-center text-sm text-gray-500">
              <AlertCircle size={16} className="mr-1" />
              Saving...
            </div>
          )}
          {autoSaveStatus === "unsaved" && (
            <div className="flex items-center text-sm text-amber-600">
              <AlertCircle size={16} className="mr-1" />
              Unsaved changes
            </div>
          )}
          {autoSaveStatus === "saved" && (
            <div className="flex items-center text-sm text-green-600">
              <CheckCircle size={16} className="mr-1" />
              Saved
            </div>
          )}
          {autoSaveStatus === "error" && (
            <div className="flex items-center text-sm text-red-600">
               
              Save failed
            </div>
          )}
        </div>
      }
    >
      {/* Progress Card */}
      <div className="max-w-4xl mx-auto px-6 py-4">
        <Card className="shadow-lg border-t-4 border-primary/60">
          <CardBody className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
              <div className="flex items-center gap-2">
                <ListChecks className="text-primary" size={20} />
                <h1 className="text-xl font-bold text-gray-800">
                  Report Progress
                </h1>
              </div>
              <div className="text-lg font-semibold text-primary mt-2 sm:mt-0">
                {progress}% Complete
              </div>
            </div>

            <Progress
              value={progress}
              color={progress === 100 ? "success" : "primary"}
              size="lg"
              className="mb-2"
              aria-label="Form completion progress"
            />

            <div className="text-sm text-gray-600">
              {progress < 100 ? (
                `You have answered ${answeredCount} out of ${totalQuestions} questions.`
              ) : (
                <span className="text-success-600 font-medium">
                  All questions answered! Ready to submit.
                </span>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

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
      <div className="max-w-4xl mx-auto px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {template && groupedQuestions.length > 0 && (
            <Card className="shadow-xl">
              <CardBody className="p-6 sm:p-8">
                <div className="space-y-10">
                  <div>
                    <h2 className="text-2xl font-bold mb-1 text-gray-900">
                      Questions
                    </h2>
                    <p className="text-md text-gray-500">
                      Please complete all required fields below to submit your
                      report.
                    </p>
                    <Divider className="mt-4" />
                  </div>

                  {/* Question Groups */}
                  {groupedQuestions.map((group, gIdx) => (
                    <div key={`group_${gIdx}`} className="space-y-6">
                      {(group.title || gIdx > 0) && (
                        <div className="flex items-center pt-2">
                          <h3 className="text-xl font-bold text-gray-800 border-l-4 border-primary pl-3">
                            {group.title || "General Questions"}
                          </h3>
                          <Divider className="flex-1 ml-4" />
                        </div>
                      )}

                      {/* Individual Questions */}
                      {group.items.map((question) => {
                        const qIndex = questionIndexMap[question._id];
                        const isAnswered = !!responses[question._id]?.answer;

                        return (
                          <Card
                            id={`q_${question._id}`}
                            key={question._id}
                            className={`p-5 shadow-md transition-all duration-300 ${
                              isAnswered ? "border-l-4 border-success-400" : ""
                            }`}
                            aria-labelledby={`label_${question._id}`}
                          >
                            <div className="space-y-4">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <h4
                                    id={`label_${question._id}`}
                                    className="font-semibold text-gray-900 text-lg"
                                  >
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

                                <div className="flex-shrink-0 flex items-center gap-2 mt-1">
                                  <Chip
                                    size="sm"
                                    variant="flat"
                                    color="default"
                                  >
                                    {QUESTION_TYPES[question.type]?.label ||
                                      question.type}
                                  </Chip>
                                  {question.required && (
                                    <Chip
                                      size="sm"
                                      color="warning"
                                      variant="flat"
                                      startContent={
                                        <span className="text-lg leading-none">
                                          *
                                        </span>
                                      }
                                    >
                                      Required
                                    </Chip>
                                  )}
                                </div>
                              </div>

                              {/* Input */}
                              {renderQuestionInput(question)}

                              {/* Validation Indicator */}
                              <ValidationIndicator
                                question={question}
                                currentValue={responses[question._id]?.answer}
                                valueObj={responses[question._id]}
                              />

                              {/* Help Text */}
                              {question.helpText && (
                                <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded mt-2 border border-gray-100">
                                  {question.helpText}
                                </p>
                              )}
                            </div>
                          </Card>
                        );
                      })}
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
                      ? new Date(existingResponse.submittedAt).toLocaleString()
                      : "—"}
                    .
                  </p>
                </div>
              </CardBody>
            </Card>
          )}
        </motion.div>
        <div className=" bg-white border-t border-gray-100 p-4 shadow-lg flex justify-end">
          <div className="flex gap-3">
            <SecButton onPress={() => router.push("/report/submission")}>
              Cancel
            </SecButton>
            <div className="flex-1" />
            <SecButton
              onPress={handleSaveDraft}
              isDisabled={isSubmitted || isSubmitting}
            >
              <Save size={14} className="mr-2" /> Save  
            </SecButton>
            <PrimaryButton
              onPress={handleSubmit}
              isDisabled={isSubmitted || isSubmitting}
              isLoading={isSubmitting}
            >
              <Send size={14} className="mr-2" /> Submit
            </PrimaryButton>
          </div>
        </div>
      </div>

      {/* Floating action bar (desktop/mobile friendly) */}
    </ListLayout>
  );
};

export default RespondPage;
