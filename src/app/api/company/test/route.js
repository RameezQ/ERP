import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Company from "@/models/Company";

// GET - Fetch all companies with search
export async function GET(request) {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get search params
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const searchFields = searchParams.get("searchFields")?.split(",") || [];

    // Build query
    let query = {};

    // Add search functionality
    if (search && searchFields.length > 0) {
      query.$or = searchFields.map((field) => ({
        [field]: { $regex: search, $options: "i" },
      }));
    }

    // Fetch companies with populated creator info
    const companies = await Company.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      companies,
    });
  } catch (error) {
    console.error("Companies GET Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new company
export async function POST(request) {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();

    // Create company with createdBy field
    const company = await Company.create({
      ...body,
      createdBy: session.user.id,
    });

    // Populate the createdBy field before returning
    await company.populate("createdBy", "name email");

    return NextResponse.json({
      success: true,
      company: company.toObject(),
      message: "Company created successfully",
    });
  } catch (error) {
    console.error("Companies POST Error:", error);
    return NextResponse.json(
      { 
        error: "Failed to create company",
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// PUT - Update company
export async function PUT(request) {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();
    const { _id, ...updateData } = body;

    if (!_id) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Update company and return the updated document
    const company = await Company.findByIdAndUpdate(
      _id,
      { 
        ...updateData,
        updatedAt: new Date(),
      },
      { 
        new: true, // Return the updated document
        runValidators: true, // Run model validators
      }
    ).populate("createdBy", "name email");

    if (!company) {
      return NextResponse.json(
        { error: "Company not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      company: company.toObject(),
      message: "Company updated successfully",
    });
  } catch (error) {
    console.error("Companies PUT Error:", error);
    return NextResponse.json(
      { 
        error: "Failed to update company",
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete company
export async function DELETE(request) {
  try {
    const session = await getServerSession();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    const company = await Company.findByIdAndDelete(id);

    if (!company) {
      return NextResponse.json(
        { error: "Company not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Company deleted successfully",
    });
  } catch (error) {
    console.error("Companies DELETE Error:", error);
    return NextResponse.json(
      { 
        error: "Failed to delete company",
        details: error.message 
      },
      { status: 500 }
    );
  }
}