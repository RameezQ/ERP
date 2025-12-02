import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailTemplate from "@/models/EmailTemplate";
import User from "@/models/User";
import { getServerSession } from "@/lib/auth";
import { Types } from "mongoose";
import { populateEmailVariables } from "@/lib/emailVariablePopulator";

export async function POST(request) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { templateId, testData, testEmail } = body;

    if (!templateId || !testEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "Template ID and test email are required",
        },
        { status: 400 }
      );
    }

    if (!Types.ObjectId.isValid(templateId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid template ID",
        },
        { status: 400 }
      );
    }

    const template = await EmailTemplate.findById(templateId);
    if (!template) {
      return NextResponse.json(
        {
          success: false,
          error: "Template not found",
        },
        { status: 404 }
      );
    }

    // Auto-populate variables from database based on template category
    const finalVariables = await populateEmailVariables(
      session.user.id,
      template.category,
      testData || {}
    );

    // Replace variables in content
    let processedHtml = template.htmlContent;
    let processedSubject = template.subject;
    console.log("Final variables for template:", finalVariables);

    // Replace all variables in the template
    if (finalVariables) {
      Object.entries(finalVariables).forEach(([key, value]) => {
        const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g");
        processedHtml = processedHtml.replace(regex, value);
        processedSubject = processedSubject.replace(regex, value);
      });
    }

    // Return processed template for preview
    return NextResponse.json({
      success: true,
      data: {
        to: testEmail,
        subject: processedSubject,
        htmlContent: processedHtml,
        textContent: template.textContent,
        variables: finalVariables,
        autoPopulated: Object.keys(finalVariables).filter(
          (key) => !testData || !testData.hasOwnProperty(key)
        ),
      },
      message: "Test email prepared successfully with auto-populated data",
    });
  } catch (error) {
    console.error("Email template test error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
