// src/app/api/inventory/categories/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventoryCategory from "@/models/InventoryCategory";
import "@/models/Company";
import "@/models/User";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const company = searchParams.get("company") || "";
    const isActive = searchParams.get("isActive");
    const parent = searchParams.get("parent");

    // Build query
    const query = {};

    // if (company) {
    //   query.company = company;
    // }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    if (isActive !== null && isActive !== undefined && isActive !== "") {
      query.isActive = isActive === "true";
    }

    if (parent !== null && parent !== undefined) {
      query.parent = parent === "null" ? null : parent;
    }

    const categories = await InventoryCategory.find(query)
      .populate("parent", "name code")
      //   .populate("company", "name")
      .populate("createdBy", "firstName lastName email")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Error fetching inventory categories:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch inventory categories" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    if (!data.name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    // Check if category name already exists for this company
    const existingCategory = await InventoryCategory.findOne({
      name: data.name,
      //   company: data.company,
    });

    if (existingCategory) {
      return NextResponse.json(
        { error: "Category name already exists for this company" },
        { status: 400 }
      );
    }

    const category = await InventoryCategory.create(data);
    const populatedCategory = await InventoryCategory.findById(category._id)
      .populate("parent", "name code")
      .populate("createdBy", "firstName lastName email");

    return NextResponse.json(populatedCategory, { status: 201 });
  } catch (error) {
    console.error("Error creating inventory category:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create inventory category" },
      { status: 500 }
    );
  }
}
