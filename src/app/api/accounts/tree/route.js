// app/api/accounts/tree/route.js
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
    // Validate companyId exists
    // if (!session.user.companyId) {
    //   console.log("No company ID in session:", session.user);
    //   return NextResponse.json(
    //     { error: "Company ID not found in session" },
    //     { status: 400 }
    //   );
    // }

    // console.log("Using companyId:", session.user.companyId);

    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get("includeInactive") === "true";
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Get chart of accounts tree
    const treeData = await Account.getChartOfAccountsTree(
      companyId,
      includeInactive
    );

    return NextResponse.json({
      success: true,
      tree: treeData,
    });
  } catch (error) {
    console.error("Chart of accounts tree error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
