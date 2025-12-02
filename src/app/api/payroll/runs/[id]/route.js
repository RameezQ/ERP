import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payrun from "@/models/Payrun";
import Payslip from "@/models/Payslip";
import mongoose from "mongoose";

export async function GET(req, { params }) {
  try {
    await dbConnect();
    const { id } = (await params) || {};
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid payrun id" },
        { status: 400 }
      );
    }

    // Get search query and filters from URL
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const statusFilter = searchParams.get("status")?.trim() || "";
    const companyFilter = searchParams.get("company")?.trim() || "";
    const departmentFilter = searchParams.get("department")?.trim() || "";

    const payrun = await Payrun.findById(id).lean();
    if (!payrun || payrun.removed) {
      return NextResponse.json(
        { success: false, error: "Payrun not found" },
        { status: 404 }
      );
    }

    let payslipsRaw = await Payslip.find({ payrun: id, removed: false })
      .populate(
        "employeeRef",
        "grossSalary firstName name lastName employeeId _id company bankDetails department signature"
      )
      .populate("payrun", "month year")
      .populate("approvedBy", "name email signature avatar")
      .lean();

    // Filter payslips based on search query
    if (search) {
      const searchLower = search.toLowerCase();
      payslipsRaw = payslipsRaw.filter((slip) => {
        const firstName =
          slip.employee?.firstName?.toLowerCase() ||
          slip.employeeRef?.firstName?.toLowerCase() ||
          "";
        const lastName =
          slip.employee?.lastName?.toLowerCase() ||
          slip.employeeRef?.lastName?.toLowerCase() ||
          "";
        const fullName = `${firstName} ${lastName}`.trim();
        const employeeId =
          slip.employee?.employeeId?.toLowerCase() ||
          slip.employeeRef?.employeeId?.toLowerCase() ||
          "";

        return (
          fullName.includes(searchLower) || employeeId.includes(searchLower)
        );
      });
    }

    // Filter by status
    if (statusFilter) {
      payslipsRaw = payslipsRaw.filter((slip) => slip.status === statusFilter);
    }

    // Filter by company
    if (companyFilter) {
      const companyLower = companyFilter.toLowerCase();
      payslipsRaw = payslipsRaw.filter((slip) => {
        const companyId = String(
          slip.employeeRef?.company || slip.company || ""
        );
        return companyId.toLowerCase().includes(companyLower);
      });
    }

    // Filter by department
    if (departmentFilter) {
      const deptLower = departmentFilter.toLowerCase();
      payslipsRaw = payslipsRaw.filter((slip) => {
        const dept =
          slip.details?.department?.toLowerCase() ||
          slip.employeeRef?.department?.toLowerCase() ||
          "";
        return dept.includes(deptLower);
      });
    }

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
    const { id } = (await params) || {};
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid payrun id" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const status = body?.status;
    const approvedBy = body?.approvedBy;
    const approverName = body?.approverName;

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

    // Save approval info when approving
    if (status === "APPROVED" && approvedBy) {
      payrun.approvedBy = approvedBy;
      payrun.approvedAt = new Date();
      payrun.approverName = approverName || "Unknown User";
    }

    await payrun.save();

    // Cascade status to payslips for aligned states
    // Only propagate statuses that exist on Payslip
    if (["DRAFT", "APPROVED", "PAID"].includes(status)) {
      await Payslip.updateMany(
        { payrun: id, removed: false },
        {
          $set: {
            status,
            approvedBy,
            approverName,
            approvedAt: payrun.approvedAt,
          },
        }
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
