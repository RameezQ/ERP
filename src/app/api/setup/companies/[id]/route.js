import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Company from "@/models/Company";

// GET /api/setup/companies/[id] - Get single company
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;

    const company = await Company.findById(id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    if (!company) {
      return NextResponse.json(
        { success: false, error: "Company not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      company,
    });
  } catch (error) {
    console.error("GET /api/setup/companies/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch company",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

// PUT /api/setup/companies/[id] - Update company
export async function PUT(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();
    const {
      companyName,
      uan,
      address,
      mobileNo,
      email,
      ntn,
      taxId,
      website,
      regNo,
      whatsapp,
      logo,
      updatedBy,
      brandColor,
    } = body;

    // Validation
    if (!companyName) {
      return NextResponse.json(
        { success: false, error: "Company name is required" },
        { status: 400 }
      );
    }

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    if (!mobileNo) {
      return NextResponse.json(
        { success: false, error: "Mobile number is required" },
        { status: 400 }
      );
    }

    // Check if company exists
    const existingCompany = await Company.findById(id);
    if (!existingCompany) {
      return NextResponse.json(
        { success: false, error: "Company not found" },
        { status: 404 }
      );
    }

    // Check if company name or email already exists (excluding current company)
    const duplicateCompany = await Company.findOne({
      $or: [
        { companyName: { $regex: new RegExp(`^${companyName.trim()}$`, "i") } },
        { email: { $regex: new RegExp(`^${email.trim()}$`, "i") } },
      ],
      _id: { $ne: id },
      removed: false,
    });

    if (duplicateCompany) {
      return NextResponse.json(
        {
          success: false,
          error:
            duplicateCompany.companyName.toLowerCase() ===
            companyName.toLowerCase()
              ? "Company with this name already exists"
              : "Company with this email already exists",
        },
        { status: 409 }
      );
    }

    // Update company
    const updatedCompany = await Company.findByIdAndUpdate(
      id,
      {
        companyName: companyName.trim(),
        uan: uan?.trim(),
        address: address?.trim(),
        mobileNo: mobileNo.trim(),
        email: email.trim().toLowerCase(),
        ntn: ntn?.trim(),
        taxId: taxId?.trim(),
        website: website?.trim(),
        regNo: regNo?.trim(),
        whatsapp: whatsapp?.trim(),
        logo: logo,
        updatedBy: updatedBy,
        updatedAt: new Date(),
        brandColor: brandColor,
      },
      { new: true }
    )
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return NextResponse.json({
      success: true,
      message: "Company updated successfully",
      company: updatedCompany,
    });
  } catch (error) {
    console.error("PUT /api/setup/companies/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update company",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

// DELETE /api/setup/companies/[id] - Delete company
export async function DELETE(request, { params }) {
  try {
    await dbConnect();

    const { id } = await params;
    const body = await request.json();
    const { deletedBy } = body;

    // Check if company exists
    const existingCompany = await Company.findById(id);
    if (!existingCompany) {
      return NextResponse.json(
        { success: false, error: "Company not found" },
        { status: 404 }
      );
    }

    // Soft delete - mark as removed
    await Company.findByIdAndUpdate(id, {
      removed: true,
      deletedBy: deletedBy,
      deletedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Company deleted successfully",
    });
  } catch (error) {
    console.error("DELETE /api/setup/companies/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete company",
        message: error.message,
      },
      { status: 500 }
    );
  }
}
