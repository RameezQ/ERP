// src/app/api/email-templates/categories/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import EmailTemplate from "@/models/EmailTemplate";

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("companyId");

    if (!companyId) {
      return NextResponse.json(
        {
          success: false,
          error: "Company ID is required",
        },
        { status: 400 }
      );
    }

    // Get unique categories for the company
    const categories = await EmailTemplate.distinct("category", {
      company: companyId,
      isActive: true,
    });

    // Add default categories that might not exist yet
    const allCategories = [
      ...new Set([
        "welcome",
        "notification",
        "marketing",
        "transactional",
        "reminder",
        "announcement",
        "newsletter",
        ...categories,
      ]),
    ];

    return NextResponse.json({
      success: true,
      data: allCategories.sort(),
    });
  } catch (error) {
    console.error("Email template categories fetch error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
