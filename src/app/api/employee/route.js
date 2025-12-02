import { dbConnect } from "@/lib/dbConnect";
import Employee from "@/models/User";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

// Utility function to format CNIC
const formatCNIC = (cnic) => {
  if (!cnic) return null;

  // Remove all non-digits
  const numbers = cnic.replace(/\D/g, "");

  // Check if we have exactly 13 digits
  if (numbers.length !== 13) {
    return null; // Return null for invalid CNIC, let validation handle it
  }

  // Format as 12345-1234567-1
  return `${numbers.slice(0, 5)}-${numbers.slice(5, 12)}-${numbers.slice(
    12,
    13
  )}`;
};

// Generate temporary password
const generateTempPassword = () => {
  return (
    Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8)
  );
};

export async function POST(request) {
  try {
    await dbConnect();
    const formData = await request.json();
    console.log("Received employee data:", formData);
    // Generate temporary password and hash it
    const existingEmployee = await Employee.findOne({
      email: formData.email.toLowerCase().trim(),
      removed: false,
    });

    if (existingEmployee) {
      return NextResponse.json(
        { success: false, error: "Employee with this email already exists" },
        { status: 409 }
      );
    }
    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    // Format CNIC if provided
    const formattedCNIC = formData.cnic ? formatCNIC(formData.cnic) : null;

    // Create employee with the comprehensive model structure
    const employeeData = {
      // Required fields for User model
      password: hashedPassword, // Add password field

      // Personal Info
      firstName: formData.firstName || formData.name?.split(" ")[0] || "",
      // lastName: formData.lastName || formData.name?.split(" ").slice(1).join(" ") || "",
      fatherName: formData.fatherName || "",
      dob: formData.dob ? new Date(formData.dob) : undefined,
      gender: formData.gender || "Male",
      maritalStatus: formData.maritalStatus || "Single",
      cnic: formattedCNIC,
      phone: formData.phone || "",
      email: formData.email || "",
      bloodGroup: formData.bloodGroup || "",
      religion: formData.religion || "",

      // Skills (from personal info multi-select)
      skills: Array.isArray(formData.skills) ? formData.skills : [],

      // Address - make sure all required fields have defaults
      currentAddress: {
        street: formData.address || "",
        city: formData.city || "Unknown",
        state: formData.state || formData.province || "Unknown",
        postalCode: formData.zipCode || formData.postalCode || "00000",
        country: formData.country || "Pakistan",
      },

      permanentAddress: {
        street: formData.permanentAddress?.street || "",
        city: formData.permanentAddress?.city || "",
        state:
          formData.permanentAddress?.province ||
          formData.permanentAddress?.state ||
          "",
        postalCode: formData.permanentAddress?.postalCode || "",
        country: "Pakistan",
      },

      emergencyContact: {
        name: formData.emergencyName || formData.emergencyContact?.name || "",
        phone:
          formData.emergencyPhone || formData.emergencyContact?.phone || "",
        relation:
          formData.emergencyRelation ||
          formData.emergencyContact?.relation ||
          "",
      },
      bankDetails:{
         accountHolderName: formData.bankDetails?.accountHolderName || "",
         bankName: formData.bankDetails?.bankName || "",
          accountNumber: formData.bankDetails?.accountNumber || "",
      },

      // Company Info
      employeeId: formData.employeeId || "",
      // attendanceId: formData.attendanceId || "",
      company: formData.EmployedTo || formData.company || null,
      department: formData.department || null,
      designation: formData.designation || null,
      joiningDate: formData.joiningDate
        ? new Date(formData.joiningDate)
        : new Date(),
      employmentType: formData.employmentType || "Full-time",
      workLocation: formData.workLocation || "Office",
      grossSalary: parseFloat(
        (formData.grossSalary || "0").toString().replace(/[^\d.]/g, "") || "0"
      ),

      // Payroll assignments
      assignedAllowances: Array.isArray(formData.assignedAllowances)
        ? formData.assignedAllowances.filter(Boolean)
        : [],
      assignedDeductions: Array.isArray(formData.assignedDeductions)
        ? formData.assignedDeductions.filter(Boolean)
        : [],

      // Education - handle empty arrays properly
      education: Array.isArray(formData.education)
        ? formData.education.map((edu) => ({
            degreeTitle: edu.degreeTitle || "",
            yearStart: edu.yearStart ? new Date(edu.yearStart) : undefined,
            yearEnd: edu.yearEnd ? new Date(edu.yearEnd) : undefined,
            grade: edu.grade || "",
            instituteName: edu.instituteName || "",
          }))
        : [],

      // Previous Employment - handle empty arrays properly
      previousEmployment: Array.isArray(formData.employment)
        ? formData.employment.map((emp) => ({
            jobTitle: emp.jobTitle || "",
            duration: emp.duration || "",
            organization: emp.organization || emp.companyName || "",
            lastSalary: emp.lastSalary || "",
            reasonOfLeaving: emp.reasonOfLeaving || "",
          }))
        : [],

      // Documents (optional)
      avatar: formData.avatar || null,
      resumeFile: formData.resumeFile || null,
      cnicFile: formData.cnicFile || null,
      signature:
        typeof formData.signature === "object"
          ? formData.signature?.url || formData.signature?.dataUrl || ""
          : formData.signature || "",
      otherDocuments: Array.isArray(formData.documents)
        ? formData.documents
        : [],

      reportsTo: Array.isArray(formData.reportsTo)
        ? formData.reportsTo.filter((id) => id)
        : [],
      // Status and Notes
      status: formData.status || "Active",
      notes: formData.notes || "",

      role: "employee", // or whatever default role you need
    };

    console.log("Processed employee data:", employeeData);

    // Validate required fields before creating
    const requiredFields = ["firstName", "email"];
    for (const field of requiredFields) {
      if (!employeeData[field]) {
        return NextResponse.json(
          {
            success: false,
            error: `${field} is required`,
            field: field,
          },
          { status: 400 }
        );
      }
    }

    // Validate CNIC format if provided
    if (formData.cnic && !formattedCNIC) {
      return NextResponse.json(
        {
          success: false,
          error: "CNIC must be in format 12345-1234567-1",
          field: "cnic",
        },
        { status: 400 }
      );
    }
    if (!formData.isHeaderShow && formData?.isEmployeeFill) {
      return NextResponse.json(
        {
          success: false,
          error: "Linked expired",
          field: "",
        },
        { status: 400 }
      );
    }
    const employee = new Employee(employeeData);
    const savedEmployee = await employee.save();

    console.log("Employee created successfully:", savedEmployee._id);
    console.log("Temporary password:", tempPassword);

    return NextResponse.json(
      {
        success: true,
        message: "Employee created successfully",
        data: {
          employee: savedEmployee,
          tempPassword: tempPassword,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating employee:", error);
    console.error("Error details:", error.errors);

    // Handle different types of errors
    if (error.name === "ValidationError") {
      const validationErrors = Object.keys(error.errors).map((key) => ({
        field: key,
        message: error.errors[key].message,
        value: error.errors[key].value,
      }));

      return NextResponse.json(
        {
          success: false,
          error: "Validation failed",
          details: validationErrors,
          message: error.message,
        },
        { status: 400 }
      );
    }

    if (error.code === 11000) {
      // Duplicate key error
      const field = Object.keys(error.keyValue)[0];
      return NextResponse.json(
        {
          success: false,
          error: `${field} already exists`,
          field: field,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create employee",
        details: error.errors ? Object.keys(error.errors) : [],
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page")) || 1;
    const pageSize = parseInt(searchParams.get("pageSize")) || 10;
    const search = searchParams.get("search") || "";
    const department = searchParams.get("department");
    const company = searchParams.get("company");
    const designation = searchParams.get("designation");
    const status = searchParams.get("status");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    const skip = (page - 1) * pageSize;

    // Build query
    let query = {};

    // Status filter
    if (status && status !== "all") {
      query.status = status;
    }

    // Search filter
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { employeeId: { $regex: search, $options: "i" } },
      ];
    }

    // Department filter
    if (department && department !== "all") {
      query.department = department;
    }

    // Company filter
    if (company && company !== "all") {
      query.company = company;
    }

    // Designation filter
    if (designation && designation !== "all") {
      query.designation = designation;
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === "desc" ? -1 : 1;

    const employees = await Employee.find(query)
      .populate("department", "title")
      .populate("designation", "title")
      .populate("company", "companyName")
      .populate("reportsTo", "firstName  employeeId")
      .sort(sortOptions)
      .skip(skip)
      .limit(pageSize)
      .lean();

    const total = await Employee.countDocuments(query);
    const pages = Math.ceil(total / pageSize);

    return NextResponse.json({
      success: true,
      employees,
      pagination: {
        current: page,
        pages,
        total,
        pageSize,
        hasNext: page < pages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch employees",
      },
      { status: 500 }
    );
  }
}
