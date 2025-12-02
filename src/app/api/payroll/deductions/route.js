import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Deduction from "@/models/Deduction";

export async function GET(req) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const companyId = searchParams.get("companyId");
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const active = searchParams.get("active");

    const filter = { removed: false };
    if (companyId) filter.companyId = companyId;
    if (active === "true") filter.active = true;
    if (active === "false") filter.active = false;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { type: { $regex: search, $options: "i" } },
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    const deductions = await Deduction.find(filter)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .populate("companyId", "companyName")
      .sort(sort)
      .lean();

    return NextResponse.json({ success: true, deductions });
  } catch (error) {
    console.error("GET /api/payroll/deductions error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const {
      name,
      type = "Fixed",
      value,
      currency = "PKR",
      active = true,
      companyId,
      createdBy,
      addInSalary = true,
      // New day-based fields
      daysBased = false,
      workingDays = [],
      ratePerDay = 0,
    } = body;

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
      if (!name || typeof value === "undefined" || !companyId) {
        return NextResponse.json(
          { success: false, error: "name, value and companyId are required" },
          { status: 400 }
        );
      }
    }

    if (!name || !companyId) {
      return NextResponse.json(
        { success: false, error: "name and companyId are required" },
        { status: 400 }
      );
    }

    const existing = await Deduction.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
      // companyId,
      removed: false,
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Deduction with same name already exists" },
        { status: 409 }
      );
    }

    const created = await Deduction.create({
      name: name.trim(),
      type,
      value: daysBased ? 0 : value,
      currency,
      active,
      companyId,
      createdBy,
      addInSalary,
      daysBased,
      workingDays: daysBased ? workingDays : [],
      ratePerDay: daysBased ? ratePerDay : 0,
    });

    const deduction = await Deduction.findById(created._id)
      .populate("createdBy", "name email")
      .lean();

    return NextResponse.json(
      { success: true, deduction, message: "Deduction created" },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/payroll/deductions error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
