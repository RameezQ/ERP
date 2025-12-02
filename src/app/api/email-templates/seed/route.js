import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { seedEmailTemplates } from "@/lib/seedEmailTemplates";

export async function POST(request) {
  try {
    const session = await getServerSession();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { companyId } = await request.json();

    if (!companyId) {
      return NextResponse.json(
        { error: "Company ID is required" },
        { status: 400 }
      );
    }

    // Seed the templates
    const createdTemplates = await seedEmailTemplates(
      companyId,
      session.user.id
    );

    return NextResponse.json({
      message: "Email templates seeded successfully",
      createdCount: createdTemplates.length,
      templates: createdTemplates.map((t) => ({
        id: t._id,
        name: t.name,
        category: t.category,
      })),
    });
  } catch (error) {
    console.error("Error seeding email templates:", error);
    return NextResponse.json(
      { error: "Failed to seed email templates", details: error.message },
      { status: 500 }
    );
  }
}
