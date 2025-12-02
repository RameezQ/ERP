// src/app/api/email-services/test/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { testConnectionSchema } from "@/lib/schemas/emailService";
import { emailServiceManager } from "@/services/emailService";

// POST /api/email-services/test - Test email service connection
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    console.log("Test email request body:", body);

    const validatedData = testConnectionSchema.parse(body);
    console.log("Validated data:", validatedData);

    const { companyId, serviceId, testEmail } = validatedData;

    // Test connection
    console.log("Starting connection test for service:", serviceId);
    const connectionResult = await emailServiceManager.testConnection(
      companyId,
      serviceId
    );
    console.log("Connection test result:", connectionResult);

    if (!connectionResult.success) {
      console.error("Connection test failed:", connectionResult.error);
      return NextResponse.json(
        {
          success: false,
          error: connectionResult.error,
        },
        { status: 400 }
      );
    }

    // Send test email
    console.log("Starting test email send to:", testEmail);
    const emailResult = await emailServiceManager.sendEmail({
      companyId,
      serviceId,
      to: testEmail,
      subject: "Email Service Test - Connection Successful",
      text: `This is a test email to verify your email service configuration.

Service Details:
- Service ID: ${serviceId}
- Test Time: ${new Date().toISOString()}
- Status: Connection Successful

If you received this email, your email service is working correctly!

Best regards,
GMS Team`,
    });
    console.log("Email send result:", emailResult);

    return NextResponse.json({
      success: true,
      message: "Email service test completed successfully",
      connectionTest: connectionResult,
      emailTest: emailResult,
    });
  } catch (error) {
    console.error("POST /api/email-services/test error:", error);

    if (error.name === "ZodError") {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Email service test failed" },
      { status: 500 }
    );
  }
}
