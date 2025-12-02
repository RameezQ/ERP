import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Todo from "@/models/Todo";

// GET /api/todos/[id] - Get single todo
export async function GET(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const todo = await Todo.findOne({
      _id: id,
      user: session.user.id,
      isDeleted: false,
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      todo,
    });
  } catch (error) {
    console.error("Get todo error:", error);
    return NextResponse.json(
      { error: "Failed to fetch todo", message: error.message },
      { status: 500 }
    );
  }
}

// PUT /api/todos/[id] - Update todo
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const { title, description, status, priority, dueDate, tags } = body;

    const todo = await Todo.findOne({
      _id: id,
      user: session.user.id,
      isDeleted: false,
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    // Update fields
    if (title !== undefined) todo.title = title.trim();
    if (description !== undefined) todo.description = description?.trim();
    if (status !== undefined) todo.status = status;
    if (priority !== undefined) todo.priority = priority;
    if (dueDate !== undefined) todo.dueDate = dueDate;
    if (tags !== undefined) todo.tags = tags;

    await todo.save();

    return NextResponse.json({
      success: true,
      message: "Todo updated successfully",
      todo,
    });
  } catch (error) {
    console.error("Update todo error:", error);
    return NextResponse.json(
      { error: "Failed to update todo", message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const todo = await Todo.findOne({
      _id: id,
      user: session.user.id,
      isDeleted: false,
    });

    if (!todo) {
      return NextResponse.json({ error: "Todo not found" }, { status: 404 });
    }

    await todo.softDelete();

    return NextResponse.json({
      success: true,
      message: "Todo deleted successfully",
    });
  } catch (error) {
    console.error("Delete todo error:", error);
    return NextResponse.json(
      { error: "Failed to delete todo", message: error.message },
      { status: 500 }
    );
  }
}
