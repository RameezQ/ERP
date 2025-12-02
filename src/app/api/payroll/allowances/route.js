import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Allowance from "@/models/Allowance";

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

    const allowances = await Allowance.find(filter)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .populate("companyId", "companyName")
      .sort(sort)
      .lean();


    return NextResponse.json({ success: true, allowances });
  } catch (error) {
    console.error("GET /api/payroll/allowances error:", error);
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
    console.log("POST allowance - received body:", body);

    const { name, type = "Fixed", value, active = true, currency = "PKR", companyId, createdBy } = body;

    if (!name || typeof value === "undefined" || !companyId) {
      console.error("Missing required fields:", { name, value, companyId });
      return NextResponse.json(
        { success: false, error: "name, value and companyId are required" },
        { status: 400 }
      );
    }

    // Check for existing allowance
    const existing = await Allowance.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
      companyId,
      removed: false,
    });

    if (existing) {
      console.log("Duplicate allowance found:", existing);
      return NextResponse.json(
        { success: false, error: "Allowance with same name already exists" },
        { status: 409 }
      );
    }

    // Create the allowance
    const allowanceData = {
      name: name.trim(),
      type,
      value: Number(value),
      currency,
      active,
      companyId,
    };

    // Only add createdBy if it exists
    if (createdBy) {
      allowanceData.createdBy = createdBy;
    }

    console.log("Creating allowance with data:", allowanceData);

    const created = await Allowance.create(allowanceData);
    console.log("Allowance created:", created);

    // Fetch the created allowance with populated fields
    const allowance = await Allowance.findById(created._id)
      .populate("createdBy", "name email")
      .populate("companyId", "companyName")
      .lean();

    console.log("Populated allowance:", allowance);

    return NextResponse.json(
      { success: true, allowance, message: "Allowance created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/payroll/allowances error:", error);
    console.error("Error stack:", error.stack);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}