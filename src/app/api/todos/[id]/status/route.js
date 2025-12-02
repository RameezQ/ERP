import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Todo from "@/models/Todo";

// PATCH /api/todos/[id]/status - Update todo status
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!["pending", "in-progress", "completed"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const todo = await Todo.findOne({
      _id: id,
      user: session.user.id,
      isDeleted: false,
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    todo.status = status;
    await todo.save();

    return NextResponse.json({
      success: true,
      message: "Status updated successfully",
      todo,
    });
  } catch (error) {
    console.error("Update status error:", error);
    return NextResponse.json(
      { error: "Failed to update status", message: error.message },
      { status: 500 }
    );
  }
}
