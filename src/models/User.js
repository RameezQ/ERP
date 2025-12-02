// models/User.js
import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import crypto from "crypto";
import { string } from "zod";

// Education sub-schema
const educationSchema = new mongoose.Schema(
  {
    degreeTitle: {
      type: String,
      required: false,
      trim: true,
    },
    yearStart: {
      type: Date,
      required: false,
    },
    yearEnd: {
      type: Date,
      required: false,
    },
    grade: {
      type: String,
      required: false,
      trim: true,
    },
    instituteName: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

// Employment History sub-schema
const employmentSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      trim: true,
    },
    position: {
      type: String,
      trim: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    description: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

// Previous Employment History sub-schema (more detailed)
const previousEmploymentSchema = new mongoose.Schema(
  {
    jobTitle: {
      type: String,
      required: false,
      trim: true,
    },
    duration: {
      type: String,
      required: false,
      trim: true,
    },
    organization: {
      type: String,
      required: false,
      trim: true,
    },
    lastSalary: {
      type: String,
      required: false,
      trim: true,
    },
    reasonOfLeaving: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

// Emergency Contact sub-schema
const emergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: false,
      trim: true,
    },
    phone: {
      type: String,
      required: false,
      trim: true,
    },
    relation: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);
// bankDetailsSchema
const bankDetailsSchema = new mongoose.Schema(
  {
    accountHolderName: {
      type: String,
      required: false,
      trim: true,
    },
    bankName: {
      type: String,
      required: false,
      trim: true,
    },
    accountNumber: {
      type: String,
      required: false,
      trim: true,
    },
  },
  { _id: false }
);

// Address sub-schema
const addressSchema = new mongoose.Schema(
  {
    street: {
      type: String,
      required: false,
      trim: true,
    },
    city: {
      type: String,
      required: false,
      trim: true,
    },
    state: {
      type: String,
      required: false,
      trim: true,
    },
    postalCode: {
      type: String,
      required: false,
      trim: true,
    },
    country: {
      type: String,
      default: "Pakistan",
      trim: true,
    },
  },
  { _id: false }
);

// Document sub-schema
const documentSchema = new mongoose.Schema(
  {
    url: { type: String },
    size: { type: Number },
    name: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    key: { type: String },
    type: { type: String }, // Added to identify document type
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    // Basic Authentication Info
    name: {
      type: String,
      // required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Login email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    officeEmail: {
      type: String,
      required: false,
      unique: false, // Allow multiple users to have same office email (for shared accounts)
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid office email",
      ],
      sparse: true, // Index only non-null values
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // Don't include password in queries by default
    },
    isUser: {
      type: Boolean,
      default: false,
      required: true,
    },
    isEmployeeToUser: {
      type: Boolean,
      default: false,
      required: true,
    },
    isEmployeeFill: {
      type: Boolean,
      default: false,
      required: true,
    },

    // Employee Identification
    employeeId: {
      type: String,
      unique: true,
      sparse: true, // Allows null values for non-employees
      trim: true,
    },
    attendanceId: {
      type: String,
      unique: true,
      sparse: true, // Allows null values for non-employees
      trim: true,
    },
    // Personal Information (Extended from Employee)
    firstName: {
      type: String,
      required: false,
      trim: true,
      minlength: [2, "First name must be at least 2 characters"],
    },
    lastName: {
      type: String,
      required: false,
      trim: true,
      minlength: [2, "Last name must be at least 2 characters"],
    },
    fatherName: {
      type: String,
      trim: true,
    },
    cnic: {
      type: String,
      unique: true,
      sparse: true, // Allows null values
      trim: true,
      match: [/^\d{5}-\d{7}-\d{1}$/, "CNIC must be in format 12345-1234567-1"],
    },
    dob: {
      type: Date,
      required: false,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      required: false,
    },
    maritalStatus: {
      type: String,
      enum: ["Single", "Married", "Divorced", "Widowed"],
      required: false,
    },
    nationality: {
      type: String,
      default: "Pakistani",
      trim: true,
    },
    religion: {
      type: String,
      trim: true,
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: false,
    },

    // Contact Information (Extended)
    phone: {
      type: String,
      required: false,
      trim: true,
    },
    alternatePhone: {
      type: String,
      trim: true,
    },

    // Address Information
    currentAddress: {
      type: addressSchema,
      required: false,
    },
    permanentAddress: {
      type: addressSchema,
      required: false,
    },

    // Emergency Contact
    emergencyContact: {
      type: emergencyContactSchema,
      required: false,
    },
    bankDetails: {
      type: bankDetailsSchema,
      required: false,
    },

    // Company & Organizational Info
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: false,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: false,
    },
    designation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Designation",
      required: false,
    },

    // Employment Details
    joiningDate: {
      type: Date,
      required: false,
    },
    employmentType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship", "Temporary"],
      default: "Full-time",
    },
    workLocation: {
      type: String,
      enum: ["Office", "Remote", "Hybrid"],
      default: "Office",
    },
    probationPeriod: {
      months: { type: Number, default: 3 },
      endDate: { type: Date },
    },
    confirmationDate: {
      type: Date,
    },
    shiftType: {
      type: String,
      enum: ["morning", "evening", "night", "rotational"],
      default: "morning",
    },

    // Salary Information
    grossSalary: {
      type: Number,
      required: false,
      min: [0, "Salary cannot be negative"],
    },
    currency: {
      type: String,
      default: "PKR",
    },
    payrollFrequency: {
      type: String,
      enum: ["Monthly", "Bi-weekly", "Weekly"],
      default: "Monthly",
    },
    // Payroll assignments
    assignedAllowances: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Allowance" },
    ],
    assignedDeductions: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Deduction" },
    ],

    // User Role & Permissions (Updated for new permission system)
    role: {
      type: String,
      enum: ["super_admin", "admin", "hr_manager", "manager", "employee"],
      default: "employee",
      required: true,
    },
    // Legacy permissions field (will be replaced by UserCompanyRole system)
    permissions: [
      {
        type: String,
      },
    ],

    // Account & Employment Status
    isActive: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: [
        "Active",
        "Inactive",
        "Terminated",
        "Resigned",
        "On Leave",
        "Probation",
        "Suspended",
        "Retired",
      ],
      default: "Active",
    },
    terminationDate: {
      type: Date,
    },
    terminationReason: {
      type: String,
      trim: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
    },
    emailVerificationExpires: {
      type: Date,
    },

    // Password Reset
    passwordResetToken: {
      type: String,
    },
    passwordResetExpires: {
      type: Date,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    // Profile & Preferences
    avatar: {
      type: documentSchema,
      default: {
        url: "",
        name: "",
        type: "",
      },
    },
    timezone: {
      type: String,
      default: "Asia/Karachi",
    },
    language: {
      type: String,
      default: "en",
      enum: ["en", "ur"],
    },
    theme: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "system",
    },

    // Education & Experience
    education: [educationSchema],
    previousEmployment: [previousEmploymentSchema],

    // Skills and Certifications
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    certifications: [
      {
        name: { type: String, required: false, trim: true },
        issuingOrganization: { type: String, required: false, trim: true },
        issueDate: { type: Date, required: true },
        expiryDate: { type: Date },
        credentialId: { type: String, trim: true },
      },
    ],

    // Documents
    resumeFile: [documentSchema],
    cnicFile: [documentSchema],
    educationCertificates: [documentSchema],
    experienceLetters: [documentSchema],
    otherDocuments: [documentSchema],
    signature: { type: String, default: "" },

    // Performance and Notes
    performanceRating: {
      type: Number,
      min: 1,
      max: 5,
    },
    notes: {
      type: String,
      trim: true,
    },

    // Reporting Structure
    reportsTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    subordinates: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User", // Self-reference
      },
    ],

    // Leave Balance
    leaveBalance: {
      annual: { type: Number, default: 21 },
      sick: { type: Number, default: 14 },
      casual: { type: Number, default: 10 },
      maternity: { type: Number, default: 90 },
      paternity: { type: Number, default: 14 },
    },

    // Activity Tracking
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },

    // Audit Fields
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
    removed: {
      type: Boolean,
      default: false,
    },
    isOnLeave: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.passwordResetToken;
        delete ret.emailVerificationToken;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Virtual for account lock status
userSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return this.name;
});

// Virtual for display name (prioritizes full name, falls back to name)
userSchema.virtual("displayName").get(function () {
  return this.fullName || this.name || this.email;
});

// Virtual for age calculation
userSchema.virtual("age").get(function () {
  if (!this.dob) return null;
  const today = new Date();
  const birthDate = new Date(this.dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
});

// Virtual for years of service
userSchema.virtual("yearsOfService").get(function () {
  if (!this.joiningDate) return null;
  const today = new Date();
  const joinDate = new Date(this.joiningDate);
  const yearsDiff = today.getFullYear() - joinDate.getFullYear();
  const monthDiff = today.getMonth() - joinDate.getMonth();
  const years =
    monthDiff < 0 || (monthDiff === 0 && today.getDate() < joinDate.getDate())
      ? yearsDiff - 1
      : yearsDiff;
  return Math.max(0, years);
});

// Indexes for better performance (excluding duplicates already created by field definitions)
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ isUser: 1 });
userSchema.index({ company: 1 });
userSchema.index({ department: 1 });
userSchema.index({ designation: 1 });
userSchema.index({ reportsTo: 1 });
userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ passwordResetToken: 1 });
userSchema.index({ removed: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ firstName: 1, lastName: 1 });

// Compound indexes
userSchema.index({ company: 1, department: 1 });
userSchema.index({ company: 1, status: 1 });
userSchema.index({ department: 1, status: 1 });
userSchema.index({ isActive: 1, removed: 1 });

// Hash password before saving
userSchema.pre("save", async function (next) {
  try {
    // Only hash password if it's modified or new
    if (!this.isModified("password")) return next();

    // Validate password strength
    if (this.password && this.password.length < 8) {
      const error = new Error("Password must be at least 8 characters long");
      error.name = "ValidationError";
      return next(error);
    }

    const salt = await bcryptjs.genSalt(12);
    this.password = await bcryptjs.hash(this.password, salt);

    // Set isUser to true when password is set
    this.isUser = true;

    // Set default permissions based on role if this is a new user
    if (this.isNew && (!this.permissions || this.permissions.length === 0)) {
      this.permissions = this.constructor.getPermissionsByRole(this.role);
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Handle duplicate key errors (like duplicate email)
userSchema.post("save", function (error, doc, next) {
  if (error.name === "MongoServerError" && error.code === 11000) {
    if (error.keyPattern && error.keyPattern.email) {
      const customError = new Error("Email address is already registered");
      customError.name = "ValidationError";
      customError.errors = {
        email: {
          message: "Email address is already registered",
          kind: "unique",
          path: "email",
          value: error.keyValue.email,
        },
      };
      next(customError);
    } else {
      next(error);
    }
  } else {
    next(error);
  }
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    if (!candidatePassword || !this.password) {
      throw new Error("Password comparison requires both passwords");
    }
    return await bcryptjs.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error("Password comparison failed");
  }
};

// Method to check if user has permission (updated for new system)
userSchema.methods.hasPermission = async function (
  permission,
  companyId = null
) {
  if (this.role === "super_admin") return true;

  // For new permission system, we'll check UserCompanyRole
  // This is a simplified version - in production you'd query UserCompanyRole
  const UserCompanyRole = mongoose.models.UserCompanyRole;
  if (UserCompanyRole && companyId) {
    const userRole = await UserCompanyRole.findOne({
      userId: this._id,
      companyId,
      isActive: true,
    }).populate({
      path: "roleId",
      populate: { path: "permissions" },
    });

    if (userRole?.roleId?.permissions) {
      return userRole.roleId.permissions.some((p) => p.name === permission);
    }
  }

  // Fallback to legacy permissions
  return this.permissions && this.permissions.includes(permission);
};

// Method to check if user is employee (has employee-related fields)
userSchema.methods.isEmployee = function () {
  return !!(this.employeeId || this.department || this.company);
};

// Method to get employee info
userSchema.methods.getEmployeeInfo = function () {
  return {
    employeeId: this.employeeId,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    department: this.department,
    designation: this.designation,
    company: this.company,
    joiningDate: this.joiningDate,
    status: this.status,
  };
};

// Method to check if probation is completed
userSchema.methods.isProbationCompleted = function () {
  if (!this.probationPeriod?.endDate) return true;
  return new Date() > this.probationPeriod.endDate;
};

// Method to calculate total leave taken
userSchema.methods.getTotalLeaveBalance = function () {
  const balance = this.leaveBalance || {};
  return (balance.annual || 0) + (balance.sick || 0) + (balance.casual || 0);
};

// Method to get primary communication email (prefers office email)
userSchema.methods.getPrimaryEmail = function () {
  return this.officeEmail || this.email;
};

// Method to get all email addresses
userSchema.methods.getAllEmails = function () {
  const emails = [this.email];
  if (this.officeEmail && this.officeEmail !== this.email) {
    emails.push(this.officeEmail);
  }
  return emails;
};

// Method to increment login attempts
userSchema.methods.incLoginAttempts = function () {
  // If previous lock has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: {
        lockUntil: 1,
      },
      $set: {
        loginAttempts: 1,
      },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };

  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }

  return this.updateOne(updates);
};

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({
    $unset: {
      loginAttempts: 1,
      lockUntil: 1,
    },
  });
};

// Method to generate email verification token
userSchema.methods.createEmailVerificationToken = function () {
  const verificationToken = crypto.randomBytes(32).toString("hex");

  this.emailVerificationToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  return verificationToken;
};

// Method to generate password reset token
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");

  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

// Static method to get permissions by role (updated for new system)
userSchema.statics.getPermissionsByRole = function (role) {
  const rolePermissions = {
    super_admin: ["*"], // All permissions
    admin: [
      "users.view",
      "users.create",
      "users.edit",
      "users.delete",
      "employees.view",
      "employees.create",
      "employees.edit",
      "employees.delete",
      "companies.view",
      "companies.create",
      "companies.edit",
      "companies.delete",
      "departments.view",
      "departments.create",
      "departments.edit",
      "departments.delete",
      "reports.view",
      "reports.export",
      "dashboard.view",
    ],
    hr_manager: [
      "employees.view",
      "employees.create",
      "employees.edit",
      "departments.view",
      "departments.create",
      "departments.edit",
      "reports.view",
      "reports.export",
      "dashboard.view",
    ],
    manager: [
      "employees.view",
      "employees.edit",
      "departments.view",
      "reports.view",
      "dashboard.view",
    ],
    employee: ["dashboard.view", "employees.view"],
  };

  return rolePermissions[role] || [];
};

// Static method for safe user creation (supports both user and employee creation)
userSchema.statics.createUser = async function (userData) {
  try {
    // Validate required fields
    if (!userData.name || !userData.email || !userData.password) {
      throw new Error("Name, email, and password are required");
    }

    // Set default permissions if not provided
    if (!userData.permissions && userData.role) {
      userData.permissions = this.getPermissionsByRole(userData.role);
    }

    // If creating an employee, set default status
    if (userData.employeeId || userData.department || userData.company) {
      userData.status = userData.status || "Active";
    }

    const user = new this(userData);
    await user.save();

    // Return user without sensitive data
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.passwordResetToken;
    delete userObj.emailVerificationToken;

    return userObj;
  } catch (error) {
    throw error;
  }
};

// Static method to create employee (legacy support)
userSchema.statics.createEmployee = async function (employeeData) {
  // Convert employee data to user data format
  const userData = {
    ...employeeData,
    name:
      employeeData.name ||
      `${employeeData.firstName || ""} ${employeeData.lastName || ""}`.trim(),
    role: employeeData.role || "employee",
  };

  return this.createUser(userData);
};

// Static method to find employees (users with employee data)
userSchema.statics.findEmployees = function (query = {}) {
  return this.find({
    ...query,
    $or: [
      { employeeId: { $exists: true, $ne: null } },
      { department: { $exists: true, $ne: null } },
      { company: { $exists: true, $ne: null } },
    ],
    removed: { $ne: true },
  });
};

// Static method to find by employee ID
userSchema.statics.findByEmployeeId = function (employeeId) {
  return this.findOne({ employeeId, removed: { $ne: true } });
};

// Clear the model if it exists to avoid OverwriteModelError
if (mongoose.models.User) {
  delete mongoose.models.User;
}

// Ensure we don't create multiple models with the same name
const User = mongoose.model("User", userSchema);

export default User;
