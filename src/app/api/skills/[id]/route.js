import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Skill from "@/models/Skill";

// GET /api/setup/skills/[id]
export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    const skill = await Skill.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    if (!skill) {
      return NextResponse.json(
        { success: false, error: "Skill not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, skill });
  } catch (error) {
    console.error("GET /api/setup/skills/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch skill", message: error.message },
      { status: 500 }
    );
  }
}

// PUT /api/setup/skills/[id]
export async function PUT(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { title, updatedBy } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    const existing = await Skill.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Skill not found" },
        { status: 404 }
      );
    }

    const duplicate = await Skill.findOne({
      title: { $regex: new RegExp(`^${title}$`, "i") },
      _id: { $ne: id },
    });
    if (duplicate) {
      return NextResponse.json(
        { success: false, error: "Skill with this title already exists" },
        { status: 409 }
      );
    }

    const updated = await Skill.findByIdAndUpdate(
      id,
      { title: title.trim(), updatedBy, updatedAt: new Date() },
      { new: true }
    )
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({ success: true, message: "Skill updated successfully", skill: updated });
  } catch (error) {
    console.error("PUT /api/setup/skills/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update skill", message: error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/setup/skills/[id]
export async function DELETE(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { deletedBy } = body;

    const existing = await Skill.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Skill not found" },
        { status: 404 }
      );
    }

    await Skill.findByIdAndUpdate(id, {
      removed: true,
      deletedBy,
      deletedAt: new Date(),
    });

    return NextResponse.json({ success: true, message: "Skill deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/setup/skills/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete skill", message: error.message },
      { status: 500 }
    );
  }
}

