import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ShareDriveFolder from "@/models/ShareDriveFolder";
import { getServerSession } from "@/lib/auth";

// GET - Fetch a single folder by ID
export async function GET(request, { params }) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const folder = await ShareDriveFolder.findOne({
      _id: id,
      isDeleted: false,
    })
      .populate("createdBy", "name email displayName")
      .populate("parentFolder", "name path _id")
      .populate("sharedWith.userId", "name email displayName");

    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }

    // Check permissions
    const hasAccess =
      folder.visibility === "public" ||
      folder.createdBy._id.toString() === session.user.id ||
      folder.sharedWith.some(
        (share) => share.userId._id.toString() === session.user.id
      );

    if (!hasAccess) {
      return NextResponse.json(
        { error: "You don't have permission to view this folder" },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: folder });
  } catch (error) {
    console.error("Error fetching folder:", error);
    return NextResponse.json(
      { error: "Failed to fetch folder", details: error.message },
      { status: 500 }
    );
  }
}
