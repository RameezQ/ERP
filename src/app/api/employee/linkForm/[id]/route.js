// app/api/employee/[id]/route.js

import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";
import { NextResponse } from "next/server";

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



export async function PUT(req, context) {
  await dbConnect();
  const { id } = await context.params;

  // ✅ Validate MongoDB ObjectId
  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
    return NextResponse.json(
      { success: false, error: "Invalid employee ID format." },
      { status: 400 }
    );
  }

  try {
    const updateData = await req.json();
    console.log("Update data received:", updateData);

    // ✅ Business rule check
    if (
      updateData?.hasOwnProperty("isHeaderShow") &&
      updateData?.hasOwnProperty("isEmployeeFill") &&
      !updateData.isHeaderShow &&
      updateData.isEmployeeFill
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Link expired",
          field: "isHeaderShow",
        },
        { status: 400 }
      );
    }

    // ✅ Update employee in DB
    const employee = await Employee.findByIdAndUpdate(id, updateData, {
      new: true,          // return updated document
      runValidators: true // enforce schema validation
    });

    if (!employee) {
      return NextResponse.json(
        { success: false, error: "Employee not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      result: employee,
      message: "Employee updated successfully",
    });
  } catch (error) {
    console.error("❌ Error updating employee:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error.",
        details: error.message,
      },
      { status: 500 }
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

    if (!employee.isHeaderShow && employee.isEmployeeFill) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Link expired",
          field: "",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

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
