/**
 * Report Template Validation Utilities
 * Provides comprehensive validation for report templates and questions
 */

// Question type configurations with validation rules
export const QUESTION_TYPES = {
  text: {
    label: "Short Text",
    description: "Single line text input",
    hasOptions: false,
    validation: ["minLength", "maxLength", "pattern"],
    maxLength: 500,
  },
  textarea: {
    label: "Long Text",
    description: "Multi-line text area",
    hasOptions: false,
    validation: ["minLength", "maxLength"],
    maxLength: 2000,
  },
  select: {
    label: "Dropdown",
    description: "Single selection dropdown",
    hasOptions: true,
    validation: [],
    requiresOptions: true,
  },
  multiselect: {
    label: "Multi Select",
    description: "Multiple selection dropdown",
    hasOptions: true,
    validation: ["minSelections", "maxSelections"],
    requiresOptions: true,
  },
  radio: {
    label: "Radio Buttons",
    description: "Single choice radio buttons",
    hasOptions: true,
    validation: [],
    requiresOptions: true,
  },
  checkbox: {
    label: "Checkboxes",
    description: "Multiple choice checkboxes",
    hasOptions: true,
    validation: ["minSelections", "maxSelections"],
    requiresOptions: true,
  },
  rating: {
    label: "Rating Scale",
    description: "Star or numeric rating",
    hasOptions: false,
    validation: ["ratingScale", "ratingLabels"],
    defaultScale: 5,
    minScale: 2,
    maxScale: 10,
  },
  number: {
    label: "Number Input",
    description: "Numeric input field",
    hasOptions: false,
    validation: ["min", "max", "step"],
  },
  percentage: {
    label: "Percentage",
    description: "Percentage input (0-100%)",
    hasOptions: false,
    validation: ["min", "max", "step", "allowDecimals"],
    defaultMin: 0,
    defaultMax: 100,
    defaultStep: 1,
  },
  date: {
    label: "Date Picker",
    description: "Date selection",
    hasOptions: false,
    validation: ["minDate", "maxDate"],
  },
  time: {
    label: "Time Picker",
    description: "Time selection",
    hasOptions: false,
    validation: [],
  },
  datetime: {
    label: "Date & Time",
    description: "Date and time selection",
    hasOptions: false,
    validation: ["minDate", "maxDate"],
  },
  file: {
    label: "File Upload",
    description: "File upload input",
    hasOptions: false,
    validation: ["maxFileSize", "allowedFileTypes", "allowMultiple"],
    defaultMaxSize: 10, // MB
    allowedTypes: [
      "pdf",
      "doc",
      "docx",
      "jpg",
      "jpeg",
      "png",
      "gif",
      "txt",
      "csv",
      "xlsx",
    ],
  },
  signature: {
    label: "Digital Signature",
    description: "Signature capture",
    hasOptions: false,
    validation: [],
  },
  location: {
    label: "Location",
    description: "GPS location capture",
    hasOptions: false,
    validation: [],
  },
};

// Validation error types
export const VALIDATION_ERRORS = {
  REQUIRED_FIELD: "required_field",
  INVALID_TYPE: "invalid_type",
  INVALID_LENGTH: "invalid_length",
  INVALID_RANGE: "invalid_range",
  INVALID_PATTERN: "invalid_pattern",
  MISSING_OPTIONS: "missing_options",
  EMPTY_OPTION: "empty_option",
  DUPLICATE_OPTION: "duplicate_option",
  INVALID_EMAIL: "invalid_email",
  INVALID_URL: "invalid_url",
  INVALID_DATE: "invalid_date",
  INVALID_FILE_TYPE: "invalid_file_type",
  FILE_TOO_LARGE: "file_too_large",
};

/**
 * Validates a single question object
 * @param {Object} question - The question to validate
 * @param {number} index - Question index for error messages
 * @returns {Object} Validation result with isValid flag and errors array
 */
export const validateQuestion = (question, index = 0) => {
  const errors = [];
  const questionNum = index + 1;

  // Check if question exists
  if (!question || typeof question !== "object") {
    return {
      isValid: false,
      errors: [
        {
          type: VALIDATION_ERRORS.REQUIRED_FIELD,
          message: `Question ${questionNum} is missing or invalid`,
        },
      ],
    };
  }

  // Validate title
  if (
    !question.title ||
    typeof question.title !== "string" ||
    !question.title.trim()
  ) {
    errors.push({
      type: VALIDATION_ERRORS.REQUIRED_FIELD,
      field: "title",
      message: `Question ${questionNum}: Title is required`,
    });
  } else if (question.title.trim().length > 500) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "title",
      message: `Question ${questionNum}: Title must be 500 characters or less`,
    });
  }

  // Validate type
  if (!question.type || !QUESTION_TYPES[question.type]) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_TYPE,
      field: "type",
      message: `Question ${questionNum}: Invalid or missing question type`,
    });
  } else {
    const typeConfig = QUESTION_TYPES[question.type];

    // Validate options for questions that require them
    if (typeConfig.requiresOptions) {
      if (
        !question.options ||
        !Array.isArray(question.options) ||
        question.options.length === 0
      ) {
        errors.push({
          type: VALIDATION_ERRORS.MISSING_OPTIONS,
          field: "options",
          message: `Question ${questionNum}: Options are required for ${typeConfig.label} questions`,
        });
      } else {
        // Validate individual options
        const optionValues = new Set();
        question.options.forEach((option, optIndex) => {
          if (!option || typeof option !== "object") {
            errors.push({
              type: VALIDATION_ERRORS.EMPTY_OPTION,
              field: "options",
              message: `Question ${questionNum}, Option ${
                optIndex + 1
              }: Invalid option format`,
            });
          } else {
            if (!option.label || !option.label.trim()) {
              errors.push({
                type: VALIDATION_ERRORS.EMPTY_OPTION,
                field: "options",
                message: `Question ${questionNum}, Option ${
                  optIndex + 1
                }: Option label is required`,
              });
            }

            if (!option.value || !option.value.trim()) {
              errors.push({
                type: VALIDATION_ERRORS.EMPTY_OPTION,
                field: "options",
                message: `Question ${questionNum}, Option ${
                  optIndex + 1
                }: Option value is required`,
              });
            } else {
              // Check for duplicate values
              if (optionValues.has(option.value)) {
                errors.push({
                  type: VALIDATION_ERRORS.DUPLICATE_OPTION,
                  field: "options",
                  message: `Question ${questionNum}, Option ${
                    optIndex + 1
                  }: Duplicate option value "${option.value}"`,
                });
              }
              optionValues.add(option.value);
            }
          }
        });
      }
    }

    // Validate type-specific constraints
    if (question.type === "rating" && question.validation?.ratingScale) {
      const scale = parseInt(question.validation.ratingScale);
      if (
        isNaN(scale) ||
        scale < typeConfig.minScale ||
        scale > typeConfig.maxScale
      ) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation.ratingScale",
          message: `Question ${questionNum}: Rating scale must be between ${typeConfig.minScale} and ${typeConfig.maxScale}`,
        });
      }
    }

    if (question.type === "file" && question.metadata?.maxFileSize) {
      const maxSize = parseFloat(question.metadata.maxFileSize);
      if (isNaN(maxSize) || maxSize <= 0 || maxSize > 100) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "metadata.maxFileSize",
          message: `Question ${questionNum}: File size limit must be between 0.1 and 100 MB`,
        });
      }
    }
  }

  // Validate description length
  if (question.description && question.description.length > 1000) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "description",
      message: `Question ${questionNum}: Description must be 1000 characters or less`,
    });
  }

  // Validate placeholder length
  if (question.placeholder && question.placeholder.length > 200) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "placeholder",
      message: `Question ${questionNum}: Placeholder must be 200 characters or less`,
    });
  }

  // Validate help text length
  if (question.helpText && question.helpText.length > 500) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "helpText",
      message: `Question ${questionNum}: Help text must be 500 characters or less`,
    });
  }

  // Validate target (optional numeric goal per question)
  if (question.target !== undefined) {
    const targetVal = parseFloat(question.target);
    if (isNaN(targetVal)) {
      errors.push({
        type: VALIDATION_ERRORS.INVALID_TYPE,
        field: "target",
        message: `Question ${questionNum}: Target must be a number`,
      });
    } else {
      // For percentage questions, ensure target is between 0 and 100
      if (question.type === "percentage") {
        if (targetVal < 0 || targetVal > 100) {
          errors.push({
            type: VALIDATION_ERRORS.INVALID_RANGE,
            field: "target",
            message: `Question ${questionNum}: Target percentage must be between 0 and 100`,
          });
        }
      } else if (targetVal < 0) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "target",
          message: `Question ${questionNum}: Target must be 0 or greater`,
        });
      }
    }
  }

  // Validate validation rules
  if (question.validation) {
    const validation = question.validation;

    // Text validation
    if (validation.minLength !== undefined) {
      const minLength = parseInt(validation.minLength);
      if (isNaN(minLength) || minLength < 0) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation.minLength",
          message: `Question ${questionNum}: Minimum length must be 0 or greater`,
        });
      }
    }

    if (validation.maxLength !== undefined) {
      const maxLength = parseInt(validation.maxLength);
      if (isNaN(maxLength) || maxLength < 1) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation.maxLength",
          message: `Question ${questionNum}: Maximum length must be 1 or greater`,
        });
      }

      if (
        validation.minLength !== undefined &&
        maxLength < validation.minLength
      ) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation.maxLength",
          message: `Question ${questionNum}: Maximum length must be greater than minimum length`,
        });
      }
    }

    // Number validation
    if (validation.min !== undefined && validation.max !== undefined) {
      if (parseFloat(validation.min) >= parseFloat(validation.max)) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation",
          message: `Question ${questionNum}: Minimum value must be less than maximum value`,
        });
      }
    }

    // Date validation
    if (validation.minDate && validation.maxDate) {
      const minDate = new Date(validation.minDate);
      const maxDate = new Date(validation.maxDate);
      if (minDate >= maxDate) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_DATE,
          field: "validation",
          message: `Question ${questionNum}: Minimum date must be before maximum date`,
        });
      }
    }

    // Selection validation
    if (
      validation.minSelections !== undefined &&
      validation.maxSelections !== undefined
    ) {
      const minSel = parseInt(validation.minSelections);
      const maxSel = parseInt(validation.maxSelections);
      if (minSel > maxSel) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "validation",
          message: `Question ${questionNum}: Minimum selections must be less than or equal to maximum selections`,
        });
      }
    }
  }

  // Validate marks/weight (optional numeric score or weight for the question)
  const marksValue =
    question.marks !== undefined
      ? question.marks
      : question.weight !== undefined
      ? question.weight
      : undefined;

  if (marksValue !== undefined) {
    const marksNum = parseFloat(marksValue);
    if (isNaN(marksNum)) {
      errors.push({
        type: VALIDATION_ERRORS.INVALID_TYPE,
        field: "marks",
        message: `Question ${questionNum}: Marks/weight must be a number`,
      });
    } else if (marksNum < 0) {
      errors.push({
        type: VALIDATION_ERRORS.INVALID_RANGE,
        field: "marks",
        message: `Question ${questionNum}: Marks/weight must be 0 or greater`,
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates an entire report template
 * @param {Object} template - The template to validate
 * @returns {Object} Validation result with isValid flag and errors array
 */
export const validateReportTemplate = (template) => {
  const errors = [];

  // Check if template exists
  if (!template || typeof template !== "object") {
    return {
      isValid: false,
      errors: [
        {
          type: VALIDATION_ERRORS.REQUIRED_FIELD,
          message: "Template data is missing or invalid",
        },
      ],
    };
  }

  // Validate report name
  if (
    !template.reportName ||
    typeof template.reportName !== "string" ||
    !template.reportName.trim()
  ) {
    errors.push({
      type: VALIDATION_ERRORS.REQUIRED_FIELD,
      field: "reportName",
      message: "Report title is required",
    });
  } else if (template.reportName.trim().length > 200) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "reportName",
      message: "Report title must be 200 characters or less",
    });
  }

  // Validate description
  if (template.description && template.description.length > 2000) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "description",
      message: "Description must be 2000 characters or less",
    });
  }

  // Validate category
  if (template.category && template.category.length > 100) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_LENGTH,
      field: "category",
      message: "Category must be 100 characters or less",
    });
  }

  // Validate tags
  if (template.tags && Array.isArray(template.tags)) {
    template.tags.forEach((tag, index) => {
      if (typeof tag !== "string" || tag.length > 50) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_LENGTH,
          field: "tags",
          message: `Tag ${index + 1} must be a string of 50 characters or less`,
        });
      }
    });
  }

  // Validate questions
  if (
    !template.questions ||
    !Array.isArray(template.questions) ||
    template.questions.length === 0
  ) {
    errors.push({
      type: VALIDATION_ERRORS.REQUIRED_FIELD,
      field: "questions",
      message: "At least one question is required",
    });
  } else {
    // Validate each question
    template.questions.forEach((question, index) => {
      const questionValidation = validateQuestion(question, index);
      if (!questionValidation.isValid) {
        errors.push(...questionValidation.errors);
      }
    });

    // Check for duplicate question titles
    const questionTitles = new Set();
    template.questions.forEach((question, index) => {
      if (question.title && question.title.trim()) {
        const title = question.title.trim().toLowerCase();
        if (questionTitles.has(title)) {
          errors.push({
            type: VALIDATION_ERRORS.DUPLICATE_OPTION,
            field: "questions",
            message: `Question ${index + 1}: Duplicate question title "${
              question.title
            }"`,
          });
        }
        questionTitles.add(title);
      }
    });
  }

  // Validate status
  const validStatuses = ["draft", "active", "paused", "archived", "deleted"];
  if (template.status && !validStatuses.includes(template.status)) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_TYPE,
      field: "status",
      message: "Invalid status value",
    });
  }

  // Validate visibility
  const validVisibilities = ["public", "private", "internal", "restricted"];
  if (template.visibility && !validVisibilities.includes(template.visibility)) {
    errors.push({
      type: VALIDATION_ERRORS.INVALID_TYPE,
      field: "visibility",
      message: "Invalid visibility value",
    });
  }

  // Validate settings
  if (template.settings) {
    const settings = template.settings;

    // Validate theme
    const validThemes = ["default", "minimal", "modern", "classic"];
    if (settings.theme && !validThemes.includes(settings.theme)) {
      errors.push({
        type: VALIDATION_ERRORS.INVALID_TYPE,
        field: "settings.theme",
        message: "Invalid theme value",
      });
    }

    // Validate questions per page
    if (settings.questionsPerPage !== undefined) {
      const qpp = parseInt(settings.questionsPerPage);
      if (isNaN(qpp) || qpp < 0) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "settings.questionsPerPage",
          message: "Questions per page must be 0 or greater",
        });
      }
    }

    // Validate response edit time limit
    if (settings.responseEditTimeLimit !== undefined) {
      const timeLimit = parseInt(settings.responseEditTimeLimit);
      if (isNaN(timeLimit) || timeLimit < 1) {
        errors.push({
          type: VALIDATION_ERRORS.INVALID_RANGE,
          field: "settings.responseEditTimeLimit",
          message: "Response edit time limit must be 1 hour or greater",
        });
      }
    }

    // Validate email notifications
    if (
      settings.emailNotifications &&
      Array.isArray(settings.emailNotifications)
    ) {
      settings.emailNotifications.forEach((email, index) => {
        if (typeof email !== "string" || !isValidEmail(email)) {
          errors.push({
            type: VALIDATION_ERRORS.INVALID_EMAIL,
            field: "settings.emailNotifications",
            message: `Email ${index + 1} is not a valid email address`,
          });
        }
      });
    }

    // Validate redirect URL
    if (settings.redirectUrl && !isValidUrl(settings.redirectUrl)) {
      errors.push({
        type: VALIDATION_ERRORS.INVALID_URL,
        field: "settings.redirectUrl",
        message: "Redirect URL is not a valid URL",
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings: [], // Future: Add non-blocking warnings
  };
};


/**
 * Validates email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validates URL format
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Sanitizes and normalizes template data
 * @param {Object} template - Template to sanitize
 * @returns {Object} Sanitized template
 */
export const sanitizeTemplate = (template) => {
  if (!template || typeof template !== "object") {
    return null;
  }

  const sanitized = {
    ...template,
    reportName: template.reportName?.trim() || "",
    description: template.description?.trim() || "",
    category: template.category?.trim()?.toLowerCase() || "general",
    tags: Array.isArray(template.tags)
      ? template.tags
          .filter((tag) => tag && typeof tag === "string")
          .map((tag) => tag.trim().toLowerCase())
      : [],
    questions: Array.isArray(template.questions)
      ? template.questions.map((question, index) =>
          sanitizeQuestion(question, index)
        )
      : [],
  };

  // Sanitize settings
  if (template.settings) {
    sanitized.settings = {
      ...template.settings,
      customThankyouMessage:
        template.settings.customThankyouMessage?.trim() || "",
      redirectUrl: template.settings.redirectUrl?.trim() || "",
      emailNotifications: Array.isArray(template.settings.emailNotifications)
        ? template.settings.emailNotifications.filter(
            (email) => email && isValidEmail(email)
          )
        : [],
    };
  }

  return sanitized;
};

/**
 * Sanitizes and normalizes question data
 * @param {Object} question - Question to sanitize
 * @param {number} index - Question index
 * @returns {Object} Sanitized question
 */
const sanitizeQuestion = (question, index) => {
  if (!question || typeof question !== "object") {
    return null;
  }

  const sanitized = {
    ...question,
    title: question.title?.trim() || `Question ${index + 1}`,
    description: question.description?.trim() || "",
    placeholder: question.placeholder?.trim() || "",
    helpText: question.helpText?.trim() || "",
    section: question.section?.trim() || "",
    order: index,
    required: Boolean(question.required),
  };

  // Preserve validation data
  if (question.validation) {
    sanitized.validation = { ...question.validation };
  }

  // Normalize and sanitize target
  if (question.target !== undefined) {
    const t = parseFloat(question.target);
    if (!isNaN(t)) {
      if (question.type === "percentage") {
        sanitized.target = Math.max(0, Math.min(100, t));
      } else {
        sanitized.target = t;
      }
    }
  }

  // Normalize marks/weight - prefer 'marks' but accept legacy 'weight'
  if (question.marks !== undefined || question.weight !== undefined) {
    const raw = question.marks !== undefined ? question.marks : question.weight;
    const m = parseFloat(raw);
    if (!isNaN(m)) {
      sanitized.marks = Math.max(0, m);
    }
  }

  // Preserve metadata
  if (question.metadata) {
    sanitized.metadata = { ...question.metadata };
  }

  // Sanitize options
  if (question.options && Array.isArray(question.options)) {
    sanitized.options = question.options
      .filter(
        (option) => option && typeof option === "object" && option.label?.trim()
      )
      .map((option, optIndex) => ({
        label: option.label.trim(),
        value:
          option.value?.trim() ||
          option.label.toLowerCase().replace(/\s+/g, "_"),
        color: option.color || null,
        icon: option.icon || null,
      }));
  }

  return sanitized;
};

/**
 * Gets user-friendly error messages
 * @param {Array} errors - Array of validation errors
 * @returns {Array} Array of user-friendly error messages
 */
export const getErrorMessages = (errors) => {
  return errors.map((error) => error.message);
};

/**
 * Groups errors by field
 * @param {Array} errors - Array of validation errors
 * @returns {Object} Errors grouped by field
 */
export const groupErrorsByField = (errors) => {
  return errors.reduce((grouped, error) => {
    const field = error.field || "general";
    if (!grouped[field]) {
      grouped[field] = [];
    }
    grouped[field].push(error);
    return grouped;
  }, {});
};

/**
 * Clean validation object to only include fields valid for the question type
 * @param {string} questionType - The type of question
 * @param {object} validation - The validation object to clean
 * @returns {object} Cleaned validation object
 */
export const cleanValidationForType = (questionType, validation = {}) => {
  const typeConfig = QUESTION_TYPES[questionType];
  if (!typeConfig) {
    return {};
  }

  const validFields = [...typeConfig.validation, "errorMessage"]; // Always allow errorMessage
  const cleanedValidation = {};

  validFields.forEach((field) => {
    if (validation[field] !== undefined) {
      cleanedValidation[field] = validation[field];
    }
  });

  return cleanedValidation;
};

/**
 * Validate and process validation rules for API storage
 * @param {object} question - The question object
 * @returns {object} Processed validation object
 */
export const processValidationForAPI = (question) => {
  const validation = {};

  if (!question.validation) {
    return validation;
  }

  const q = question;

  // Text validation (only for text/textarea questions)
  if (
    (q.type === "text" || q.type === "textarea") &&
    q.validation.minLength !== undefined
  ) {
    validation.minLength = Math.max(0, parseInt(q.validation.minLength) || 0);
  }
  if (
    (q.type === "text" || q.type === "textarea") &&
    q.validation.maxLength !== undefined
  ) {
    validation.maxLength = Math.max(1, parseInt(q.validation.maxLength) || 100);
  }
  if (q.type === "text" && q.validation.pattern) {
    validation.pattern = q.validation.pattern;
  }

  // Number validation (only for number questions)
  if (q.type === "number" && q.validation.min !== undefined) {
    validation.min = parseFloat(q.validation.min);
  }
  if (q.type === "number" && q.validation.max !== undefined) {
    validation.max = parseFloat(q.validation.max);
  }
  if (q.type === "number" && q.validation.step !== undefined) {
    validation.step = Math.max(0.01, parseFloat(q.validation.step) || 1);
  }

  // Percentage validation (only for percentage questions)
  if (q.type === "percentage") {
    validation.min =
      q.validation.min !== undefined
        ? Math.max(0, Math.min(100, parseFloat(q.validation.min)))
        : 0;
    validation.max =
      q.validation.max !== undefined
        ? Math.max(0, Math.min(100, parseFloat(q.validation.max)))
        : 100;
    validation.step =
      q.validation.step !== undefined
        ? Math.max(0.01, parseFloat(q.validation.step) || 1)
        : 1;
    validation.allowDecimals =
      q.validation.allowDecimals !== undefined
        ? Boolean(q.validation.allowDecimals)
        : true;
  }

  // Date validation (only for date/datetime questions)
  if ((q.type === "date" || q.type === "datetime") && q.validation.minDate) {
    validation.minDate = new Date(q.validation.minDate);
  }
  if ((q.type === "date" || q.type === "datetime") && q.validation.maxDate) {
    validation.maxDate = new Date(q.validation.maxDate);
  }

  // Selection validation (only for multiselect/checkbox questions)
  if (
    (q.type === "multiselect" || q.type === "checkbox") &&
    q.validation.minSelections !== undefined
  ) {
    validation.minSelections = Math.max(
      0,
      parseInt(q.validation.minSelections) || 0
    );
  }
  if (
    (q.type === "multiselect" || q.type === "checkbox") &&
    q.validation.maxSelections !== undefined
  ) {
    validation.maxSelections = Math.max(
      1,
      parseInt(q.validation.maxSelections) || 1
    );
  }

  // Rating validation (only for rating questions)
  if (q.type === "rating" && q.validation.ratingScale !== undefined) {
    validation.ratingScale = Math.min(
      10,
      Math.max(2, parseInt(q.validation.ratingScale) || 5)
    );
  }
  if (
    q.type === "rating" &&
    q.validation.ratingLabels &&
    Array.isArray(q.validation.ratingLabels)
  ) {
    validation.ratingLabels = q.validation.ratingLabels;
  }

  // File validation (only for file questions)
  if (q.type === "file" && q.validation.maxFileSize !== undefined) {
    validation.maxFileSize = Math.max(
      1,
      parseInt(q.validation.maxFileSize) || 10
    );
  }
  if (
    q.type === "file" &&
    q.validation.allowedFileTypes &&
    Array.isArray(q.validation.allowedFileTypes)
  ) {
    validation.allowedFileTypes = q.validation.allowedFileTypes.filter(
      (type) => type && typeof type === "string"
    );
  }
  if (q.type === "file" && q.validation.allowMultiple !== undefined) {
    validation.allowMultiple = Boolean(q.validation.allowMultiple);
  }

  // General validation (for all question types)
  if (q.validation.errorMessage) {
    validation.errorMessage = q.validation.errorMessage.trim();
  }

  // Include target and marks/weight if present on question (not part of validation but included for API)
  if (q.target !== undefined) {
    const t = parseFloat(q.target);
    if (!isNaN(t)) {
      validation.target =
        q.type === "percentage" ? Math.max(0, Math.min(100, t)) : t;
    }
  }

  const marksRaw =
    q.marks !== undefined
      ? q.marks
      : q.weight !== undefined
      ? q.weight
      : undefined;
  if (marksRaw !== undefined) {
    const m = parseFloat(marksRaw);
    if (!isNaN(m)) {
      validation.marks = Math.max(0, m);
    }
  }

  return validation;
};

/**
 * Check if a question type supports specific validation fields
 * @param {string} questionType - The question type
 * @param {string} validationField - The validation field to check
 * @returns {boolean} Whether the validation field is supported
 */
export const isValidationFieldSupported = (questionType, validationField) => {
  const typeConfig = QUESTION_TYPES[questionType];
  if (!typeConfig) {
    return validationField === "errorMessage";
  }

  const validFields = [...typeConfig.validation, "errorMessage"];
  return validFields.includes(validationField);
};

/**
 * Get all supported validation fields for a question type
 * @param {string} questionType - The question type
 * @returns {string[]} Array of supported validation field names
 */
export const getSupportedValidationFields = (questionType) => {
  const typeConfig = QUESTION_TYPES[questionType];
  if (!typeConfig) {
    return ["errorMessage"];
  }

  return [...typeConfig.validation, "errorMessage"];
};

export default {
  QUESTION_TYPES,
  VALIDATION_ERRORS,
  validateQuestion,
  validateReportTemplate,
  sanitizeTemplate,
  getErrorMessages,
  groupErrorsByField,
  cleanValidationForType,
  processValidationForAPI,
  isValidationFieldSupported,
  getSupportedValidationFields,
};
