import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import RequestHierarchy from "@/models/RequestHierarchy";
import Employee from "@/models/User";
import Team from "@/models/Team";

export async function GET(req, context) {
  try {
    await dbConnect();
    const { id } = await context.params;
    const item = await RequestHierarchy.findById(id).populate(
      "departmentId",
      "title"
    );
    if (!item)
      return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Populate approvers data
    if (item.approvers && item.approvers.length > 0) {
      for (const approver of item.approvers) {
        if (approver.type === "user" && approver.refId) {
          try {
            const employee = await Employee.findById(approver.refId).select(
              "firstName lastName email empNo"
            );
            if (employee) {
              approver.employee = employee;
              approver.label =
                `${employee.firstName || ""} ${
                  employee.lastName || ""
                }`.trim() ||
                employee.email ||
                employee.empNo ||
                "Unknown Employee";
            }
          } catch (err) {
            console.warn(
              `Failed to populate employee ${approver.refId}:`,
              err.message
            );
          }
        } else if (approver.type === "team" && approver.refId) {
          try {
            const team = await Team.findById(approver.refId).select("teamName");
            if (team) {
              approver.team = team;
              approver.label = team.teamName;
            }
          } catch (err) {
            console.warn(
              `Failed to populate team ${approver.refId}:`,
              err.message
            );
          }
        }
      }
    }

    return NextResponse.json({ hierarchy: item });
  } catch (error) {
    console.error("Error fetching hierarchy:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PUT(req, context) {
  try {
    await dbConnect();
    const { id } = await context.params;
    const body = await req.json();

    const update = {};
    if (body.requestType) update.requestType = body.requestType;
    if (body.departmentId) update.departmentId = body.departmentId;
    if (typeof body.deptHeadFirst === "boolean")
      update.deptHeadFirst = body.deptHeadFirst;
    if (Array.isArray(body.approvers))
      update.approvers = body.approvers
        .filter(
          (a) =>
            a && a.type && (a.type === "departmentHead" || (a.refId && a.type))
        )
        .map((a, index) => {
          const baseApprover = {
            order: a.order || index + 1,
            type: a.type,
            needApproval: a.needApproval !== false, // Default to true if not specified
          };
          if (a.type === "departmentHead") return baseApprover;
          if (a.type === "team")
            return {
              ...baseApprover,
              refId: a.refId,
              scope: a.scope === "hod" ? "hod" : "all",
            };
          return {
            ...baseApprover,
            refId: a.refId,
            label: a.label,
          };
        });
    if (body.updatedBy) update.updatedBy = body.updatedBy;

    const updated = await RequestHierarchy.findByIdAndUpdate(id, update, {
      new: true,
    });
    if (!updated)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, hierarchy: updated });
  } catch (error) {
    console.error("Error updating hierarchy:", error);
    return NextResponse.json(
      { error: error.message || "Failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(req, context) {
  try {
    await dbConnect();
    const { id } = context.params;
    const body = await req.json().catch(() => ({}));
    const deleted = await RequestHierarchy.findByIdAndUpdate(
      id,
      { removed: true, deletedBy: body.deletedBy || undefined },
      { new: true }
    );
    if (!deleted)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: deleted });
  } catch (error) {
    console.error("Error deleting hierarchy:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
