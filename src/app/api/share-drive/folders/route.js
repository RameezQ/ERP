import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ShareDriveFolder from "@/models/ShareDriveFolder";
import ShareDrive from "@/models/ShareDrive";
import { getServerSession } from "@/lib/auth";

// GET - Fetch all folders
export async function GET(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const parentId = searchParams.get("parentId");
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const query = {
      isDeleted: includeDeleted ? undefined : false,
    };

    // Filter by parent folder
    if (parentId && parentId !== "root") {
      query.parentFolder = parentId;
    } else if (parentId === "root") {
      query.parentFolder = null;
    }

    // Show folders that are either public or created by the user or shared with the user
    query.$or = [
      { visibility: "public" },
      { createdBy: session.user.id },
      { "sharedWith.userId": session.user.id },
    ];

    const folders = await ShareDriveFolder.find(query)
      .populate("createdBy", "name email displayName")
      .populate("parentFolder", "name path")
      .populate("sharedWith.userId", "name email displayName")
      .sort({ name: 1 });

    return NextResponse.json({ success: true, data: folders });
  } catch (error) {
    console.error("Error fetching folders:", error);
    return NextResponse.json(
      { error: "Failed to fetch folders", details: error.message },
      { status: 500 }
    );
  }
}

// POST - Create a new folder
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
      parentFolder,
      color,
      icon,
      visibility,
      sharedWith,
    } = body;

    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Folder name is required" },
        { status: 400 }
      );
    }

    // Check if folder with same name exists in parent
    const existingFolder = await ShareDriveFolder.findOne({
      name: name.trim(),
      parentFolder: parentFolder || null,
      isDeleted: false,
    });

    if (existingFolder) {
      return NextResponse.json(
        { error: "A folder with this name already exists in this location" },
        { status: 409 }
      );
    }

    // Build folder path
    let path = name.trim();
    if (parentFolder) {
      const parent = await ShareDriveFolder.findById(parentFolder);
      if (parent) {
        path = `${parent.path}/${name.trim()}`;
      }
    }

    const newFolder = await ShareDriveFolder.create({
      name: name.trim(),
      description,
      parentFolder: parentFolder || null,
      path,
      color: color || "#3B82F6",
      icon: icon || "folder",
      visibility: visibility || "private",
      sharedWith: sharedWith || [],
      createdBy: session.user.id,
      company: session.user.companyId,
    });

    const populatedFolder = await ShareDriveFolder.findById(newFolder._id)
      .populate("createdBy", "name email displayName")
      .populate("parentFolder", "name path")
      .populate("sharedWith.userId", "name email displayName");

    return NextResponse.json(
      { success: true, data: populatedFolder },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating folder:", error);
    return NextResponse.json(
      { error: "Failed to create folder", details: error.message },
      { status: 500 }
    );
  }
}

// PATCH - Update a folder
export async function PATCH(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, description, color, icon, visibility, sharedWith } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Folder ID is required" },
        { status: 400 }
      );
    }

    const folder = await ShareDriveFolder.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }

    // Check permissions
    if (
      folder.createdBy.toString() !== session.user.id &&
      !folder.sharedWith.some(
        (share) =>
          share.userId.toString() === session.user.id &&
          ["edit", "manage"].includes(share.permission)
      )
    ) {
      return NextResponse.json(
        { error: "You don't have permission to edit this folder" },
        { status: 403 }
      );
    }

    // Update folder
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (color) updateData.color = color;
    if (icon) updateData.icon = icon;
    if (visibility) updateData.visibility = visibility;
    if (sharedWith) updateData.sharedWith = sharedWith;

    // If name is changed, update path
    if (name && name.trim() !== folder.name) {
      const oldPath = folder.path;
      const newName = name.trim();

      if (folder.parentFolder) {
        const parent = await ShareDriveFolder.findById(folder.parentFolder);
        updateData.path = parent ? `${parent.path}/${newName}` : newName;
      } else {
        updateData.path = newName;
      }

      // Update paths of all subfolders
      const subfolders = await ShareDriveFolder.find({
        path: new RegExp(`^${oldPath}/`),
      });

      for (const subfolder of subfolders) {
        subfolder.path = subfolder.path.replace(oldPath, updateData.path);
        await subfolder.save();
      }
    }

    const updatedFolder = await ShareDriveFolder.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
      .populate("createdBy", "name email displayName")
      .populate("parentFolder", "name path")
      .populate("sharedWith.userId", "name email displayName");

    return NextResponse.json({ success: true, data: updatedFolder });
  } catch (error) {
    console.error("Error updating folder:", error);
    return NextResponse.json(
      { error: "Failed to update folder", details: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Delete a folder (soft delete)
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
        { error: "Folder ID is required" },
        { status: 400 }
      );
    }

    const folder = await ShareDriveFolder.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }

    // Check permissions
    if (
      folder.createdBy.toString() !== session.user.id &&
      !folder.sharedWith.some(
        (share) =>
          share.userId.toString() === session.user.id &&
          share.permission === "manage"
      )
    ) {
      return NextResponse.json(
        { error: "You don't have permission to delete this folder" },
        { status: 403 }
      );
    }

    // Check if folder has files
    const filesCount = await ShareDrive.countDocuments({
      folder: folder._id.toString(),
    });

    // Check if folder has subfolders
    const subfoldersCount = await ShareDriveFolder.countDocuments({
      parentFolder: folder._id,
      isDeleted: false,
    });

    if (filesCount > 0 || subfoldersCount > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete folder. Please remove all files and subfolders first.",
        },
        { status: 400 }
      );
    }

    // Soft delete
    folder.isDeleted = true;
    folder.deletedAt = new Date();
    folder.deletedBy = session.user.id;
    await folder.save();

    return NextResponse.json({
      success: true,
      message: "Folder deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting folder:", error);
    return NextResponse.json(
      { error: "Failed to delete folder", details: error.message },
      { status: 500 }
    );
  }
}
