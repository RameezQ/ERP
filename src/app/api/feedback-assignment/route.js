import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import FeedbackAssignments from "@/models/FeedbackAssignments";
import Employee from "@/models/User";
import FeedbackTemplate from "@/models/FeedbackTemplate";
import company from "@/models/Company";
import { ObjectId } from "mongodb";
import notificationService from "@/services/notificationService";
import { buildCompanyFilter } from "@/lib/apiHelpers";

// GET - Fetch feedback assignments
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const companyFilter = buildCompanyFilter(request, "companyId");
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    const search = searchParams.get("search") || "";
    const employeeId = searchParams.get("employeeId");
    const feedbackTemplateId = searchParams.get("feedbackTemplateId");
    const status = searchParams.get("status");
    const companyId = searchParams.get("companyId") || session.user.companyId;

    const query = {
      // company: companyId,
      // removed: { $ne: true },
    };
    if (companyFilter) {
      Object.assign(query, companyFilter);
    }
if (employeeId && employeeId !== "all") {
  query.employee = new ObjectId(employeeId);
}

    if (feedbackTemplateId) {
      query.feedbackTemplate = new ObjectId(feedbackTemplateId);
    }

    if (status) {
      query.status = status;
    }

    // Search functionality
    let employeeIds = [];
    if (search) {
      const employees = await Employee.find({
        company: companyId,
        $or: [
          { firstName: { $regex: search, $options: "i" } },
          { lastName: { $regex: search, $options: "i" } },
          { employeeId: { $regex: search, $options: "i" } },
        ],
      }).select("_id");
      employeeIds = employees.map((emp) => emp._id);

      if (employeeIds.length > 0) {
        query.$or = [
          { employee: { $in: employeeIds } },
          { notes: { $regex: search, $options: "i" } },
        ];
      } else {
        query.notes = { $regex: search, $options: "i" };
      }
    }

    const skip = (page - 1) * limit;
    console.log("Final query:", query);
    let assignments = await FeedbackAssignments.find(query)
      .populate({
        path: "employee",
        select: "firstName lastName employeeId department designation avatar",
        match: { removed: { $ne: true } }, // Only include non-removed employees
      })
      .populate({
        path: "feedbackTemplate",
        select: "feedbackName category description status",
        match: { isDeleted: { $ne: true } }, // Only include non-deleted templates
      })
      .populate("assignedBy", "name email")
      .populate("company", "companyName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Filter out assignments with removed employees or deleted templates
    assignments = assignments.filter((a) => a.employee && a.feedbackTemplate);

    const total = await FeedbackAssignments.countDocuments(query);
    console.log(assignments.length, "assignments length");
    return NextResponse.json({
      success: true,
      data: assignments,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalCount: total,
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching feedback assignments:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback assignments" },
      { status: 500 }
    );
  }
}

// POST - Create new feedback assignment
export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const data = await request.json();
    const {
      employeeId,
      feedbackTemplateId,
      daysOfWeek,
      submissionFrequency = "daily",
      dueTime = "17:00",
      startDate,
      endDate,
      allowLateSubmission = true,
      reminderSettings,
      notificationSettings,
      notes,
      priority = "medium",
      employeeNotificationSettings,
      reportingTo,
      company,
    } = data;
    console.log(employeeId);
    // Validate required fields
    if (
      !employeeId ||
      !feedbackTemplateId ||
      !daysOfWeek ||
      daysOfWeek.length === 0
    ) {
      return NextResponse.json(
        { error: "Employee, feedback template, and days of week are required" },
        { status: 400 }
      );
    }

    if (!company) {
      return NextResponse.json(
        { error: "Company is required" },
        { status: 400 }
      );
    }

    // Validate feedback template exists
    const feedbackTemplate = await FeedbackTemplate.findOne({
      _id: feedbackTemplateId,
      isDeleted: { $ne: true },
    });
    if (!feedbackTemplate) {
      return NextResponse.json(
        { error: "Feedback template not found or has been deleted" },
        { status: 404 }
      );
    }

    // Handle bulk assignment
    if (employeeId === "all") {
      const allEmployees = await Employee.find({
        company: company,
        removed: { $ne: true },
      });
      console.log(allEmployees.length,"all employees");
      let assignedCount = 0;
      const errors = [];

      for (const emp of allEmployees) {
        try {
          console.log(emp,"check emp");
          // Check for existing active assignment
          const existingAssignment = await FeedbackAssignments.findOne({
            employee: emp._id,
            feedbackTemplate: feedbackTemplateId,
            $or: [
              { isDeleted: { $exists: false } },
              { isDeleted: { $ne: true } },
            ],
          });

          if (existingAssignment) {
            continue; 
          }

          const assignment = new FeedbackAssignments({
            employee: emp._id,
            feedbackTemplate: feedbackTemplateId,
            assignedBy: session.user.id,
            daysOfWeek,
            submissionFrequency,
            dueTime,
            startDate: startDate ? new Date(startDate) : new Date(),
            endDate: endDate ? new Date(endDate) : null,
            reportingTo,
            allowLateSubmission,
            reminderSettings: {
              enabled: reminderSettings?.enabled ?? true,
              reminderTime: reminderSettings?.reminderTime || "09:00",
              reminderDaysBefore: reminderSettings?.reminderDaysBefore || 0,
            },
            employeeNotificationSettings: {
              email: employeeNotificationSettings?.email ?? true,
              inApp: employeeNotificationSettings?.inApp ?? true,
              whatsapp: employeeNotificationSettings?.whatsapp ?? false,
            },
            notes,
            priority,
            company: company,
            status: "active",
            isDeleted: false,
          });

          const savedAssignment = await assignment.save();
          assignedCount++;

          // Send notification
          await notificationService.saveByMethod({
            sender: session.user.id,
            receivers: emp._id,
            category: "feedback",
            title: "Feedback Assigned",
            message: `You have been assigned a new feedback: ${feedbackTemplate.feedbackName}`,
            type: "info",
            link: `/feedbacks/view/${savedAssignment._id}`,
            companyId: company,
          });
        } catch (err) {
          console.error(`Failed to assign to employee ${emp._id}:`, err);
          errors.push(emp._id);
        }
      }

      return NextResponse.json(
        {
          success: true,
          message: `Feedback assigned to ${assignedCount} employees successfully`,
          assignedCount,
          errors: errors.length > 0 ? errors : undefined,
        },
        { status: 201 }
      );
    }

    // Validate employee exists
    const employee = await Employee.findOne({ _id: employeeId });
    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Check for existing active assignment
    const existingAssignment = await FeedbackAssignments.findOne({
      employee: employeeId,
      feedbackTemplate: feedbackTemplateId,
      $or: [{ isDeleted: { $exists: false } }, { isDeleted: { $ne: true } }],
    });

    if (existingAssignment) {
      return NextResponse.json(
        {
          error: "This employee is already assigned to this feedback template",
        },
        { status: 400 }
      );
    }

    // Create assignment
    const assignment = new FeedbackAssignments({
      employee: employeeId,
      feedbackTemplate: feedbackTemplateId,
      assignedBy: session.user.id,
      daysOfWeek,
      submissionFrequency,
      dueTime,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
      reportingTo, // Fixed: using the correct variable name
      allowLateSubmission,
      reminderSettings: {
        enabled: reminderSettings?.enabled ?? true,
        reminderTime: reminderSettings?.reminderTime || "09:00",
        reminderDaysBefore: reminderSettings?.reminderDaysBefore || 0,
      },
      employeeNotificationSettings: {
        email: employeeNotificationSettings?.email ?? true,
        inApp: employeeNotificationSettings?.inApp ?? true,
        whatsapp: employeeNotificationSettings?.whatsapp ?? false,
      },
      notes,
      priority,
      company: company,
      status: "active", 
      isDeleted: false,
    });

    const savedAssignment = await assignment.save();

    // Populate the saved assignment for response
    await savedAssignment.populate(
      "employee",
      "firstName lastName employeeId department designation avatar"
    );
    await savedAssignment.populate({
      path: "feedbackTemplate",
      select: "feedbackName category description status",
      match: { isDeleted: { $ne: true } },
    });
    await savedAssignment.populate("assignedBy", "name email");

    await notificationService.saveByMethod({
      sender: session.user.id,
      receivers: employeeId,
      category: "feedback",
      title: "Feedback Assigned",
      message: `You have been assigned a new feedback: ${feedbackTemplate.feedbackName}`,
      type: "info",
      link: `/feedbacks/view/${savedAssignment._id}`,
      companyId: company,
    });
    return NextResponse.json(
      {
        success: true,
        data: savedAssignment,
        message: "Feedback assignment created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating feedback assignment:", error);
    return NextResponse.json(
      { error: "Failed to create feedback assignment" },
      { status: 500 }
    );
  }
}
