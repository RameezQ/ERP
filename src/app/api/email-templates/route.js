// src/app/api/email-templates/route.js
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailTemplate from "@/models/EmailTemplate";
import { getServerSession } from "@/lib/auth";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");
    const category = searchParams.get("category");
    const isActive = searchParams.get("isActive");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search");

    if (!companyId) {
      return NextResponse.json(
        {
          success: false,
          error: "Company ID is required",
        },
        { status: 400 }
      );
    }

    // Build query
    const query = { company: companyId };

    if (category) {
      query.category = category;
    }

    if (isActive !== null) {
      query.isActive = isActive === "true";
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
      ];
    }

    // Get total count
    const total = await EmailTemplate.countDocuments(query);

    // Get paginated results
    const templates = await EmailTemplate.find(query)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      success: true,
      data: templates,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Email templates fetch error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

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
    const {
      company,
      name,
      category,
      subject,
      htmlContent,
      textContent,
      variables,
      isDefault,
      designSettings,
    } = body;

    // Validation
    if (!company || !name || !subject || !htmlContent) {
      return NextResponse.json(
        {
          success: false,
          error: "Required fields missing",
        },
        { status: 400 }
      );
    }

    // If setting as default, unset other defaults in this category
    if (isDefault) {
      await EmailTemplate.updateMany(
        { company, category, isDefault: true },
        { isDefault: false }
      );
    }

    const template = new EmailTemplate({
      company,
      name,
      category,
      subject,
      htmlContent,
      textContent,
      variables: variables || [],
      isDefault: isDefault || false,
      designSettings: designSettings || {},
      createdBy: session.user.id,
      updatedBy: session.user.id,
    });

    await template.save();

    const populatedTemplate = await EmailTemplate.findById(template._id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json(
      {
        success: true,
        data: populatedTemplate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Email template creation error:", error);

    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          error: "A template with this name already exists for this company",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
