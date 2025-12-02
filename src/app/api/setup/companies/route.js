import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Company from "@/models/Company";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const searchFields =
      searchParams.get("searchFields") || "companyName,email,mobileNo,website";

    // Build query
    const query = { removed: false };

    if (search) {
      const fields = searchFields.split(",");
      const searchQueries = fields.map((field) => ({
        [field]: { $regex: search, $options: "i" },
      }));
      query.$or = searchQueries;
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    const companies = await Company.find(query)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort(sort)
      .lean();

    return NextResponse.json({
      success: true,
      companies,
      total: companies.length,
      searchTerm: search,
    });
  } catch (error) {
    console.error("GET /api/setup/companies error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();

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
      createdBy,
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

    // Check if company already exists
    const existingCompany = await Company.findOne({
      $or: [
        { companyName: { $regex: new RegExp(`^${companyName.trim()}$`, "i") } },
        { email: { $regex: new RegExp(`^${email.trim()}$`, "i") } },
      ],
      removed: false,
    });

    if (existingCompany) {
      return NextResponse.json(
        {
          success: false,
          error:
            existingCompany.companyName.toLowerCase() ===
            companyName.toLowerCase()
              ? "Company with this name already exists"
              : "Company with this email already exists",
        },
        { status: 409 }
      );
    }

    const created = await Company.create({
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
      createdBy: createdBy,
    });

    const newCompany = await Company.findById(created._id)
      .populate("createdBy", "name email")
      .lean();

    return NextResponse.json(
      {
        success: true,
        company: newCompany,
        message: "Company created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/setup/companies error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
