// src/app/api/email-services/send/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { sendEmailSchema, bulkEmailSchema } from "@/lib/schemas/emailService";
import { emailServiceManager } from "@/services/emailService";

// POST /api/email-services/send - Send email
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const isBulk = Array.isArray(body.emails);

    let result;

    if (isBulk) {
      // Bulk email sending
      const validatedData = bulkEmailSchema.parse(body);
      result = await emailServiceManager.sendBulkEmails(validatedData);
    } else {
      // Single email sending
      const validatedData = sendEmailSchema.parse(body);
      console.log("Sending email:", validatedData);
      result = await emailServiceManager.sendEmail(validatedData);
    }

    return NextResponse.json({
      success: true,
      data: result,
      message: isBulk ? "Bulk emails processed" : "Email sent successfully",
    });
  } catch (error) {
    console.error("POST /api/email-services/send error:", error);

    if (error.name === "ZodError") {
      return NextResponse.json(
        {
          success: false,
          error: error.errors?.[0]?.message || "Validation error",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to send email" },
      { status: 500 }
    );
  }
}
