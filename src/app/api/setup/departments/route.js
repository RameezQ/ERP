import { dbConnect } from "@/lib/dbConnect";
import Department from "@/models/Department";

export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get("companyId");

  try {
    const filter = { removed: false };
    if (companyId) filter.companyId = companyId;

    const departments = await Department.find(filter).populate(
      "createdBy companyId",
      "name email companyName"
    );
    return Response.json({ success: true, departments });
  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  await dbConnect();

  const body = await req.json();

  try {
    const created = await Department.create({
      title: body.title,
      companyId: body.companyId,
      createdBy: body.createdBy,
    });

    const newDepartment = await Department.findById(created._id).populate(
      "createdBy",
      "name email"
    );

    return Response.json({
      success: true,
      department: newDepartment,
      message: "Department created successfully",
    });
  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
