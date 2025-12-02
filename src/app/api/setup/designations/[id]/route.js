import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Designation from "@/models/Designation";

// GET /api/setup/designations/[id] - Get single designation
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const designation = await Designation.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    if (!designation) {
      return NextResponse.json(
        { success: false, error: "Designation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      designation,
    });
  } catch (error) {
    console.error("GET /api/setup/designations/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch designation",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT /api/setup/designations/[id] - Update designation
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();
    const { title, updatedBy } = body;

    // Validation
    if (!title) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    // Check if designation exists
    const existingDesignation = await Designation.findById(id);
    if (!existingDesignation) {
      return NextResponse.json(
        { success: false, error: "Designation not found" },
        { status: 404 }
      );
    }

    // Check if title already exists (excluding current designation)
    const duplicateDesignation = await Designation.findOne({
      title: { $regex: new RegExp(`^${title}$`, "i") },
      _id: { $ne: id },
    });

    if (duplicateDesignation) {
      return NextResponse.json(
        { success: false, error: "Designation with this title already exists" },
        { status: 409 }
      );
    }

    // Update designation
    const updatedDesignation = await Designation.findByIdAndUpdate(
      id,
      {
        title: title.trim(),
        updatedBy: updatedBy,
        updatedAt: new Date(),
      },
      { new: true }
    )
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      message: "Designation updated successfully",
      designation: updatedDesignation,
    });
  } catch (error) {
    console.error("PUT /api/setup/designations/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update designation",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

// DELETE /api/setup/designations/[id] - Delete designation
export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();
    const { deletedBy } = body;

    // Check if designation exists
    const existingDesignation = await Designation.findById(id);
    if (!existingDesignation) {
      return NextResponse.json(
        { success: false, error: "Designation not found" },
        { status: 404 }
      );
    }

    // Soft delete - mark as removed
    await Designation.findByIdAndUpdate(id, {
      removed: true,
      deletedBy: deletedBy,
      deletedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Designation deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/setup/designations/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete designation",
        message: error.message,
      },
      { status: 500 }
    );
  }
}
