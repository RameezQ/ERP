import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailTemplate from "@/models/EmailTemplate";
import { getServerSession } from "@/lib/auth";
import { Types } from "mongoose";

export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid template ID",
        },
        { status: 400 }
      );
    }

    const template = await EmailTemplate.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .populate("company", "companyName");

    if (!template) {
      return NextResponse.json(
        {
          success: false,
          error: "Template not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("Email template fetch error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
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

    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid template ID",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const template = await EmailTemplate.findById(id);
    if (!template) {
      return NextResponse.json(
        {
          success: false,
          error: "Template not found",
        },
        { status: 404 }
      );
    }

    const updateData = {
      ...body,
      updatedBy: session.user.id,
      version: template.version + 1,
      updatedAt: new Date(),
    };

    const updatedTemplate = await EmailTemplate.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      data: updatedTemplate,
    });
  } catch (error) {
    console.error("Email template update error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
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

    const { id } = await params;
    await EmailTemplate.findByIdAndUpdate(id, {
      isActive: false,
      updatedBy: session.user.id,
      deletedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Template deleted successfully",
    });
  } catch (error) {
    console.error("Email template deletion error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
