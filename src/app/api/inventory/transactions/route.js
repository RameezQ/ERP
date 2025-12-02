// src/app/api/inventory/transactions/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventoryTransaction from "@/models/InventoryTransaction";
import InventoryItem from "@/models/InventoryItem";
import "@/models/InventorySupplier";
import "@/models/Company";
import "@/models/User";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 20;
    const skip = (page - 1) * pageSize;

    const search = searchParams.get("search") || "";
    const type = searchParams.get("type") || "";
    const item = searchParams.get("item") || "";
    const company = searchParams.get("company") || "";
    const status = searchParams.get("status") || "";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";

    // Build query
    const query = {};

    if (company) {
      query.company = company;
    }

    if (search) {
      query.$or = [
        { transactionNumber: { $regex: search, $options: "i" } },
        { referenceNumber: { $regex: search, $options: "i" } },
        { reason: { $regex: search, $options: "i" } },
      ];
    }

    if (type && type !== "all") {
      query.type = type;
    }

    if (item && item !== "all") {
      query.item = item;
    }

    if (status && status !== "all") {
      query.status = status;
    }

    if (dateFrom || dateTo) {
      query.transactionDate = {};
      if (dateFrom) {
        query.transactionDate.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query.transactionDate.$lte = new Date(dateTo);
      }
    }

    const [transactions, total] = await Promise.all([
      InventoryTransaction.find(query)
        .populate("item", "name itemCode sku unit")
        .populate("supplier", "name code")
        .populate("company", "name")
        .populate("createdBy", "firstName lastName email")
        .populate("approvedBy", "firstName lastName email")
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      InventoryTransaction.countDocuments(query),
    ]);

    return NextResponse.json({
      transactions,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    // Validate required fields
    if (!data.item || !data.type || !data.quantity || !data.company) {
      return NextResponse.json(
        { error: "Item, type, quantity, and company are required" },
        { status: 400 }
      );
    }

    // Get current stock
    const item = await InventoryItem.findById(data.item);
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    // Calculate new stock based on transaction type
    const previousStock = item.currentStock;
    let newStock = previousStock;
    const quantity = Math.abs(data.quantity);

    switch (data.type) {
      case "purchase":
      case "return":
      case "production":
        newStock = previousStock + quantity;
        break;
      case "sale":
      case "consumption":
      case "damage":
      case "loss":
        newStock = previousStock - quantity;
        if (newStock < 0) {
          return NextResponse.json(
            { error: "Insufficient stock" },
            { status: 400 }
          );
        }
        break;
      case "adjustment":
        newStock = quantity; // Direct adjustment to specific quantity
        break;
      case "transfer":
        // For transfer, you might want to handle differently
        newStock = previousStock; // Keep same for now, handle in business logic
        break;
    }

    // Create transaction
    const transaction = await InventoryTransaction.create({
      ...data,
      previousStock,
      newStock,
      quantity,
    });

    // Update item stock
    await InventoryItem.findByIdAndUpdate(data.item, {
      currentStock: newStock,
      updatedAt: new Date(),
    });

    const populatedTransaction = await InventoryTransaction.findById(
      transaction._id
    )
      .populate("item", "name itemCode sku unit")
      .populate("supplier", "name code")
      .populate("company", "name")
      .populate("createdBy", "firstName lastName email");

    return NextResponse.json(populatedTransaction, { status: 201 });
  } catch (error) {
    console.error("Error creating transaction:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create transaction" },
      { status: 500 }
    );
  }
}
