import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Todo from "@/models/Todo";
import User from "@/models/User";

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const date = searchParams.get("date");
    const search = searchParams.get("search");
    const user = searchParams.get("user");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "50");

    const query = {
      user: session.user.id,
      isDeleted: false,
    };
    if (session.user.role === "admin") {
      
    }

    // Filter by status
    if (status && status !== "all") {
      query.status = status;
    }

    if (user) {
      query.user = user;
    }
    // Filter by priority
    if (priority && priority !== "all") {
      query.priority = priority;
    }
    if (date) {
      const targetDate = new Date(date);
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
      query.dueDate = { $gte: startOfDay, $lte: endOfDay };
    }

    // Search in title and description
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * pageSize;

    const [todos, total] = await Promise.all([
      Todo.find(query)
        .sort({ dueDate: 1, priority: -1, createdAt: -1 })
        .populate("user", "name")
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Todo.countDocuments(query),
    ]);

    // Add isOverdue flag
    const todosWithOverdue = todos.map((todo) => ({
      ...todo,
      isOverdue:
        todo.status !== "completed" && new Date() > new Date(todo.dueDate),
    }));
    console.log(todosWithOverdue.length, "todosWithOverdue");
    return NextResponse.json({
      success: true,
      todos: todosWithOverdue,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get todos error:", error);
    return NextResponse.json(
      { error: "Failed to fetch todos", message: error.message },
      { status: 500 }
    );
  }
}

// POST /api/todos - Create new todo
export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();
    const { title, description, priority, dueDate, tags } = body;

    if (!title || title.trim().length === 0) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const todo = await Todo.create({
      title: title.trim(),
      description: description?.trim(),
      priority: priority || "medium",
      dueDate: dueDate || new Date(),
      tags: tags || [],
      user: session.user.id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Todo created successfully",
        todo,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create todo error:", error);
    return NextResponse.json(
      { error: "Failed to create todo", message: error.message },
      { status: 500 }
    );
  }
}
