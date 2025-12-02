// src/app/api/inventory/categories/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventoryCategory from "@/models/InventoryCategory";
import InventoryItem from "@/models/InventoryItem";
import "@/models/Company";
import "@/models/User";

export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    const category = await InventoryCategory.findById(id)
      .populate("parent", "name code description")
      .populate("company", "name")
      .populate("createdBy", "firstName lastName email")
      .populate("updatedBy", "firstName lastName email");

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("Error fetching inventory category:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch inventory category" },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const data = await request.json();

    // Check if category name is being changed and if it already exists
    if (data.name && data.company) {
      const existingCategory = await InventoryCategory.findOne({
        name: data.name,
        company: data.company,
        _id: { $ne: id },
      });
      if (existingCategory) {
        return NextResponse.json(
          { error: "Category name already exists for this company" },
          { status: 400 }
        );
      }
    }

    const category = await InventoryCategory.findByIdAndUpdate(
      id,
      { ...data, updatedAt: new Date() },
      { new: true, runValidators: true }
    )
      .populate("parent", "name code")
      .populate("company", "name")
      .populate("updatedBy", "firstName lastName email");

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(category);
  } catch (error) {
    console.error("Error updating inventory category:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update inventory category" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    // Check if category has items
    const itemCount = await InventoryItem.countDocuments({ category: id });
    if (itemCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category. It has ${itemCount} items associated with it.`,
        },
        { status: 400 }
      );
    }

    // Check if category has subcategories
    const subcategoryCount = await InventoryCategory.countDocuments({
      parent: id,
    });
    if (subcategoryCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category. It has ${subcategoryCount} subcategories.`,
        },
        { status: 400 }
      );
    }

    const category = await InventoryCategory.findByIdAndDelete(id);

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting inventory category:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete inventory category" },
      { status: 500 }
    );
  }
}
