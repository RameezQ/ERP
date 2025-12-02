import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Designation from "@/models/Designation";
// import { auth } from "@/auth"; // Commented out for now

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Build query
    const query = { removed: false };
    if (search) {
      query.title = { $regex: search, $options: "i" };
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    const designations = await Designation.find(query)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort(sort)
      .lean();

    return NextResponse.json({
      success: true,
      designations,
    });
  } catch (error) {
    console.error("GET /api/setup/designations error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    // const session = await auth(); // Commented out for now
    // if (!session) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    // }

    await dbConnect();

    const body = await request.json();
    const { title, createdBy } = body;

    // Validation
    if (!title) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    // Check if designation already exists
    const existingDesignation = await Designation.findOne({
      title: { $regex: new RegExp(`^${title.trim()}$`, "i") },
      removed: false,
    });

    if (existingDesignation) {
      return NextResponse.json(
        { success: false, error: "Designation already exists" },
        { status: 409 }
      );
    }

    const created = await Designation.create({
      title: title.trim(),
      createdBy: createdBy, // || session.user.id, // Commented out session ref
    });

    const newDesignation = await Designation.findById(created._id).populate(
      "createdBy",
      "name email"
    );

    return NextResponse.json(
      {
        success: true,
        designation: newDesignation,
        message: "Designation created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/setup/designations error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
