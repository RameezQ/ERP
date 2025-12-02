import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import LeaveType from "@/models/LeaveType";
import { getServerSession } from "@/lib/auth";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const company = searchParams.get("company");
    const removed = searchParams.get("removed");
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 10;
    const allTypes = searchParams.get("allTypes"); // New parameter to get all leave types

    // Build query
    const query = {};
    // Only filter by company if not requesting all types
    // Temporarily disable removed filtering to see all data
    // if (removed !== null) query.removed = removed === "true";
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    console.log("🔍 Leave types query:", query, { allTypes, company, removed });

    // Calculate pagination
    const skip = (page - 1) * pageSize;

    // Fetch leave types
    const leaveTypes = await LeaveType.find(query)
      .populate("company", "companyName")
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean();

    console.log(
      "📋 Found leave types:",
      leaveTypes.map((lt) => ({
        id: lt._id,
        title: lt.title,
        company: lt.company,
        removed: lt.removed,
        totalDays: lt.totalDays,
      }))
    );
    console.log(query);

    // Get total count
    const total = await LeaveType.countDocuments(query);

    console.log("📊 Leave types summary:", {
      query,
      foundCount: leaveTypes.length,
      totalInDB: total,
      pageSize,
      page,
    });

    return NextResponse.json({
      success: true,
      data: leaveTypes,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("Error fetching leave types:", error);
    return NextResponse.json(
      { success: false, error: error.message },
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
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      totalDays,
      company,
      isPaid,
      requiresApproval,
      carryForward,
      maxCarryForwardDays,
    } = body;

    // Validate required fields
    if (!title || !company || totalDays === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: "Title, company, and total days are required",
        },
        { status: 400 }
      );
    }

    // Check if leave type already exists
    const existing = await LeaveType.findOne({
      title: { $regex: `^${title}$`, $options: "i" },
      company,
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Leave type with this title already exists" },
        { status: 409 }
      );
    }

    // Create new leave type
    const leaveType = await LeaveType.create({
      title: title.trim(),
      description: description?.trim() || "",
      totalDays,
      company,
      isPaid: isPaid !== false,
      requiresApproval: requiresApproval !== false,
      carryForward: carryForward === true,
      maxCarryForwardDays: carryForward === true ? maxCarryForwardDays : 0,
      createdBy: session.user.id,
    });

    const populated = await leaveType.populate([
      { path: "company", select: "companyName" },
      { path: "createdBy", select: "name email" },
    ]);

    return NextResponse.json(
      {
        success: true,
        data: populated,
        message: "Leave type created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating leave type:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const body = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID is required" },
        { status: 400 }
      );
    }

    // Find and update leave type
    const leaveType = await LeaveType.findByIdAndUpdate(
      id,
      {
        ...body,
        updatedBy: session.user.id,
      },
      { new: true, runValidators: true }
    ).populate([
      { path: "company", select: "companyName" },
      { path: "createdBy", select: "name email" },
      { path: "updatedBy", select: "name email" },
    ]);

    if (!leaveType) {
      return NextResponse.json(
        { success: false, error: "Leave type not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: leaveType,
      message: "Leave type updated successfully",
    });
  } catch (error) {
    console.error("Error updating leave type:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const session = await getServerSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID is required" },
        { status: 400 }
      );
    }

    const leaveType = await LeaveType.findByIdAndDelete(id);

    if (!leaveType) {
      return NextResponse.json(
        { success: false, error: "Leave type not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Leave type deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting leave type:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
