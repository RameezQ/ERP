import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Skill from "@/models/Skill";

// GET /api/setup/skills - List skills
export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const query = { removed: false };
    if (search) {
      query.title = { $regex: search, $options: "i" };
    }

    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    const skills = await Skill.find(query)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort(sort)
      .lean();

    return NextResponse.json({ success: true, skills });
  } catch (error) {
    console.error("GET /api/setup/skills error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// POST /api/setup/skills - Create new skill
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const { title, createdBy } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    const existing = await Skill.findOne({
      title: { $regex: new RegExp(`^${title.trim()}$`, "i") },
      removed: false,
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Skill already exists" },
        { status: 409 }
      );
    }

    const created = await Skill.create({
      title: title.trim(),
      createdBy,
    });

    const newSkill = await Skill.findById(created._id).populate(
      "createdBy",
      "name email"
    );

    return NextResponse.json(
      { success: true, skill: newSkill, message: "Skill created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/setup/skills error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

