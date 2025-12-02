import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";

export async function POST(request) {
  try {
    await dbConnect();
    const body = await request.json();

    if (!Array.isArray(body.employees) || body.employees.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Request body must be an object with a non-empty 'employees' array.",
        },
        { status: 400 }
      );
    }

    let createdDocs = [];
    const skipped = [];
    const errors = [];
    const employeesToCreate = [];
    const employeesToCreateMap = new Map(); // Use a Map for easy lookup

    const incomingEmployeeIds = [
      ...new Set(body.employees.map((e) => e.employeeId).filter(Boolean)),
    ];
    const existingEmployees = await Employee.find({
      employeeId: { $in: incomingEmployeeIds },
    })
      .select("employeeId")
      .lean();
    const dbExistingIdSet = new Set(existingEmployees.map((e) => e.employeeId));
    const batchProcessedIdSet = new Set();

    for (const employeeData of body.employees) {
      if (!employeeData.employeeId || !employeeData.firstName) {
        errors.push({
          data: employeeData,
          reason: "Missing required field: employeeId or name.",
        });
        continue;
      }
      if (dbExistingIdSet.has(employeeData.employeeId)) {
        skipped.push({
          data: employeeData,
          reason: "Already exists in the database.",
        });
      } else if (batchProcessedIdSet.has(employeeData.employeeId)) {
        skipped.push({
          data: employeeData,
          reason: "Duplicate employeeId found within the same request batch.",
        });
      } else {
        // Add to both a list and a map for different uses later
        employeesToCreate.push(employeeData);
        employeesToCreateMap.set(employeeData.employeeId, employeeData);
        batchProcessedIdSet.add(employeeData.employeeId);
      }
    }

    if (employeesToCreate.length > 0) {
      try {
        createdDocs = await Employee.insertMany(employeesToCreate, {
          ordered: false,
        });
      } catch (error) {
        // **THE "BULLETPROOF" ERROR HANDLING LOGIC**
        if (error.name === "MongoBulkWriteError" && error.result) {
          // --- Correctly reconstruct the successfully created documents ---
          const successfulIds = new Set();
          if (
            error.result.insertedIds &&
            typeof error.result.insertedIds === "object"
          ) {
            // Get the _id values from the object
            const insertedIdValues = Object.values(error.result.insertedIds);
            insertedIdValues.forEach((id) => successfulIds.add(id.toString()));
          }

          // Find the original data for the successful inserts
          createdDocs = await Employee.find({
            _id: {
              $in: Array.from(successfulIds).map(
                (id) => new mongoose.Types.ObjectId(id)
              ),
            },
          }).lean();

          // --- Correctly reconstruct the failed documents ---
          if (error.writeErrors) {
            error.writeErrors.forEach((err) => {
              const failedData = err.op || err.err?.op || {};
              const reason =
                err.errmsg || err.err?.errmsg || "Unknown write error.";
              errors.push({ data: failedData, reason: reason });
            });
          }
        } else {
          // If it's not a bulk write error, it's something else unexpected.
          employeesToCreate.forEach((doc) => {
            errors.push({ data: doc, reason: error.message });
          });
        }
      }
    }

    const status = errors.length > 0 || skipped.length > 0 ? 207 : 201;

    return NextResponse.json(
      {
        success: errors.length === 0,
        message: "Processing complete.",
        summary: {
          totalInRequest: body.employees.length,
          successfullyCreated: createdDocs.length,
          skipped: skipped.length,
          failedWithError: errors.length,
        },
        created: createdDocs,
        skipped,
        errors,
      },
      { status }
    );
  } catch (error) {
    console.error("Fatal POST /api/employees error:", error);
    return NextResponse.json(
      { success: false, error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}
