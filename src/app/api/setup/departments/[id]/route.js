import { dbConnect } from "@/lib/dbConnect";
import Department from "@/models/Department";

export async function PUT(req, context) {
  await dbConnect();

  const { id } = await context.params;
  const body = await req.json();

  const updateData = {
    title: body.title,
    updatedBy: body.updatedBy,
  
  };

  if (body.companyId) updateData.companyId = body.companyId;

  const updated = await Department.findByIdAndUpdate(id, updateData, {
    new: true,
  });

  if (!updated) {
    return new Response("Department not found", { status: 404 });
  }

  return Response.json(updated);
}

export async function DELETE(req, context) {
  await dbConnect();

  const { id } = await context.params; // ✅ No need to await this

  const body = await req.json();

  // Optional: Validate required data
  if (!body.deletedBy) {
    return new Response("Missing 'deletedBy'", { status: 400 });
  }

  const deleted = await Department.findByIdAndUpdate(
    id,
    {
      deletedBy: body.deletedBy,
      removed: true, // soft delete flag
      deletedAt: new Date(), // optional: timestamp
    },
    { new: true }
  );

  if (!deleted) {
    return new Response("Department not found", { status: 404 });
  }

  return Response.json({ success: true, data: deleted });
}
