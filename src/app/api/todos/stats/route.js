import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Todo from "@/models/Todo";

// GET /api/todos/stats - Get todo statistics
export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = session.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const [total, completed, pending, inProgress, todayTodos, overdue] =
      await Promise.all([
        Todo.countDocuments({ user: userId, isDeleted: false }),
        Todo.countDocuments({
          user: userId,
          isDeleted: false,
          status: "completed",
        }),
        Todo.countDocuments({
          user: userId,
          isDeleted: false,
          status: "pending",
        }),
        Todo.countDocuments({
          user: userId,
          isDeleted: false,
          status: "in-progress",
        }),
        Todo.countDocuments({
          user: userId,
          isDeleted: false,
          dueDate: { $gte: today, $lte: endOfDay },
        }),
        Todo.countDocuments({
          user: userId,
          isDeleted: false,
          status: { $ne: "completed" },
          dueDate: { $lt: today },
        }),
      ]);

    return NextResponse.json({
      success: true,
      stats: {
        total,
        completed,
        pending,
        inProgress,
        todayTodos,
        overdue,
      },
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch statistics", message: error.message },
      { status: 500 }
    );
  }
}
