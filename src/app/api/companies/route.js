// src/app/api/companies/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Company from "@/models/Company";

export async function GET(request) {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Parse search params (optional but recommended for future-proofing)
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const searchFields = ["companyName", "email", "mobileNo", "website"];

    // Build query
    const query = { removed: { $ne: true } };

    if (search) {
      const searchRegex = new RegExp(search, "i");
      query.$or = searchFields.map((field) => ({ [field]: searchRegex }));
    }

    const companies = await Company.find(query)
      .select(
        "companyName email website mobileNo logo brandColor status address regNo ntn taxId uan whatsapp createdAt createdBy brandColor"
      )
      .sort({ companyName: 1 })
      .populate("createdBy", "name");

    return NextResponse.json(companies);
  } catch (error) {
    console.error("Error fetching companies:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
