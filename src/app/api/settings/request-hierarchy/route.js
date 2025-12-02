import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import RequestHierarchy from "@/models/RequestHierarchy";
import Department from "@/models/Department";
import Employee from "@/models/User";
import Team from "@/models/Team";

export async function GET(req) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const companyId = searchParams.get("companyId");
    const departmentId = searchParams.get("departmentId");
    const requestType = searchParams.get("requestType");
    const filter = { removed: false };
    if (companyId) filter.companyId = companyId;
    if (departmentId) filter.departmentId = departmentId;
    if (requestType) filter.requestType = requestType;

    const hierarchies = await RequestHierarchy.find(filter)
      .populate("departmentId", "title")
      .populate("createdBy", "firstName lastName email")
      .sort({ createdAt: -1 });

    // Populate approvers data
    for (const hierarchy of hierarchies) {
      if (hierarchy.approvers && hierarchy.approvers.length > 0) {
        for (const approver of hierarchy.approvers) {
          if (approver.type === "user" && approver.refId) {
            try {
              const employee = await Employee.findById(approver.refId).select(
                "firstName lastName email empNo"
              );
              if (employee) {
                approver.employee = employee;
                // Set label for display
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
              const team = await Team.findById(approver.refId).select(
                "teamName"
              );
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
    }

    return NextResponse.json({ hierarchies });
  } catch (error) {
    console.error("Error fetching request hierarchies:", error);
    return NextResponse.json(
      { error: "Failed to fetch request hierarchies" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const {
      requestType,
      departmentId,
      deptHeadFirst = false,
      approvers = [],
      createdBy,
    } = body || {};

    if (!requestType) {
      return NextResponse.json(
        { error: "requestType is required" },
        { status: 400 }
      );
    }

    // Try to set companyId from department if not provided
    let companyId = body.companyId;
    if (!companyId && departmentId) {
      const dept = await Department.findById(departmentId).select("companyId");
      companyId = dept?.companyId || undefined;
    }

    // Sanitize approvers (allow departmentHead without refId)
    const cleanApprovers = Array.isArray(approvers)
      ? approvers
          .filter(
            (a) =>
              a &&
              a.type &&
              (a.type === "departmentHead" || (a.refId && a.type))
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
          })
      : [];

    const doc = await RequestHierarchy.create({
      requestType,
      departmentId,
      companyId,
      deptHeadFirst: !!deptHeadFirst,
      approvers: cleanApprovers,
      createdBy: createdBy || undefined,
    });

    return NextResponse.json(
      { success: true, hierarchy: doc },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating request hierarchy:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create request hierarchy" },
      { status: 500 }
    );
  }
}
