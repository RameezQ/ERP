// app/api/accounts/[id]/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import Account from "@/models/Account";
import dbConnect from "@/lib/dbConnect";

export async function DELETE(req, { params }) {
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

    const resolvedParams = await params;
    const accountId = resolvedParams.id;

    // Find the account to delete
    const account = await Account.findOne({
      _id: accountId,
      companyId: companyId,
    });

    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    // Check if account has children
    const hasChildren = await Account.exists({
      parentAccount: accountId,
      companyId: companyId,
    });

    if (hasChildren) {
      return NextResponse.json(
        {
          error:
            "Cannot delete account that has child accounts. Delete child accounts first.",
        },
        { status: 400 }
      );
    }

    // Check if account has transactions (you might want to add this check later)
    // const hasTransactions = await Transaction.exists({ accountId: accountId });
    // if (hasTransactions) {
    //   return NextResponse.json(
    //     { error: "Cannot delete account that has transactions" },
    //     { status: 400 }
    //   );
    // }

    // Delete the account
    await Account.findByIdAndDelete(accountId);

    return NextResponse.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Account delete error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req, { params }) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const resolvedParams = await params;
    const accountId = resolvedParams.id;
    const body = await req.json();
    const {
      accountType,
      detailType,
      accountName,
      accountCode,
      parentAccount,
      description,
      isActive,
      taxReporting,
      companyId,
    } = body;

    // Validate required fields
    if (
      !accountType ||
      !detailType ||
      !accountName ||
      !accountCode ||
      !companyId
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Find the account to update
    const existingAccount = await Account.findOne({
      _id: accountId,
      companyId: companyId,
    });

    if (!existingAccount) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    // Check if account code is being changed and if it conflicts
    if (existingAccount.accountCode !== accountCode) {
      const codeExists = await Account.findOne({
        accountCode,
        companyId: companyId,
        _id: { $ne: accountId }, // Exclude current account
      });

      if (codeExists) {
        return NextResponse.json(
          { error: "Account code already exists" },
          { status: 400 }
        );
      }
    }

    // Validate parent account if provided
    if (parentAccount && parentAccount !== "none") {
      // Prevent circular reference (account cannot be its own parent)
      if (parentAccount === accountId) {
        return NextResponse.json(
          { error: "Account cannot be its own parent" },
          { status: 400 }
        );
      }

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

      // Prevent making a parent account a child of its own descendant
      const isDescendant = await checkIfDescendant(accountId, parentAccount);
      if (isDescendant) {
        return NextResponse.json(
          { error: "Cannot make account a child of its own descendant" },
          { status: 400 }
        );
      }
    }

    // Update the account
    const updatedAccount = await Account.findByIdAndUpdate(
      accountId,
      {
        accountType,
        detailType,
        accountName: accountName.trim(),
        accountCode: accountCode.trim(),
        parentAccount: parentAccount === "none" ? null : parentAccount,
        description: description?.trim() || "",
        isActive: isActive !== false,
        taxReporting: taxReporting === true,
        updatedBy: session.user.id,
      },
      { new: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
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

// Helper function to check if an account is a descendant of another
async function checkIfDescendant(accountId, potentialAncestorId) {
  const account = await Account.findById(accountId);
  if (!account || !account.parentAccount) {
    return false;
  }

  if (account.parentAccount.toString() === potentialAncestorId) {
    return true;
  }

  return checkIfDescendant(account.parentAccount, potentialAncestorId);
}
