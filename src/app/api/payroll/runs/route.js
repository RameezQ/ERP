import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payrun from "@/models/Payrun";
import "@/models/Company";

export async function GET(req) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const companyId = searchParams.get("companyId");
    const year = searchParams.get("year");
    const month = searchParams.get("month");
    const status = searchParams.get("status");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // if (!companyId) {
    //   return NextResponse.json(
    //     { success: false, error: "companyId is required" },
    //     { status: 400 }
    //   );
    // }

    const filter = { removed: false };
    if (year) filter.year = Number(year);
    if (month) filter.month = Number(month);
    if (status && status !== "ALL") filter.status = status;

    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;
    
    const runs = await Payrun.find(filter)
      .populate("company", "companyName")
      .sort(sort)
      .lean();

    return NextResponse.json({ success: true, runs });
  } catch (error) {
    console.error("GET /api/payroll/runs error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
