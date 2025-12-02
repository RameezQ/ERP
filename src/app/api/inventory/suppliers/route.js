// src/app/api/inventory/suppliers/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InventorySupplier from "@/models/InventorySupplier";
import "@/models/Company";
import "@/models/User";

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const company = searchParams.get("company") || "";
    const isActive = searchParams.get("isActive");
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 20;
    const skip = (page - 1) * pageSize;

    // Build query
    const query = {};

    if (company) {
      query.company = company;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    if (isActive !== null && isActive !== undefined && isActive !== "") {
      query.isActive = isActive === "true";
    }

    const [suppliers, total] = await Promise.all([
      InventorySupplier.find(query)
        .populate("company", "name")
        .populate("createdBy", "firstName lastName email")
        .sort({ name: 1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      InventorySupplier.countDocuments(query),
    ]);

    return NextResponse.json({
      suppliers,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Error fetching suppliers:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch suppliers" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    if (!data.name || !data.company) {
      return NextResponse.json(
        { error: "Name and company are required" },
        { status: 400 }
      );
    }

    const supplier = await InventorySupplier.create(data);
    const populatedSupplier = await InventorySupplier.findById(supplier._id)
      .populate("company", "name")
      .populate("createdBy", "firstName lastName email");

    return NextResponse.json(populatedSupplier, { status: 201 });
  } catch (error) {
    console.error("Error creating supplier:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create supplier" },
      { status: 500 }
    );
  }
}
