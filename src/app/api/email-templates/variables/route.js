import { NextResponse } from "next/server";
import { getAvailableVariables } from "@/lib/emailVariablePopulator";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "general";

    const variables = getAvailableVariables(category);

    return NextResponse.json({
      success: true,
      data: {
        category,
        variables,
      },
    });
  } catch (error) {
    console.error("Error fetching email variables:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
