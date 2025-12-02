import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import { processValidationForAPI } from "@/utils/reportValidation";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Pagination parameters
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { removed: false };
    if (search) {
      query.$or = [
        { feedbackName: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ];
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    // Execute queries in parallel for better performance
    const [feedbackTemplates, totalCount] = await Promise.all([
      FeedbackTemplate.find(query)
        .populate("createdBy", "name email")
        .populate("updatedBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      FeedbackTemplate.countDocuments(query),
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
      success: true,
      result: feedbackTemplates,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? page + 1 : null,
        prevPage: hasPrevPage ? page - 1 : null,
      },
      meta: {
        count: feedbackTemplates.length,
        search: search || null,
        sortBy,
        sortOrder,
      },
    });
  } catch (error) {
    console.error("GET /api/feedback-templates error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();

    const formData = await request.json();

    // Debug: Log received data
    console.log("=== API CREATE DEBUG ===");
    console.log("Received formData:", JSON.stringify(formData, null, 2));
    console.log(
      "Questions with validation:",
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

    if (!formData.createdBy) {
      return NextResponse.json(
        { success: false, error: "Creator information is required" },
        { status: 400 }
      );
    }

    // Process and validate questions with enhanced structure
    console.log("Processing questions...");
    const processedQuestions = formData.questions.map((q, index) => {
      console.log(`Processing question ${index + 1}:`, {
        title: q.title,
        type: q.type,
        target: q.target,
        marks: q.marks,
        validation: q.validation,
      });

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

      console.log(`Question ${index + 1} processed validation:`, validation);
      console.log(`Question ${index + 1} processed target:`, target);
      console.log(`Question ${index + 1} processed marks:`, marks);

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

    console.log(
      "All questions processed. Final processed questions:",
      processedQuestions.map((q) => ({
        title: q.title,
        type: q.type,
        target: q.target,
        marks: q.marks,
        validation: q.validation,
      }))
    );

    // Process template settings
    const settings = {
      theme: formData.settings?.theme || "default",
      showProgressBar: Boolean(formData.settings?.showProgressBar ?? true),
      allowSaveAndContinue: Boolean(formData.settings?.allowSaveAndContinue),
      showQuestionNumbers: Boolean(
        formData.settings?.showQuestionNumbers ?? true
      ),
      questionsPerPage: Math.max(
        0,
        parseInt(formData.settings?.questionsPerPage) || 0
      ),
      allowMultipleSubmissions: Boolean(
        formData.settings?.allowMultipleSubmissions ?? true
      ),
      requireAuthentication: Boolean(formData.settings?.requireAuthentication),
      allowAnonymous: Boolean(formData.settings?.allowAnonymous ?? true),
      collectRespondentInfo: Boolean(formData.settings?.collectRespondentInfo),
      notifyOnSubmission: Boolean(formData.settings?.notifyOnSubmission),
      emailNotifications: Array.isArray(formData.settings?.emailNotifications)
        ? formData.settings.emailNotifications.filter(
            (email) => email && typeof email === "string"
          )
        : [],
      showResponseSummary: Boolean(formData.settings?.showResponseSummary),
      allowResponseEditing: Boolean(formData.settings?.allowResponseEditing),
      responseEditTimeLimit: formData.settings?.responseEditTimeLimit
        ? Math.max(1, parseInt(formData.settings.responseEditTimeLimit))
        : undefined,
      customThankyouMessage:
        formData.settings?.customThankyouMessage?.trim() || "",
      redirectUrl: formData.settings?.redirectUrl?.trim() || "",
    };

    // Build template data with enhanced structure
    const templateData = {
      feedbackName: formData.feedbackName.trim(),
      description: formData.description?.trim() || "",
      category: formData.category?.trim() || "general",
      tags: Array.isArray(formData.tags)
        ? formData.tags
            .filter((tag) => tag && typeof tag === "string")
            .map((tag) => tag.trim().toLowerCase())
        : [],
      questions: processedQuestions,
      settings,
      status: formData.status || "draft",
      visibility: formData.visibility || "private",
      allowedRoles: Array.isArray(formData.allowedRoles)
        ? formData.allowedRoles
        : [],
      allowedUsers: Array.isArray(formData.allowedUsers)
        ? formData.allowedUsers
        : [],
      allowedCompanies: Array.isArray(formData.allowedCompanies)
        ? formData.allowedCompanies
        : [],
      createdBy: formData.createdBy,
      stats: {
        totalViews: 0,
        totalSubmissions: 0,
        completionRate: 0,
        averageTimeToComplete: 0,
      },
    };

    const newTemplate = new FeedbackTemplate(templateData);
    const savedTemplate = await newTemplate.save();

    // Populate references for response
    await savedTemplate.populate([
      { path: "createdBy", select: "name email" },
      { path: "allowedUsers", select: "name email" },
      { path: "allowedCompanies", select: "name" },
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Feedback template created successfully",
        result: savedTemplate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating feedback template:", error);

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

    if (error.name === "MongoError" || error.name === "MongoServerError") {
      if (error.code === 11000) {
        return NextResponse.json(
          {
            success: false,
            error: "A feedback template with this name already exists",
          },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create feedback template",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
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

    const formData = await request.json();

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

    const processedQuestions = formData.questions.map((q, index) => ({
      ...q,
      order: q.order || index + 1,
      required: q.required || false,
    }));

    const updateData = {
      feedbackName: formData.feedbackName.trim(),
      questions: processedQuestions,
      updatedBy: formData.updatedBy,
    };

    const updatedTemplate = await FeedbackTemplate.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate("createdBy updatedBy", "name email");

    if (!updatedTemplate) {
      return NextResponse.json(
        { success: false, error: "Feedback template not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Feedback template updated successfully",
      data: updatedTemplate,
    });
  } catch (error) {
    console.error("Error updating feedback template:", error);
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
