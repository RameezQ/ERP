// app/api/accounts/codes/route.js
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
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    const accounts = await Account.find({
      companyId: companyId,
    })
      .select("accountCode")
      .lean();

    const codes = accounts
      .map((account) => account.accountCode)
      .filter(Boolean) // Remove any null/undefined codes
      .sort();

    return NextResponse.json({
      success: true,
      codes,
    });
  } catch (error) {
    console.error("Account codes fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
