import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ReportResponse from "@/models/ReportResponse";
import User from "@/models/User";
import { getServerSession } from "@/lib/auth";

// POST /api/report-responses/remarks/[id] - Add remark to specific question
export async function POST(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { questionId, remark, score, taskId, taskStatus } =
      await request.json();
    console.log("Received data:", {
      questionId,
      remark,
      score,
      taskId,
      taskStatus,
    });
    // Validate required fields
    if (!questionId || !remark?.trim()) {
      return NextResponse.json(
        { error: "Question ID and remark are required" },
        { status: 400 }
      );
    }

    // Get user details for assessor info
    const user = await User.findById(session.user.id).select(
      "firstName lastName email"
    );
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find the report response
    const reportResponse = await ReportResponse.findById(id);
    if (!reportResponse) {
      return NextResponse.json(
        { error: "Report response not found" },
        { status: 404 }
      );
    }

    // Check if user has permission to add remarks (manager/admin role check can be added here)
    // For now, allowing authenticated users to add remarks

    // Add remark using the model method
    const assessorInfo = {
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
    };

    await reportResponse.addRemark(
      questionId,
      remark.trim(),
      session.user.id,
      assessorInfo,
      score,
      taskId,
      taskStatus
    );

    return NextResponse.json({
      success: true,
      message: "Remark added successfully",
      data: {
        questionId,
        remark: remark.trim(),
        assessor: assessorInfo,
        score,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error("Error adding remark:", error);
    return NextResponse.json(
      { error: "Failed to add remark" },
      { status: 500 }
    );
  }
}

// GET /api/report-responses/remarks/[id] - Get all remarks for a specific question
export async function GET(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get("questionId");

    if (!questionId) {
      return NextResponse.json(
        { error: "Question ID is required" },
        { status: 400 }
      );
    }

    // Find the report response
    const reportResponse = await ReportResponse.findById(id);
    if (!reportResponse) {
      return NextResponse.json(
        { error: "Report response not found" },
        { status: 404 }
      );
    }

    // Get all remarks for the question
    const remarks = reportResponse.getAllRemarks(questionId);
    const latestRemark = reportResponse.getLatestRemark(questionId);

    return NextResponse.json({
      success: true,
      data: {
        questionId,
        remarks,
        latestRemark,
        totalRemarks: remarks.length,
      },
    });
  } catch (error) {
    console.error("Error fetching remarks:", error);
    return NextResponse.json(
      { error: "Failed to fetch remarks" },
      { status: 500 }
    );
  }
}

// PATCH /api/report-responses/remarks/[id] - Update assessment (score + remark)
export async function PATCH(request, { params }) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { questionId, score, remark } = await request.json();

    // Validate required fields
    if (!questionId) {
      return NextResponse.json(
        { error: "Question ID is required" },
        { status: 400 }
      );
    }

    // Get user details for assessor info
    const user = await User.findById(session.user.id).select(
      "firstName lastName email"
    );
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Find the report response
    const reportResponse = await ReportResponse.findById(id);
    if (!reportResponse) {
      return NextResponse.json(
        { error: "Report response not found" },
        { status: 404 }
      );
    }

    // Update assessment using the enhanced model method
    const assessorInfo = {
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
    };

    await reportResponse.updateAssessment(
      questionId,
      score,
      remark,
      session.user.id,
      assessorInfo
    );

    return NextResponse.json({
      success: true,
      message: "Assessment updated successfully",
      data: {
        questionId,
        score,
        remark,
        assessor: assessorInfo,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error("Error updating assessment:", error);
    return NextResponse.json(
      { error: "Failed to update assessment" },
      { status: 500 }
    );
  }
}
