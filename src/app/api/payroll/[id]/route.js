import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payrun from "@/models/Payrun";
import Payslip from "@/models/Payslip";
import mongoose from "mongoose";

export async function GET(_req, { params }) {
  try {
    await dbConnect();
    const { id } = (await params) || {};
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid payrun id" },
        { status: 400 }
      );
    }

    const payrun = await Payrun.findById(id).lean();
    if (!payrun || payrun.removed) {
      return NextResponse.json(
        { success: false, error: "Payrun not found" },
        { status: 404 }
      );
    }

    const payslipsRaw = await Payslip.find({ payrun: id, removed: false })
      .populate("employeeRef", "grossSalary")
      .populate("payrun", "month year")
      .lean();

    // Attach grossSalary from User schema for convenience
    const payslips = (payslipsRaw || []).map((s) => ({
      ...s,
      employeeGrossSalary: s?.employeeRef?.grossSalary ?? null,
    }));

    return NextResponse.json({
      success: true,
      payrun: { ...payrun, payslips },
    });
  } catch (error) {
    console.error("GET /api/payroll/runs/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req, { params }) {
  try {
    await dbConnect();
    const { id } = params || {};
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid payrun id" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const status = body?.status;
    const allowed = ["DRAFT", "APPROVED", "PAID", "CANCELLED"];
    if (!allowed.includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    const payrun = await Payrun.findById(id);
    if (!payrun || payrun.removed) {
      return NextResponse.json(
        { success: false, error: "Payrun not found" },
        { status: 404 }
      );
    }

    payrun.status = status;
    await payrun.save();

    // Cascade status to payslips for aligned states
    // Only propagate statuses that exist on Payslip
    if (["DRAFT", "APPROVED", "PAID"].includes(status)) {
      await Payslip.updateMany(
        { payrun: id, removed: false },
        { $set: { status } }
      );
    }

    const updated = await Payrun.findById(id).lean();
    const payslips = await Payslip.find({ payrun: id, removed: false }).lean();
    return NextResponse.json({
      success: true,
      payrun: { ...updated, payslips },
    });
  } catch (error) {
    console.error("PATCH /api/payroll/runs/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
