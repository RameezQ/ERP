// src/app/api/inventory/items/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventoryItem from "@/models/InventoryItem";
import "@/models/InventoryCategory";
import "@/models/InventorySupplier";
import "@/models/Company";
import "@/models/User";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    // Pagination
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 20;
    const skip = (page - 1) * pageSize;

    // Filters
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const supplier = searchParams.get("supplier") || "";
    const company = searchParams.get("company") || "";
    const stockStatus = searchParams.get("stockStatus") || "";
    const isActive = searchParams.get("isActive");

    // Sorting
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Build query
    const query = {};

    if (company) {
      query.company = company;
    }

    // Search
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { itemCode: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Filters
    if (category && category !== "all") {
      query.category = category;
    }

    if (supplier && supplier !== "all") {
      query.supplier = supplier;
    }

    if (isActive !== null && isActive !== undefined && isActive !== "") {
      query.isActive = isActive === "true";
    }

    // Execute query
    const [items, total] = await Promise.all([
      InventoryItem.find(query)
        .populate("category", "name code")
        .populate("supplier", "name code email phone")
        .populate("company", "name")
        .populate("createdBy", "firstName lastName email")
        .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      InventoryItem.countDocuments(query),
    ]);

    // Apply stock status filter if needed (after fetch because it's a virtual)
    let filteredItems = items;
    if (stockStatus && stockStatus !== "all") {
      filteredItems = items.filter((item) => {
        const status = getStockStatus(item);
        return status === stockStatus;
      });
    }

    return NextResponse.json({
      items: filteredItems,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Error fetching inventory items:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch inventory items" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    // Validate required fields
    if (!data.name || !data.category) {
      return NextResponse.json(
        { error: "Name, category are required" },
        { status: 400 }
      );
    }

    // Check if item code already exists
    const existingItem = await InventoryItem.findOne({
      itemCode: data.itemCode,
    });
    if (existingItem) {
      return NextResponse.json(
        { error: "Item code already exists" },
        { status: 400 }
      );
    }

    const item = await InventoryItem.create(data);
    const populatedItem = await InventoryItem.findById(item._id)
      .populate("category", "name code")
      .populate("supplier", "name code")
      //   .populate("company", "name")
      .populate("createdBy", "firstName lastName email");

    return NextResponse.json(populatedItem, { status: 201 });
  } catch (error) {
    console.error("Error creating inventory item:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create inventory item" },
      { status: 500 }
    );
  }
}

// Helper function to determine stock status
function getStockStatus(item) {
  if (item.currentStock <= item.reorderLevel) return "critical";
  if (item.currentStock <= item.minStockLevel) return "low";
  if (item.currentStock >= item.maxStockLevel) return "overstocked";
  return "normal";
}
