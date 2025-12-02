import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import HrSetting from "@/models/hrSetting";
import { getServerSession } from "@/lib/auth";

export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    await dbConnect();
    const { id } = await params; // Fix: await params first

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID parameter is required" },
        { status: 400 }
      );
    }

    const settings = await HrSetting.findOne({
      $or: [
        { _id: id }, // Find by settings ID
        { company: id }, // Find by company ID
      ],
      isActive: true,
    })
      .populate("company", "companyName email")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    if (!settings) {
      return NextResponse.json(
        { success: false, error: "HR settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("GET /api/setup/hr/setting/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID parameter is required" },
        { status: 400 }
      );
    }
    console.log("Updating settings with body:", body);
    const settings = await HrSetting.findByIdAndUpdate(
      id,
      {
        ...body,
        updatedAt: new Date(),
        createdBy: session.user.id,
      },
      { new: true, runValidators: true }
    )
      .populate("company", "companyName email")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!settings) {
      return NextResponse.json(
        { success: false, error: "HR settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      settings,
      message: "HR settings updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/setup/hr/setting/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params; // Fix: await params first

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID parameter is required" },
        { status: 400 }
      );
    }

    // Soft delete - set isActive to false
    const settings = await HrSetting.findByIdAndUpdate(
      id,
      {
        isActive: false,
        updatedBy: "68831f1d108e8b4dac13ce1b", // Get from session/auth
        updatedAt: new Date(),
      },
      { new: true }
    );

    if (!settings) {
      return NextResponse.json(
        { success: false, error: "HR settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "HR settings deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/setup/hr/setting/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
