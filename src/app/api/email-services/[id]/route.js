// src/app/api/email-services/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailService from "@/models/EmailService";
import { updateEmailServiceSchema } from "@/lib/schemas/emailService";

// GET /api/email-services/[id] - Get specific email service
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { success: false, error: "Company ID is required" },
        { status: 400 }
      );
    }

    const service = await EmailService.findOne({
      _id: id,
      company: companyId,
    })
      .populate("company", "companyName")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!service) {
      return NextResponse.json(
        { success: false, error: "Email service not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: service,
    });
  } catch (error) {
    console.error("GET /api/email-services/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch email service" },
      { status: 500 }
    );
  }
}

// PUT /api/email-services/[id] - Update email service
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();

    const validatedData = updateEmailServiceSchema.parse({
      ...body,
      serviceId: id,
    });

    const {
      serviceName,
      description,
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

    // Find existing service
    const existingService = await EmailService.findOne({
      _id: id,
      company: validatedData.companyId,
    });

    if (!existingService) {
      return NextResponse.json(
        { success: false, error: "Email service not found" },
        { status: 404 }
      );
    }

    // If setting as default, remove default from all other services
    if (isDefault) {
      await EmailService.updateMany(
        { company: validatedData.companyId, _id: { $ne: id } },
        { $set: { "status.isDefault": false } }
      );
    }

    // Build update object
    const updateData = {
      updatedBy: body.updatedBy,
    };

    if (serviceName) updateData.serviceName = serviceName.trim();
    if (description !== undefined) updateData.description = description?.trim();
    if (emailConfig) updateData.emailConfig = emailConfig;
    if (isDefault !== undefined) updateData["status.isDefault"] = isDefault;
    if (isActive !== undefined) updateData["status.isActive"] = isActive;

    // Update connection settings based on service type
    if (smtpConfig && existingService.serviceType === "smtp") {
      updateData["connectionSettings.smtp"] = {
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        requireTLS: smtpConfig.requireTLS,
      };
      updateData["connectionSettings.auth"] = {
        user: smtpConfig.user,
        password: smtpConfig.password,
      };
    }

    if (gmailConfig && existingService.serviceType === "gmail") {
      updateData["connectionSettings.auth"] = {
        user: gmailConfig.user,
        password: gmailConfig.password,
      };
    }

    if (outlookConfig && existingService.serviceType === "outlook") {
      updateData["connectionSettings.auth"] = {
        user: outlookConfig.user,
        password: outlookConfig.password,
      };
    }

    if (awsSesConfig && existingService.serviceType === "aws-ses") {
      updateData["connectionSettings.awsSes"] = awsSesConfig;
    }

    if (sendGridConfig && existingService.serviceType === "sendgrid") {
      updateData["connectionSettings.sendGrid"] = sendGridConfig;
    }

    if (mailgunConfig && existingService.serviceType === "mailgun") {
      updateData["connectionSettings.mailgun"] = mailgunConfig;
    }

    // Update service
    const updatedService = await EmailService.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate("company", "companyName")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      data: updatedService,
      message: "Email service updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/email-services/[id] error:", error);

    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to update email service" },
      { status: 500 }
    );
  }
}

// DELETE /api/email-services/[id] - Delete email service
export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { success: false, error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Find and delete service
    const service = await EmailService.findOneAndDelete({
      _id: id,
      company: companyId,
    });

    if (!service) {
      return NextResponse.json(
        { success: false, error: "Email service not found" },
        { status: 404 }
      );
    }

    // If deleted service was default, make another service default
    if (service.status.isDefault) {
      const remainingServices = await EmailService.find({
        company: companyId,
        "status.isActive": true,
      });

      if (remainingServices.length > 0) {
        remainingServices[0].status.isDefault = true;
        await remainingServices[0].save();
      }
    }

    return NextResponse.json({
      success: true,
      message: "Email service deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/email-services/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete email service" },
      { status: 500 }
    );
  }
}
