import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { calculatePayroll } from "@/services/payrollService";
import Payrun from "@/models/Payrun";
import Fine from "@/models/Fine";
import Payslip from "@/models/Payslip";
import mongoose from "mongoose";
import "@/models/Company";
import "@/models/Department";
import "@/models/Designation";

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();

    const { month, year, employeeIds } = body || {};
    if (!month || !year) {
      return NextResponse.json(
        { success: false, error: " month and year are required" },
        { status: 400 }
      );
    }

    // If payrun exists for this company/month and is DRAFT, update it
    const existing = await Payrun.findOne({
      // company: companyId,
      year,
      month,
      removed: false,
    });

    // If exists and is not DRAFT, return it without modification
    if (existing && existing.status !== "DRAFT") {
      const count = await Payslip.countDocuments({
        payrun: existing._id,
        removed: false,
      });
      const withCount = {
        ...existing.toObject(),
        totals: { ...(existing.totals || {}), employees: count },
      };
      return NextResponse.json({
        success: true,
        payrun: withCount,
        message: "Payrun already finalized",
      });
    }

    // Calculate in-memory first
    const computed = await calculatePayroll({
      // companyId,
      month,
      year,
      employeeIds,
    });

    let payrunDoc;

    if (existing) {
      // Update existing DRAFT payrun
      existing.periodStart = computed.periodStart;
      existing.periodEnd = computed.periodEnd;
      existing.totals = computed.totals;
      existing.note = computed.note;
      payrunDoc = await existing.save();

      // Delete old slips for this payrun and recreate
      await Payslip.deleteMany({ payrun: existing._id });
    } else {
      // Create new payrun
      payrunDoc = await Payrun.create({
        // company: companyId,
        year: computed.year,
        month: computed.month,
        periodStart: computed.periodStart,
        periodEnd: computed.periodEnd,
        status: "DRAFT",
        totals: computed.totals,
        note: computed.note,
      });
    }

    const slips = (computed.payslips || []).map((s) => ({
      payrun: payrunDoc._id,
      // company: companyId,
      employeeRef: s._id && mongoose.isValidObjectId(s._id) ? s._id : undefined,
      employee: s.employee,
      baseSalary: s.baseSalary,
      allowances: s.allowances,
      deductions: s.deductions,
      net: s.net,
      status: "DRAFT",
      details: s.details,
      currency: s.details?.currency || "PKR",
      workingDays: s.workingDays,
    }));

    // Debug: Log first slip's deductions to verify type/days/rate are present
    if (slips.length > 0 && slips[0].deductions?.length > 0) {
      console.log(
        "[Payroll Run] Sample deduction before save:",
        JSON.stringify(slips[0].deductions[0], null, 2)
      );
    }

    if (slips.length) {
      await Payslip.insertMany(slips);

      // Debug: Verify what was actually saved to database
      const savedSlip = await Payslip.findOne({ payrun: payrunDoc._id }).lean();
      if (savedSlip?.deductions?.length > 0) {
        console.log(
          "[Payroll Run] Sample deduction after save:",
          JSON.stringify(savedSlip.deductions[0], null, 2)
        );
      }
    }

    const saved = payrunDoc.toObject();

    // Reload payslips to return with response
    const payslips = await Payslip.find({
      payrun: saved._id,
      removed: false,
    }).lean();
    const payrun = { ...saved, payslips };
    return NextResponse.json({ success: true, payrun });
  } catch (error) {
    console.error("POST /api/payroll/run error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
