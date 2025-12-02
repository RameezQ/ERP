import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import { processValidationForAPI } from "@/utils/reportValidation";

export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const Feedback = await FeedbackTemplate.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();
    console.log(Feedback, "Feedback in [id] route");
    if (!Feedback) {
      return NextResponse.json(
        { success: false, error: "Feedback not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      result: Feedback,
    });
  } catch (error) {
    console.error("GET /api/setup/companies/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch Feedback",
        message: error.message,
      },
      { status: 500 }
    );
  }
}
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    console.log("=== API UPDATE DEBUG ===");
    console.log("Updating template with ID:", id);

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Template ID is required" },
        { status: 400 }
      );
    }

    const formData = await request.json();

    console.log("Received update formData:", JSON.stringify(formData, null, 2));
    console.log(
      "Update questions with validation:",
      formData.questions?.map((q) => ({
        title: q.title,
        type: q.type,
        target: q.target,
        marks: q.marks,
        validation: q.validation,
      }))
    );

    // Enhanced validation
    if (!formData.feedbackName || !formData.feedbackName.trim()) {
      return NextResponse.json(
        { success: false, error: "Feedback name is required" },
        { status: 400 }
      );
    }

    if (!formData.questions || formData.questions.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one question is required" },
        { status: 400 }
      );
    }

    // Check if template exists and is not soft deleted
    const existingTemplate = await FeedbackTemplate.findOne({
      _id: id,
      removed: false,
    });

    if (!existingTemplate) {
      return NextResponse.json(
        { success: false, error: "Feedback template not found" },
        { status: 404 }
      );
    }

    // Process questions with enhanced validation (same as POST)
    const processedQuestions = formData.questions.map((q, index) => {
      // Validate question type
      const allowedTypes = [
        "text",
        "textarea",
        "select",
        "multiselect",
        "radio",
        "checkbox",
        "rating",
        "number",
        "percentage", // Add percentage type
        "date",
        "time",
        "datetime",
        "file",
        "signature",
        "location",
      ];

      if (!allowedTypes.includes(q.type)) {
        throw new Error(`Invalid question type: ${q.type}`);
      }

      // Process options for select/radio/checkbox types
      let processedOptions = [];
      const requiresOptions = ["select", "multiselect", "radio", "checkbox"];

      if (requiresOptions.includes(q.type)) {
        if (!q.options || q.options.length === 0) {
          throw new Error(
            `Question "${q.title}" requires options for type ${q.type}`
          );
        }

        processedOptions = q.options.map((option, optIndex) => {
          if (typeof option === "string") {
            return {
              label: option.trim(),
              value: option.toLowerCase().replace(/\s+/g, "_"),
            };
          } else if (option && typeof option === "object") {
            return {
              label: option.label?.trim() || `Option ${optIndex + 1}`,
              value:
                option.value ||
                option.label?.toLowerCase().replace(/\s+/g, "_") ||
                `option_${optIndex}`,
              color: option.color || null,
              icon: option.icon || null,
            };
          }
          return {
            label: `Option ${optIndex + 1}`,
            value: `option_${optIndex}`,
          };
        });
      }

      // Process validation rules using centralized utility
      const validation = processValidationForAPI(q);

      // Process metadata (non-validation settings)
      const metadata = {
        allowOther: Boolean(q.metadata?.allowOther),
        randomizeOptions: Boolean(q.metadata?.randomizeOptions),
        allowMultipleRows: Boolean(q.metadata?.allowMultipleRows),
        defaultValue: q.metadata?.defaultValue || null,
      };

      // Process target and marks fields
      let target = undefined;
      let marks = undefined;

      if (q.target !== undefined && q.target !== null && q.target !== "") {
        const targetNum = parseFloat(q.target);
        if (!isNaN(targetNum)) {
          // For percentage questions, clamp target between 0-100
          if (q.type === "percentage") {
            target = Math.max(0, Math.min(100, targetNum));
          } else {
            target = targetNum >= 0 ? targetNum : undefined;
          }
        }
      }

      if (q.marks !== undefined && q.marks !== null && q.marks !== "") {
        const marksNum = parseFloat(q.marks);
        if (!isNaN(marksNum) && marksNum >= 0) {
          marks = marksNum;
        }
      }

      return {
        title: q.title?.trim() || `Question ${index + 1}`,
        type: q.type,
        options: processedOptions,
        required: Boolean(q.required),
        placeholder: q.placeholder?.trim() || "",
        description: q.description?.trim() || "",
        helpText: q.helpText?.trim() || "",
        validation: Object.keys(validation).length > 0 ? validation : undefined,
        target,
        marks,
        order: index,
        section: q.section?.trim() || "",
        conditional: q.conditional || undefined,
        metadata,
      };
    });

    // Process template settings (preserve existing if not provided)
    const settings = {
      ...existingTemplate.settings,
      theme:
        formData.settings?.theme ||
        existingTemplate.settings?.theme ||
        "default",
      showProgressBar:
        formData.settings?.showProgressBar !== undefined
          ? Boolean(formData.settings.showProgressBar)
          : Boolean(existingTemplate.settings?.showProgressBar ?? true),
      allowSaveAndContinue:
        formData.settings?.allowSaveAndContinue !== undefined
          ? Boolean(formData.settings.allowSaveAndContinue)
          : Boolean(existingTemplate.settings?.allowSaveAndContinue),
      showQuestionNumbers:
        formData.settings?.showQuestionNumbers !== undefined
          ? Boolean(formData.settings.showQuestionNumbers)
          : Boolean(existingTemplate.settings?.showQuestionNumbers ?? true),
      questionsPerPage:
        formData.settings?.questionsPerPage !== undefined
          ? Math.max(0, parseInt(formData.settings.questionsPerPage) || 0)
          : existingTemplate.settings?.questionsPerPage || 0,
      allowMultipleSubmissions:
        formData.settings?.allowMultipleSubmissions !== undefined
          ? Boolean(formData.settings.allowMultipleSubmissions)
          : Boolean(
              existingTemplate.settings?.allowMultipleSubmissions ?? true
            ),
      requireAuthentication:
        formData.settings?.requireAuthentication !== undefined
          ? Boolean(formData.settings.requireAuthentication)
          : Boolean(existingTemplate.settings?.requireAuthentication),
      allowAnonymous:
        formData.settings?.allowAnonymous !== undefined
          ? Boolean(formData.settings.allowAnonymous)
          : Boolean(existingTemplate.settings?.allowAnonymous ?? true),
      collectRespondentInfo:
        formData.settings?.collectRespondentInfo !== undefined
          ? Boolean(formData.settings.collectRespondentInfo)
          : Boolean(existingTemplate.settings?.collectRespondentInfo),
      notifyOnSubmission:
        formData.settings?.notifyOnSubmission !== undefined
          ? Boolean(formData.settings.notifyOnSubmission)
          : Boolean(existingTemplate.settings?.notifyOnSubmission),
      emailNotifications:
        formData.settings?.emailNotifications !== undefined
          ? Array.isArray(formData.settings.emailNotifications)
            ? formData.settings.emailNotifications.filter(
                (email) => email && typeof email === "string"
              )
            : []
          : existingTemplate.settings?.emailNotifications || [],
      showResponseSummary:
        formData.settings?.showResponseSummary !== undefined
          ? Boolean(formData.settings.showResponseSummary)
          : Boolean(existingTemplate.settings?.showResponseSummary),
      allowResponseEditing:
        formData.settings?.allowResponseEditing !== undefined
          ? Boolean(formData.settings.allowResponseEditing)
          : Boolean(existingTemplate.settings?.allowResponseEditing),
      responseEditTimeLimit:
        formData.settings?.responseEditTimeLimit !== undefined
          ? formData.settings.responseEditTimeLimit
            ? Math.max(1, parseInt(formData.settings.responseEditTimeLimit))
            : undefined
          : existingTemplate.settings?.responseEditTimeLimit,
      customThankyouMessage:
        formData.settings?.customThankyouMessage !== undefined
          ? formData.settings.customThankyouMessage?.trim() || ""
          : existingTemplate.settings?.customThankyouMessage || "",
      redirectUrl:
        formData.settings?.redirectUrl !== undefined
          ? formData.settings.redirectUrl?.trim() || ""
          : existingTemplate.settings?.redirectUrl || "",
    };

    // Build update data
    const updateData = {
      feedbackName: formData.feedbackName.trim(),
      description:
        formData.description?.trim() || existingTemplate.description || "",
      category:
        formData.category?.trim() || existingTemplate.category || "general",
      tags:
        formData.tags !== undefined
          ? Array.isArray(formData.tags)
            ? formData.tags
                .filter((tag) => tag && typeof tag === "string")
                .map((tag) => tag.trim().toLowerCase())
            : []
          : existingTemplate.tags || [],
      questions: processedQuestions,
      settings,
      status: formData.status || existingTemplate.status,
      visibility: formData.visibility || existingTemplate.visibility,
      allowedRoles:
        formData.allowedRoles !== undefined
          ? Array.isArray(formData.allowedRoles)
            ? formData.allowedRoles
            : []
          : existingTemplate.allowedRoles,
      allowedUsers:
        formData.allowedUsers !== undefined
          ? Array.isArray(formData.allowedUsers)
            ? formData.allowedUsers
            : []
          : existingTemplate.allowedUsers,
      allowedCompanies:
        formData.allowedCompanies !== undefined
          ? Array.isArray(formData.allowedCompanies)
            ? formData.allowedCompanies
            : []
          : existingTemplate.allowedCompanies,
      updatedBy: formData.updatedBy || formData.createdBy,
    };

    const updatedTemplate = await FeedbackTemplate.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      { path: "createdBy", select: "name email" },
      { path: "updatedBy", select: "name email" },
      { path: "allowedUsers", select: "name email" },
      { path: "allowedCompanies", select: "name" },
    ]);

    if (!updatedTemplate) {
      return NextResponse.json(
        { success: false, error: "Feedback template not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Feedback template updated successfully",
      result: updatedTemplate,
    });
  } catch (error) {
    console.error("Error updating feedback template:", error);

    if (error.name === "ValidationError") {
      const validationErrors = Object.keys(error.errors).map((key) => ({
        field: key,
        message: error.errors[key].message,
      }));

      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: validationErrors,
        },
        { status: 400 }
      );
    }

    if (error.name === "CastError") {
      return NextResponse.json(
        { success: false, error: "Invalid template ID format" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to update feedback template",
      },
      { status: 500 }
    );
  }
}
export async function DELETE(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Template ID is required" },
        { status: 400 }
      );
    }

    const deletedTemplate = await FeedbackTemplate.findByIdAndUpdate(
      id,
      {
        removed: true,
        deletedBy: searchParams.get("deletedBy"),
      },
      { new: true }
    );

    if (!deletedTemplate) {
      return NextResponse.json(
        { success: false, error: "Feedback template not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Feedback template deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting feedback template:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to delete feedback template",
      },
      { status: 500 }
    );
  }
}
