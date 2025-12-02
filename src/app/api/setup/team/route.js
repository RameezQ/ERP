import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Team from "@/models/Team";

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();

    if (!body.teamName || !body.companyId || !body.departmentId) {
      return NextResponse.json(
        { error: "teamName, companyId, and departmentId are required" },
        { status: 400 }
      );
    }

    // Sanitize leads
    const leads = Array.isArray(body.leads)
      ? body.leads.map((l) => ({
          userId: typeof l.userId === "object" ? l.userId.userId : l.userId,
          notifications: Array.isArray(l.notifications) ? l.notifications : [],
        }))
      : [];

    // Sanitize members
    const members = Array.isArray(body.members)
      ? body.members.map((m) => ({
          userId: typeof m.userId === "object" ? m.userId.userId : m.userId,
          notifications: Array.isArray(m.notifications) ? m.notifications : [],
        }))
      : [];

    // Create team
    const newTeam = await Team.create({
      teamName: body.teamName,
      companyId: body.companyId,
      departmentId: body.departmentId,
      leads,
      members,
    });

    return NextResponse.json(newTeam, { status: 201 });
  } catch (error) {
    console.error("❌ Error creating team:", error);
    return NextResponse.json(
      { error: "Failed to create team", details: error.message },
      { status: 500 }
    );
  }
}

// ✅ Get All Teams
export async function GET() {
  try {
    await dbConnect();

    const teams = await Team.find({})
      .populate({
        path: "companyId",
        select: "companyName",
        strictPopulate: false,
      })
      .populate({
        path: "departmentId",
        select: "title",
        strictPopulate: false,
      })
      .populate({
        path: "leads.userId",
        select: "firstName email",
        strictPopulate: false,
      })
      .populate({
        path: "members.userId",
        select: "firstName  email",
        strictPopulate: false,
      });
    console.log(teams.length);
    return NextResponse.json(teams, { status: 200 });
  } catch (error) {
    console.error("❌ Error fetching teams:", error);
    return NextResponse.json(
      { error: "Failed to fetch teams" },
      { status: 500 }
    );
  }
}
