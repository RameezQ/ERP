import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Allowance from "@/models/Allowance";

export async function GET(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const allowance = await Allowance.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();
    if (!allowance) {
      return NextResponse.json(
        { success: false, error: "Allowance not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, allowance });
  } catch (error) {
    console.error("GET /api/payroll/allowances/[id] error:", error);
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
    const { name, type, value, currency, active, updatedBy } = body;

    const existing = await Allowance.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Allowance not found" },
        { status: 404 }
      );
    }

    if (name) {
      const duplicate = await Allowance.findOne({
        _id: { $ne: id },
        companyId: existing.companyId,
        name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
        removed: false,
      });
      if (duplicate) {
        return NextResponse.json(
          { success: false, error: "Allowance with same name exists" },
          { status: 409 }
        );
      }
    }

    const updated = await Allowance.findByIdAndUpdate(
      id,
      { name, type, value, currency, active, updatedBy },
      { new: true }
    )
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({ success: true, allowance: updated, message: "Allowance updated" });
  } catch (error) {
    console.error("PUT /api/payroll/allowances/[id] error:", error);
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

    const existing = await Allowance.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Allowance not found" },
        { status: 404 }
      );
    }

    await Allowance.findByIdAndUpdate(id, { removed: true, deletedBy, active: false, updatedAt: new Date() });
    return NextResponse.json({ success: true, message: "Allowance deleted" });
  } catch (error) {
    console.error("DELETE /api/payroll/allowances/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
