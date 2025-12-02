import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ShareDrive from "@/models/ShareDrive";
import { getServerSession } from "@/lib/auth";

// GET - Fetch all files
export async function GET(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const folder = searchParams.get("folder") || "root";
    const visibility = searchParams.get("visibility");
    const search = searchParams.get("search");
    const tags = searchParams.get("tags");

    const query = {
      //   company: session.user.company,
      folder: folder,
    };

    // Filter by visibility
    if (visibility) {
      query.visibility = visibility;
    } else {
      // Show files that are either public or uploaded by the user or shared with the user
      query.$or = [
        { visibility: "public" },
        { uploadedBy: session.user.id },
        { "sharedWith.userId": session.user.id },
      ];
    }

    // Search by name or description
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by tags
    if (tags) {
      const tagArray = tags.split(",");
      query.tags = { $in: tagArray };
    }

    const files = await ShareDrive.find(query)
      .populate("uploadedBy", "name email displayName")
      .populate("sharedWith.userId", "name email displayName")
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: files });
    console.log(files,"files all data")
  } catch (error) {
    console.error("Error fetching files:", error);
    return NextResponse.json(
      { error: "Failed to fetch files", details: error.message },
      { status: 500 }
    );
  }
}

// POST - Upload a new file
export async function POST(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      fileUrl,
      fileKey,
      fileType,
      fileSize,
      folder,
      visibility,
      tags,
      sharedWith,
      expiryDate,
    } = body;

    const newFile = await ShareDrive.create({
      name,
      description,
      fileUrl,
      fileKey,
      fileType,
      fileSize,
      folder: folder || "root",
      visibility: visibility || "private",
      tags: tags || [],
      sharedWith: sharedWith || [],
      uploadedBy: session.user.id,
      company: session.user.company,
      expiryDate,
    });

    const populatedFile = await ShareDrive.findById(newFile._id).populate(
      "uploadedBy",
      "name email"
    );

    return NextResponse.json({ success: true, data: populatedFile });
  } catch (error) {
    console.error("Error creating file:", error);
    return NextResponse.json(
      { error: "Failed to create file", details: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Delete a file
export async function DELETE(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "File ID is required" },
        { status: 400 }
      );
    }

    const file = await ShareDrive.findById(id);

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Check if user has permission to delete
    if (
      file.uploadedBy.toString() !== session.user.id &&
      session.user.role !== "admin"
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await ShareDrive.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json(
      { error: "Failed to delete file", details: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Update file details
export async function PATCH(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, $inc, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "File ID is required" },
        { status: 400 }
      );
    }

    const file = await ShareDrive.findById(id);

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Allow increments (views, downloads) without ownership check
    // But require ownership for other updates
    if (Object.keys(updates).length > 0 || !$inc) {
      // Check if user has permission to update
      if (
        file.uploadedBy.toString() !== session.user.id &&
        session.user.role !== "admin"
      ) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }
    }

    // Build update object
    const updateQuery = {};
    if (Object.keys(updates).length > 0) {
      updateQuery.$set = updates;
    }
    if ($inc) {
      updateQuery.$inc = $inc;
    }

    const updatedFile = await ShareDrive.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    })
      .populate("uploadedBy", "name email displayName")
      .populate("sharedWith.userId", "name email displayName");

    return NextResponse.json({ success: true, data: updatedFile });
  } catch (error) {
    console.error("Error updating file:", error);
    return NextResponse.json(
      { error: "Failed to update file", details: error.message },
      { status: 500 }
    );
  }
}
