import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Fine from "@/models/Fine";
import User from "@/models/User";
import Employee from "@/models/User";

import dbConnect from "@/lib/dbConnect";
import { getServerSession } from "@/lib/auth";
import { notificationService } from "@/services/notificationService";

// GET /api/fine - List fines with filtering
export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;
    const status = searchParams.get("status");
    const employeeId = searchParams.get("employeeId");
    const fineCategory = searchParams.get("fineCategory");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const search = searchParams.get("search");

    // Build query
    const query = {
      removed: false,
      // companyId: user.company,
    };

    if (status && status !== "ALL") {
      query.status = status;
    }

    if (employeeId) {
      query.employeeId = employeeId;
    }

    if (fineCategory && fineCategory !== "ALL") {
      query.fineCategory = fineCategory;
    }

    if (startDate || endDate) {
      query.fineDate = {};
      if (startDate) query.fineDate.$gte = new Date(startDate);
      if (endDate) query.fineDate.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { employeeName: { $regex: search, $options: "i" } },
        { employeeIdNumber: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { fineCategory: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [fines, total] = await Promise.all([
      Fine.find(query)
        .populate("approvedBy", "firstName lastName")
        .populate("paidBy", "firstName lastName")
        .populate("createdBy", "firstName lastName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Fine.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      fines,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching fines:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/fine - Create new fine
export async function POST(request) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      employeeId,
      employeeName,
      employeeIdNumber,
      fineCategory,
      description,
      amount,
      currency = "PKR",
      fineDate,
      dueDate,
      department,
      designation,
    } = body;

    // Validate required fields
    if (
      !employeeId ||
      !employeeName ||
      !employeeIdNumber ||
      !fineCategory ||
      !description ||
      !amount ||
      !dueDate
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get employee to verify companyId
    const employee = await Employee.findById(employeeId).lean();
    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    // Create fine
    const fine = new Fine({
      employeeId,
      employeeName,
      employeeIdNumber,
      fineCategory,
      description,
      amount: parseFloat(amount),
      currency,
      fineDate: fineDate ? new Date(fineDate) : new Date(),
      dueDate: new Date(dueDate),
      department,
      designation,
      companyId: employee.company,
      createdBy: session.user.id,
    });

    await fine.save();

    // Populate the created fine for response
    await fine.populate("createdBy", "firstName lastName");

    // Send notification if fine is approved
    if (fine.status === "Approved") {
      try {
        await notificationService.saveByMethod({
          sender: session.user.id,
          receivers: [fine.employeeId],
          title: "New Fine Assigned",
          type: "warning",
          link: `/hr/fine?id=${fine._id}`,
          deliver: true,
          message: `A new fine has been assigned to you: ${fine.description}. Amount: ${fine.amount} ${fine.currency}`,
          companyId: employee.companyId,
        });
      } catch (notifyErr) {
        console.error("Failed to send fine creation notification:", notifyErr);
        // Don't fail the request if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      fine,
      message: "Fine created successfully",
    });
  } catch (error) {
    console.error("Error creating fine:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
