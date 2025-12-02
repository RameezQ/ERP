import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Fine from "@/models/Fine";
import User from "@/models/User";

import { getServerSession } from "@/lib/auth";
import { notificationService } from "@/services/notificationService";

// GET /api/fine/[id] - Get single fine
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const user = await User.findById(session.user.id).lean();
    if (!user?.company) {
      return NextResponse.json(
        { error: "User company not found" },
        { status: 400 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid fine ID" }, { status: 400 });
    }

    const fine = await Fine.findOne({
      _id: id,
      removed: false,
      companyId: user.company,
    })
      .populate("approvedBy", "firstName lastName")
      .populate("paidBy", "firstName lastName")
      .populate("createdBy", "firstName lastName")
      .populate("updatedBy", "firstName lastName")
      .lean();

    if (!fine) {
      return NextResponse.json({ error: "Fine not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      fine,
    });
  } catch (error) {
    console.error("Error fetching fine:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT /api/fine/[id] - Update fine
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const user = await User.findById(session.user.id).lean();
    if (!user?.company) {
      return NextResponse.json(
        { error: "User company not found" },
        { status: 400 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid fine ID" }, { status: 400 });
    }

    const body = await request.json();
    const updateData = {};

    // Fields that can be updated
    const allowedFields = [
      "fineCategory",
      "description",
      "amount",
      "currency",
      "status",
      "fineDate",
      "dueDate",
      "paidDate",
      "department",
      "designation",
    ];

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        if (field === "amount") {
          updateData[field] = parseFloat(body[field]);
        } else if (
          ["fineDate", "dueDate", "paidDate"].includes(field) &&
          body[field]
        ) {
          updateData[field] = new Date(body[field]);
        } else {
          updateData[field] = body[field];
        }
      }
    });

    // Handle status-specific updates
    if (body.status === "Approved" && !updateData.approvedBy) {
      updateData.approvedBy = session.user.id;
      updateData.approvedAt = new Date();
    }

    if (body.status === "Paid" && !updateData.paidBy) {
      updateData.paidBy = session.user.id;
      updateData.paidDate = new Date();
    }

    updateData.updatedBy = session.user.id;

    const fine = await Fine.findOneAndUpdate(
      {
        _id: id,
        removed: false,
        companyId: user.company,
      },
      updateData,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("approvedBy", "firstName lastName")
      .populate("paidBy", "firstName lastName")
      .populate("createdBy", "firstName lastName")
      .populate("updatedBy", "firstName lastName");

    if (!fine) {
      return NextResponse.json({ error: "Fine not found" }, { status: 404 });
    }

    // Send notification if status was changed to Approved
    if (body.status === "Approved") {
      try {
        await notificationService.saveByMethod({
          sender: session.user.id,
          receivers: [fine.employeeId],
          title: "Fine Approved",
          type: "info",
          link: `/hr/fine?id=${fine._id}`,
          deliver: true,
          message: `Your fine for ${fine.description} has been approved. Amount: ${fine.amount} ${fine.currency}`,

          companyId: user.company,
        });
      } catch (notifyErr) {
        console.error("Failed to send fine approval notification:", notifyErr);
        // Don't fail the request if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      fine,
      message: "Fine updated successfully",
    });
  } catch (error) {
    console.error("Error updating fine:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/fine/[id] - Soft delete fine
export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's company
    const user = await User.findById(session.user.id).lean();
    if (!user?.company) {
      return NextResponse.json(
        { error: "User company not found" },
        { status: 400 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid fine ID" }, { status: 400 });
    }

    const fine = await Fine.findOneAndUpdate(
      {
        _id: id,
        removed: false,
        companyId: user.company,
      },
      {
        removed: true,
        updatedBy: session.user.id,
      },
      { new: true }
    );

    if (!fine) {
      return NextResponse.json({ error: "Fine not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Fine deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting fine:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
