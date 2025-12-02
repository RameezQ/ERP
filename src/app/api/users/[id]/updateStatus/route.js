// app/api/users/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import User from "@/models/User";
import Designation from "@/models/Designation";
export async function PUT(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    let data = await req.json();
    // clg("📝 Update request body:", data);
    if (data.status.toLowerCase() !== "active") {
      data.removed = true;
      data.isActive = false;
    } else if (data.status.toLowerCase() === "probation") {
      data.removed = false;
      data.isActive = true;
    }
    const user = await User.findByIdAndUpdate(id, data, { new: true });
    if (!user) {
      console.log(`❌ User with ID ${id} not found`);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    console.log(`✅ Found user: ${user.firstName} ${user.lastName} (${id})`);

    return NextResponse.json(
      {
        success: true,
        message: "User updated successfully",
        data: user,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error updating user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
