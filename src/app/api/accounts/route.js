// app/api/accounts/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import Account from "@/models/Account";
import dbConnect from "@/lib/dbConnect";

export async function POST(req) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await req.json();
    const {
      accountType,
      detailType,
      accountName,
      accountCode,
      openingBalance,
      asOfDate,
      parentAccount,
      description,
      isActive,
      taxReporting,
      companyId,
    } = body;

    // Validate required fields
    if (!accountType || !detailType || !accountName || !accountCode) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate companyId exists
    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Check if account code already exists for this company
    const existingAccount = await Account.findOne({
      accountCode,
      companyId: companyId,
    });

    if (existingAccount) {
      return NextResponse.json(
        { error: `Account code ${accountCode} already exists` },
        { status: 400 }
      );
    }

    // Validate parent account if provided
    if (parentAccount && parentAccount !== "none") {
      const parentExists = await Account.findOne({
        _id: parentAccount,
        companyId: companyId,
      });

      if (!parentExists) {
        return NextResponse.json(
          { error: "Selected parent account does not exist" },
          { status: 400 }
        );
      }
    }

    // Create new account
    const newAccount = new Account({
      accountType,
      detailType,
      accountName: accountName.trim(),
      accountCode: accountCode.trim(),
      openingBalance: parseFloat(openingBalance) || 0,
      asOfDate: new Date(asOfDate),
      parentAccount: parentAccount === "none" ? null : parentAccount,
      description: description?.trim() || "",
      isActive: isActive !== false,
      taxReporting: taxReporting === true,
      companyId: companyId,
      createdBy: session.user.id,
    });

    const savedAccount = await newAccount.save();

    // Populate parent account for response
    await savedAccount.populate("parentAccount", "accountName accountCode");
    await savedAccount.populate("createdBy", "name email");

    return NextResponse.json({
      success: true,
      message: "Account created successfully",
      account: savedAccount,
    });
  } catch (error) {
    console.error("Account creation error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Validate companyId exists
    if (!session.user.companyId) {
      return NextResponse.json(
        { error: "Company ID not found in session" },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const accountType = searchParams.get("type");
    const isActive = searchParams.get("active");
    const search = searchParams.get("search");

    let query = { companyId: session.user.companyId };

    if (accountType && accountType !== "all") {
      query.accountType = accountType;
    }

    if (isActive !== null) {
      query.isActive = isActive === "true";
    }

    if (search) {
      query.$or = [
        { accountName: { $regex: search, $options: "i" } },
        { accountCode: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const accounts = await Account.find(query)
      .populate("parentAccount", "accountName accountCode")
      .populate("createdBy", "name email")
      .sort({ accountCode: 1 });

    return NextResponse.json({
      success: true,
      accounts,
      total: accounts.length,
    });
  } catch (error) {
    console.error("Accounts fetch error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await req.json();
    const { accountId, ...updateData } = body;

    if (!accountId) {
      return NextResponse.json(
        { error: "Account ID is required" },
        { status: 400 }
      );
    }

    // Find account and verify it belongs to the user's company
    const account = await Account.findOne({
      _id: accountId,
      companyId: session.user.companyId,
    });

    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    // Check if new account code conflicts (if being updated)
    if (
      updateData.accountCode &&
      updateData.accountCode !== account.accountCode
    ) {
      const existingAccount = await Account.findOne({
        accountCode: updateData.accountCode,
        companyId: session.user.companyId,
        _id: { $ne: accountId },
      });

      if (existingAccount) {
        return NextResponse.json(
          { error: `Account code ${updateData.accountCode} already exists` },
          { status: 400 }
        );
      }
    }

    // Update account
    const updatedAccount = await Account.findByIdAndUpdate(
      accountId,
      {
        ...updateData,
        lastModifiedBy: session.user.id,
      },
      { new: true, runValidators: true }
    ).populate("parentAccount", "accountName accountCode");

    return NextResponse.json({
      success: true,
      message: "Account updated successfully",
      account: updatedAccount,
    });
  } catch (error) {
    console.error("Account update error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
