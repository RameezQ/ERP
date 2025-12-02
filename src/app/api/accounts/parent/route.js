// app/api/accounts/parent/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import Account from "@/models/Account";
import dbConnect from "@/lib/dbConnect";

export async function GET(req) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const accountType = searchParams.get("type");
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    let query = {
      companyId: companyId,
      isActive: true,
    };

    // If specific account type is requested, filter by it
    if (accountType && accountType !== "all") {
      query.accountType = accountType;
    }

    const accounts = await Account.find(query)
      .select("accountName accountCode accountType level parentAccount")
      .populate("parentAccount", "accountName accountCode")
      .sort({ accountCode: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      accounts,
    });
  } catch (error) {
    console.error("Parent accounts fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
