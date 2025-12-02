// src/app/api/inventory/items/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventoryItem from "@/models/InventoryItem";
import "@/models/InventoryCategory";
import "@/models/InventorySupplier";
import "@/models/Company";
import "@/models/User";

export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    const item = await InventoryItem.findById(id)
      .populate("category", "name code description")
      .populate("supplier", "name code email phone contactPerson")
      .populate("company", "name")
      .populate("createdBy", "firstName lastName email")
      .populate("updatedBy", "firstName lastName email");

    if (!item) {
      return NextResponse.json(
        { error: "Inventory item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error("Error fetching inventory item:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch inventory item" },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const data = await request.json();

    // Check if item code is being changed and if it already exists
    if (data.itemCode) {
      const existingItem = await InventoryItem.findOne({
        itemCode: data.itemCode,
        _id: { $ne: id },
      });
      if (existingItem) {
        return NextResponse.json(
          { error: "Item code already exists" },
          { status: 400 }
        );
      }
    }

    const item = await InventoryItem.findByIdAndUpdate(
      id,
      { ...data, updatedAt: new Date() },
      { new: true, runValidators: true }
    )
      .populate("category", "name code")
      .populate("supplier", "name code")
      .populate("company", "name")
      .populate("updatedBy", "firstName lastName email");

    if (!item) {
      return NextResponse.json(
        { error: "Inventory item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(item);
  } catch (error) {
    console.error("Error updating inventory item:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update inventory item" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    const item = await InventoryItem.findByIdAndDelete(id);

    if (!item) {
      return NextResponse.json(
        { error: "Inventory item not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Inventory item deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting inventory item:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete inventory item" },
      { status: 500 }
    );
  }
}
