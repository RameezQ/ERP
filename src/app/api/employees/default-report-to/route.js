// app/api/employee/[id]/route.js

import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";

// GET employees by reportsTo IDs
export async function GET(req, context) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const reportsTo = searchParams.getAll("reportsTo[]");
  console.log(reportsTo);
  try {
    const employee = await Employee.find({ _id: { $in: reportsTo } }).select(
      "firstName lastName email"
    );

    if (!employee) {
      return new Response(JSON.stringify({ message: "Employee not found." }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Transform the employee data for frontend compatibility

    return new Response(JSON.stringify(employee), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error fetching employee:", error);
    return new Response(JSON.stringify({ message: "Internal server error." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
