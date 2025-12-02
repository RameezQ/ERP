import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payslip from "@/models/Payslip";
import Payrun from "@/models/Payrun";
import mongoose from "mongoose";

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function round2(n) {
  const num = Number(n || 0);
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function normalizeLines(lines) {
  return (Array.isArray(lines) ? lines : [])
    .map((l) => {
      const normalized = {
        name: (l?.name || "").toString().trim() || "Custom",
        amount: Math.max(0, toNum(l?.amount)),
      };
      // Preserve additional fields like type, days, rate for deductions
      if (l?.type) normalized.type = l.type;
      if (l?.days != null) normalized.days = toNum(l.days);
      if (l?.rate != null) normalized.rate = toNum(l.rate);
      if (l?.metadata) normalized.metadata = l.metadata;
      return normalized;
    })
    .filter((l) => toNum(l.amount) >= 0);
}

function summarizeTotals(slips) {
  const totals = (slips || []).reduce(
    (acc, s) => {
      const base = toNum(s.baseSalary);
      const earn = (s.allowances || []).reduce(
        (a, e) => a + toNum(e.amount),
        0
      );
      const ded = (s.deductions || []).reduce((a, d) => a + toNum(d.amount), 0);
      acc.gross += base + earn;
      acc.deductions += ded;
      acc.net += base + earn - ded;
      return acc;
    },
    { employees: slips?.length || 0, gross: 0, deductions: 0, net: 0 }
  );
  totals.gross = round2(totals.gross);
  totals.deductions = round2(totals.deductions);
  totals.net = round2(totals.net);
  return totals;
}

function detectChanges(oldSlip, newData) {
  const changes = {};
  const changedFields = [];

  // Check base salary change
  if (toNum(oldSlip.baseSalary) !== toNum(newData.baseSalary)) {
    changes.baseSalary = {
      from: toNum(oldSlip.baseSalary),
      to: toNum(newData.baseSalary),
    };
    changedFields.push(
      `Base Salary: ${changes.baseSalary.from} → ${changes.baseSalary.to}`
    );
  }

  // Check allowances changes
  const oldAllowances = oldSlip.allowances || [];
  const newAllowances = newData.allowances || [];
  if (JSON.stringify(oldAllowances) !== JSON.stringify(newAllowances)) {
    changes.allowances = { from: oldAllowances, to: newAllowances };
    const oldTotal = oldAllowances.reduce((a, e) => a + toNum(e.amount), 0);
    const newTotal = newAllowances.reduce((a, e) => a + toNum(e.amount), 0);
    changedFields.push(`Allowances Total: ${oldTotal} → ${newTotal}`);
  }

  // Check deductions changes
  const oldDeductions = oldSlip.deductions || [];
  const newDeductions = newData.deductions || [];
  if (JSON.stringify(oldDeductions) !== JSON.stringify(newDeductions)) {
    changes.deductions = { from: oldDeductions, to: newDeductions };
    const oldTotal = oldDeductions.reduce((a, d) => a + toNum(d.amount), 0);
    const newTotal = newDeductions.reduce((a, d) => a + toNum(d.amount), 0);
    changedFields.push(`Deductions Total: ${oldTotal} → ${newTotal}`);
  }

  // Check net change
  if (toNum(oldSlip.net) !== toNum(newData.net)) {
    changes.net = { from: toNum(oldSlip.net), to: toNum(newData.net) };
    changedFields.push(`Net Pay: ${changes.net.from} → ${changes.net.to}`);
  }

  return {
    changes,
    summary: changedFields.join(", ") || "No changes detected",
  };
}

export async function PATCH(req, { params }) {
  try {
    await dbConnect();
    const { id } = (await params) || {};
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid payslip id" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const baseSalary = Math.max(0, toNum(body?.baseSalary));
    const allowances = normalizeLines(body?.allowances);
    const deductions = normalizeLines(body?.deductions);
    const updatedBy = body?.updatedBy; // Get updater info from request
    const updaterName = body?.updaterName; // Get updater name from request

    // Debug logging
    console.log("[Payslip Update] Received updatedBy:", updatedBy);
    console.log("[Payslip Update] Received updaterName:", updaterName);

    // Recalculate net on server for integrity
    const earnTotal = allowances.reduce((a, e) => a + toNum(e.amount), 0);
    const dedTotal = deductions.reduce((a, d) => a + toNum(d.amount), 0);
    const gross = round2(baseSalary + earnTotal);
    const net = round2(gross - dedTotal);

    // Ensure slip exists and is not removed; read payrun for totals update
    const existing = await Payslip.findOne({ _id: id, removed: false });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Payslip not found" },
        { status: 404 }
      );
    }

    // Detect what changed before updating
    const { changes, summary } = detectChanges(existing, {
      baseSalary,
      allowances,
      deductions,
      net,
    });

    // Only create changelog entry if there are actual changes
    if (Object.keys(changes).length > 0 && updatedBy) {
      console.log(
        "[Payslip Update] Creating changelog entry with changes:",
        Object.keys(changes)
      );
      const changelogEntry = {
        userId: updatedBy,
        userName: updaterName || "Unknown User",
        action: "updated",
        timestamp: new Date(),
        changes,
        summary,
      };

      // Add to changelog array
      if (!existing.changelog) {
        existing.changelog = [];
      }
      existing.changelog.push(changelogEntry);

      // Mark as manually modified
      existing.isManuallyModified = true;

      console.log(
        "[Payslip Update] Changelog entry added. Total entries:",
        existing.changelog.length
      );
    } else {
      console.log(
        "[Payslip Update] No changelog entry created. Changes:",
        Object.keys(changes).length,
        "updatedBy:",
        updatedBy
      );
    }

    existing.baseSalary = baseSalary;
    existing.allowances = allowances;
    existing.deductions = deductions;
    existing.net = net;
    // Store who updated the payslip
    if (updatedBy) {
      existing.updatedBy = updatedBy;
      console.log("[Payslip Update] Set updatedBy to:", updatedBy);
    }
    await existing.save();
    console.log("[Payslip Update] Payslip saved successfully");

    // Recompute payrun totals to keep aggregate consistent
    const payrunId = existing.payrun;
    const allSlips = await Payslip.find({
      payrun: payrunId,
      removed: false,
    }).lean();
    const totals = summarizeTotals(allSlips);
    await Payrun.findByIdAndUpdate(payrunId, { totals });

    const updated = existing.toObject();
    return NextResponse.json({ success: true, payslip: updated, totals });
  } catch (error) {
    console.error("PATCH /api/payroll/payslips/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
