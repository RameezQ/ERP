import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";
// import { auth } from "@/auth"; // Commented out for now
import "@/models/Company";
import "@/models/Department";
import "@/models/Designation";
import { buildCompanyFilter } from "@/lib/apiHelpers";

export async function GET(request) {
  try {
    await dbConnect();
    const companyFilter = buildCompanyFilter(request,"company");
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const searchFields = searchParams.get("searchFields") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const department = searchParams.get("department") || "";
    const company = searchParams.get("company") || "";
    const designation = searchParams.get("designation") || "";
    const status = searchParams.get("status") || "";
    // Advanced filters
    const gender = searchParams.get("gender") || "";
    const maritalStatus = searchParams.get("maritalStatus") || "";
    const employmentType = searchParams.get("employmentType") || "";
    const workLocation = searchParams.get("workLocation") || "";
    const joiningFrom = searchParams.get("joiningFrom") || "";
    const joiningTo = searchParams.get("joiningTo") || "";
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 20;

    // Build query - Handle both existing employees (without removed field) and new employees
    const query = {
      $or: [{ removed: false }, { removed: { $exists: false } }],
    };

    // Apply company filter from selected companies
    if (companyFilter) {
      Object.assign(query, companyFilter);
    }

    // First, let's check if there are any employees at all
    const totalEmployeesInDB = await Employee.countDocuments({});
    console.log("Total employees in database:", totalEmployeesInDB);

    // Enhanced search functionality with custom search fields
    if (search) {
      const searchRegex = { $regex: search, $options: "i" };
      query.$and = query.$and || [];

      // Default search fields
      let fieldsToSearch = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { employeeId: searchRegex },
        { empNo: searchRegex },
        { phone: searchRegex },
      ];

      // Custom search fields if specified
      if (searchFields) {
        const customFields = searchFields
          .split(",")
          .map((field) => field.trim());
        fieldsToSearch = customFields.map((field) => ({
          [field]: searchRegex,
        }));

        // Add department search if specified
        if (customFields.includes("department")) {
          fieldsToSearch.push({ "department.title": searchRegex });
        }
      }

      query.$and.push({ $or: fieldsToSearch });
    }

    // Filter by department
    if (department && department !== "all") {
      query.department = department;
    }

    // Filter by company
    if (company && company !== "all") {
      query.company = company;
    }

    // Filter by designation
    if (designation && designation !== "all") {
      query.designation = designation;
    }

    // Filter by status
    if (status && status !== "all") {
      query.status = status;
    }

    // Advanced filters
    if (gender && gender !== "all") {
      query.gender = gender;
    }
    if (maritalStatus && maritalStatus !== "all") {
      query.maritalStatus = maritalStatus;
    }
    if (employmentType && employmentType !== "all") {
      query.employmentType = employmentType;
    }
    if (workLocation && workLocation !== "all") {
      query.workLocation = workLocation;
    }
    // Joining date range
    if (joiningFrom || joiningTo) {
      query.joiningDate = {};
      if (joiningFrom) {
        const fromDate = new Date(joiningFrom);
        if (!isNaN(fromDate)) query.joiningDate.$gte = fromDate;
      }
      if (joiningTo) {
        const toDate = new Date(joiningTo);
        if (!isNaN(toDate)) query.joiningDate.$lte = toDate;
      }
      // Clean up if invalid
      if (Object.keys(query.joiningDate).length === 0) {
        delete query.joiningDate;
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "desc" ? -1 : 1;

    // Calculate pagination
    const skip = (page - 1) * pageSize;

    // Get total count for pagination
    const totalCount = await Employee.countDocuments(query);
    console.log("Query:", JSON.stringify(query));
    console.log("Total count:", totalCount);

    const employees = await Employee.find(query)
      // .populate("userId", "name email")
      .populate("company", "companyName")
      .populate("department", "title")
      .populate("designation", "title")
      // .populate("reportingManager", "firstName lastName employeeId")
      .sort(sort)
      .skip(skip)
      .limit(pageSize)
      .lean();

    console.log("Found employees:", employees.length);

    return NextResponse.json({
      success: true,
      employees: employees,
      pagination: {
        current: page,
        pageSize: pageSize,
        total: totalCount,
        pages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error("GET /api/employees error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
export async function POST(request) {
  try {
    await dbConnect();

    const body = await request.json();
    const {
      firstName,
      lastName,
      email,
      phone,
      employeeId,
      company,
      department,
      designation,
      joiningDate,
      salary,
      reportingManager,
      createdBy,
      fatherName,
      cnic,
      dob,
      bloodGroup,
      religion,
      maritalStatus,
      address,
      permanentAddress,
      employment,
      emergencyName,
      emergencyPhone,
      emergencyRelation,
      education,
      signature,
      reportsTo,
    } = body;

    // Validation
    if (!firstName || !lastName || !email) {
      return NextResponse.json(
        {
          success: false,
          error: "First name, last name, and email are required",
        },
        { status: 400 }
      );
    }

    // Check if employee already exists
    const existingEmployee = await Employee.findOne({
      email: email.toLowerCase().trim(),
      removed: false,
    });

    if (existingEmployee) {
      return NextResponse.json(
        { success: false, error: "Employee with this email already exists" },
        { status: 409 }
      );
    }

    // Create employee
    const normalizedSignature =
      typeof signature === "object"
        ? signature?.url || signature?.dataUrl || ""
        : signature || "";

    const created = await Employee.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      phone,
      employeeId,
      company, // send as ObjectId
      department, // send as ObjectId
      designation, // send as ObjectId
      joiningDate,
      salary,
      reportingManager, // ObjectId
      createdBy, // ObjectId

      fatherName,
      cnic,
      dob,
      bloodGroup,
      religion,
      maritalStatus,
      address,
      permanentAddress, // object
      employment, // array of objects
      emergencyName,
      emergencyPhone,
      emergencyRelation,
      education, // array of objects
      reportsTo: reportsTo || [],
      signature: normalizedSignature,
    });

    // Populate references
    const newEmployee = await Employee.findById(created._id)
      .populate("company", "companyName")
      .populate("department", "title")
      .populate("designation", "title")
      .populate("reportingManager", "firstName lastName employeeId")
      .populate("reportsTo", "firstName  employeeId")
      .lean();

    return NextResponse.json(
      {
        success: true,
        employee: newEmployee,
        message: "Employee created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/employees error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
