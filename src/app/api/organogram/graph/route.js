import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";

export async function GET(request) {
  try {
    await dbConnect();

    // Fetch all active users with populated data
    const employees = await User.find({
      removed: { $ne: true },
      isSystem: { $ne: true },
      isActive: true,
    })
      .populate({
        path: "reportsTo",
        select: "fullName firstName lastName email",
      })
      .populate({
        path: "designation",
        select: "name title",
      })
      .populate({
        path: "department",
        select: "name",
      })
      .select(
        "fullName firstName lastName email phone fax designation department reportsTo"
      )
      .lean();

    // Convert to nodes and edges format
    const nodes = [];
    const edges = [];
    const userIdToNodeId = new Map();

    // Create nodes
    employees.forEach((emp, index) => {
      const nodeId = emp._id.toString();
      userIdToNodeId.set(emp._id.toString(), nodeId);

      nodes.push({
        id: nodeId,
        data: {
          name:
            emp.fullName ||
            `${emp.firstName || ""} ${emp.lastName || ""}`.trim() ||
            "Unknown",
          position:
            emp.designation?.name || emp.designation?.title || "Employee",
          email: emp.email || "",
          phone: emp.phone || "",
          fax: emp.fax || "",
          status: "active", // You can add logic to determine status based on your business rules
        },
      });
    });

    // Create edges based on reportsTo relationships
    employees.forEach((emp) => {
      if (
        emp.reportsTo &&
        Array.isArray(emp.reportsTo) &&
        emp.reportsTo.length > 0
      ) {
        const supervisorId =
          emp.reportsTo[0]?._id?.toString() || emp.reportsTo[0];
        const employeeId = emp._id.toString();

        if (
          userIdToNodeId.has(supervisorId) &&
          userIdToNodeId.has(employeeId)
        ) {
          edges.push({
            source: userIdToNodeId.get(supervisorId),
            target: userIdToNodeId.get(employeeId),
          });
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        nodes,
        edges,
      },
    });
  } catch (error) {
    console.error("Error fetching organogram graph data:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
