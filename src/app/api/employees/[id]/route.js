// app/api/employee/[id]/route.js

import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";


// DELETE an employee (soft delete)
export async function DELETE(req, context) {
  await dbConnect();
  const { id } = await context.params;

  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
    return new Response(
      JSON.stringify({ message: "Invalid employee ID format." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const employee = await Employee.findByIdAndUpdate(
      id,
      { status: "terminated" },
      { new: true }
    );

    if (!employee) {
      return new Response(JSON.stringify({ message: "Employee not found." }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        message: "Employee terminated successfully.",
        employee: employee.getSummary(),
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error terminating employee:", error);
    return new Response(JSON.stringify({ message: "Internal server error." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// PUT (Update) an employee
export async function PUT(req, context) {
  await dbConnect();
  const { id } = await context.params;

  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
    return new Response(
      JSON.stringify({ message: "Invalid employee ID format." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const updateData = await req.json();
    console.log(updateData);

    const employee = await Employee.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!employee) {
      return new Response(JSON.stringify({ message: "Employee not found." }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    return Response.json({
      success: true,
      result: employee,
      message: "Employee updated successfully",
    });
  } catch (error) {
    console.error("Error updating employee:", error);
    return new Response(
      JSON.stringify({
        message: "Internal server error.",
        error: error.message,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

// GET a single employee by ID
export async function GET(req, context) {
  await dbConnect();
  const { id } = await context.params;

  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
    return new Response(
      JSON.stringify({ message: "Invalid employee ID format." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const employee = await Employee.findById(id).populate(
      "department company designation",
      "title companyName"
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
