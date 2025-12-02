// src/app/api/email-services/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailService from "@/models/EmailService";
import {
  createEmailServiceSchema,
  emailServiceQuerySchema,
} from "@/lib/schemas/emailService";
import { emailServiceManager } from "@/services/emailService";

// GET /api/email-services - Get all email services for a company
export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const queryData = Object.fromEntries(searchParams);

    // Parse and validate query parameters
    const validatedQuery = emailServiceQuerySchema.parse({
      companyId: queryData.companyId,
      serviceType: queryData.serviceType,
      isActive:
        queryData.isActive === "true"
          ? true
          : queryData.isActive === "false"
          ? false
          : undefined,
      page: queryData.page ? parseInt(queryData.page) : 1,
      limit: queryData.limit ? parseInt(queryData.limit) : 10,
    });

    const { companyId, serviceType, isActive, page, limit } = validatedQuery;

    // Build filter
    const filter = { company: companyId };
    if (serviceType) filter.serviceType = serviceType;
    if (isActive !== undefined) filter["status.isActive"] = isActive;

    // Get paginated results
    const skip = (page - 1) * limit;
    const services = await EmailService.find(filter)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort({ "status.isDefault": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await EmailService.countDocuments(filter);

    return NextResponse.json({
      success: true,
      data: services,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/email-services error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

// POST /api/email-services - Create new email service
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const validatedData = createEmailServiceSchema.parse(body);

    const {
      companyId,
      serviceName,
      description,
      serviceType,
      emailConfig,
      smtpConfig,
      gmailConfig,
      outlookConfig,
      awsSesConfig,
      sendGridConfig,
      mailgunConfig,
      isDefault,
      isActive,
    } = validatedData;

    // Check if a service with the same name already exists for this company
    const existingService = await EmailService.findOne({
      company: companyId,
      serviceName: { $regex: new RegExp(`^${serviceName.trim()}$`, "i") },
      "status.isActive": true,
    });

    if (existingService) {
      return NextResponse.json(
        { success: false, error: "A service with this name already exists" },
        { status: 409 }
      );
    }

    // If this is set as default, remove default from all other services
    if (isDefault) {
      await EmailService.updateMany(
        { company: companyId },
        { $set: { "status.isDefault": false } }
      );
    }

    // Build connection settings based on service type
    let connectionSettings = {};

    switch (serviceType) {
      case "smtp":
      case "custom":
        connectionSettings = {
          smtp: {
            host: smtpConfig.host,
            port: smtpConfig.port,
            secure: smtpConfig.secure,
            requireTLS: smtpConfig.requireTLS,
          },
          auth: {
            user: smtpConfig.user,
            password: smtpConfig.password, // Will be encrypted by pre-save hook
          },
        };
        break;

      case "gmail":
        connectionSettings = {
          auth: {
            user: gmailConfig.user,
            password: gmailConfig.password, // Will be encrypted by pre-save hook
          },
        };
        break;

      case "outlook":
        connectionSettings = {
          auth: {
            user: outlookConfig.user,
            password: outlookConfig.password, // Will be encrypted by pre-save hook
          },
        };
        break;

      case "aws-ses":
        connectionSettings = {
          awsSes: {
            region: awsSesConfig.region,
            accessKeyId: awsSesConfig.accessKeyId, // Will be encrypted by pre-save hook
            secretAccessKey: awsSesConfig.secretAccessKey, // Will be encrypted by pre-save hook
            sourceArn: awsSesConfig.sourceArn,
          },
        };
        break;

      case "sendgrid":
        connectionSettings = {
          sendGrid: {
            apiKey: sendGridConfig.apiKey, // Will be encrypted by pre-save hook
          },
        };
        break;

      case "mailgun":
        connectionSettings = {
          mailgun: {
            apiKey: mailgunConfig.apiKey, // Will be encrypted by pre-save hook
            domain: mailgunConfig.domain,
            host: mailgunConfig.host,
          },
        };
        break;
    }

    // Create email service
    const newService = await EmailService.create({
      company: companyId,
      serviceName: serviceName.trim(),
      description: description?.trim(),
      serviceType,
      connectionSettings,
      emailConfig,
      status: {
        isActive: isActive !== undefined ? isActive : true,
        isDefault: isDefault || false,
      },
      createdBy: body.createdBy, // Should be passed from authenticated user
    });

    // Populate references for response
    const populatedService = await EmailService.findById(newService._id)
      .populate("company", "companyName")
      .populate("createdBy", "name email");

    return NextResponse.json(
      {
        success: true,
        data: populatedService,
        message: "Email service created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/email-services error:", error);

    if (error.name === "ZodError") {
      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: error.errors || error.issues || [],
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to create email service" },
      { status: 500 }
    );
  }
}
