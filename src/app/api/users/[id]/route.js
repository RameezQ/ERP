// app/api/users/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import User from "@/models/User";
import Designation from "@/models/Designation";
// GET /api/users/:id → fetch one user
export async function GET(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const user = await User.findById(id)
      .populate("department", "title")
      .populate("designation", "title")
      .populate({
        path: "reportsTo",
        select: "name firstName lastName employeeId email",
      });

    console.log("✅ user get by id:", user);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user, { status: 200 });
  } catch (error) {
    console.error("❌ Error fetching user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req, { params }) {
  try {
    await dbConnect();
    const { id } = await params;

    // Parse request body
    let body;
    try {
      body = await req.json();
      console.log("📝 Update request body:", body);
    } catch (parseError) {
      console.error("❌ Error parsing request body:", parseError);
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Find the user by ID
    console.log(id, "user id");
    const user = await User.findById(id);
    if (!user) {
      console.log(`❌ User with ID ${id} not found`);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    console.log(`✅ Found user: ${user.firstName} ${user.lastName} (${id})`);

    // Update user fields from the request body
    Object.keys(body).forEach((key) => {
      if (key === "password" && !body[key]) return; // Skip empty password
      user[key] = body[key];
      console.log(`Updated field "${key}" to:`, body[key]);
    });

    // Save the updated user
    const updatedUser = await user.save();
    console.log("✅ User updated successfully:", updatedUser._id);

    // Return the updated user data
    return NextResponse.json(
      {
        success: true,
        message: "User updated successfully",
        data: updatedUser,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error updating user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    await dbConnect();

    const { id } = await params; // 👈 await here too

    const deletedUser = await User.findByIdAndDelete(id);
    if (!deletedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "User deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error deleting user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
