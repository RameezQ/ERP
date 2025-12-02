import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Deduction from "@/models/Deduction";

export async function GET(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const deduction = await Deduction.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();
    if (!deduction) {
      return NextResponse.json(
        { success: false, error: "Deduction not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, deduction });
  } catch (error) {
    console.error("GET /api/payroll/deductions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const {
      name,
      type = "Fixed",
      value,
      currency = "PKR",
      active = true,
      updatedBy,
      addInSalary = true,
      // New day-based fields
      daysBased = false,
      workingDays = [],
      ratePerDay = 0,
    } = body;

    const existing = await Deduction.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Deduction not found" },
        { status: 404 }
      );
    }

    // Validation based on daysBased
    if (daysBased) {
      if (!Array.isArray(workingDays) || workingDays.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Working days are required for day-based deductions",
          },
          { status: 400 }
        );
      }
      if (typeof ratePerDay === "undefined" || ratePerDay < 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Valid rate per day is required for day-based deductions",
          },
          { status: 400 }
        );
      }
    } else {
      if (!name || typeof value === "undefined") {
        return NextResponse.json(
          {
            success: false,
            error: "Name and value are required for standard deductions",
          },
          { status: 400 }
        );
      }
    }

    if (name) {
      const duplicate = await Deduction.findOne({
        _id: { $ne: id },
        companyId: existing.companyId,
        name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
        removed: false,
      });
      if (duplicate) {
        return NextResponse.json(
          { success: false, error: "Deduction with same name exists" },
          { status: 409 }
        );
      }
    }

    const updateData = {
      name: name?.trim(),
      type,
      value: daysBased ? 0 : value,
      currency,
      active,
      updatedBy,
      addInSalary,
      daysBased,
      workingDays: daysBased ? workingDays : [],
      ratePerDay: daysBased ? ratePerDay : 0,
    };

    const updated = await Deduction.findByIdAndUpdate(id, updateData, {
      new: true,
    })
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      deduction: updated,
      message: "Deduction updated",
    });
  } catch (error) {
    console.error("PUT /api/payroll/deductions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const { deletedBy } = body || {};

    const existing = await Deduction.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Deduction not found" },
        { status: 404 }
      );
    }

    await Deduction.findByIdAndUpdate(id, {
      removed: true,
      deletedBy,
      active: false,
      updatedAt: new Date(),
    });
    return NextResponse.json({ success: true, message: "Deduction deleted" });
  } catch (error) {
    console.error("DELETE /api/payroll/deductions/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
