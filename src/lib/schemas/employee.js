// src/lib/schemas/employee.js
import { z } from "zod";

export const addressSchema = z.object({
  street: z.string().min(5, "Street address must be at least 5 characters"),
  city: z.string().min(2, "City must be at least 2 characters"),
  state: z.string().min(2, "State must be at least 2 characters"),
  postalCode: z.string().min(4, "Postal code must be at least 4 characters"),
  country: z.string().min(2, "Country must be at least 2 characters"),
});

export const emergencyContactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  relationship: z.string().min(2, "Relationship must be specified"),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number"),
  email: z.string().email("Invalid email address").optional(),
});

export const personalInfoSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, "Invalid phone number"),
  cnic: z
    .string()
    .regex(/^\d{5}-\d{7}-\d{1}$/, "Invalid CNIC format (12345-1234567-1)"),
  dateOfBirth: z.date().refine((date) => {
    const age = new Date().getFullYear() - date.getFullYear();
    return age >= 18 && age <= 100;
  }, "Age must be between 18 and 100 years"),
  gender: z.enum(["male", "female", "other"]),
  maritalStatus: z.enum(["single", "married", "divorced", "widowed"]),
  address: addressSchema,
  emergencyContact: emergencyContactSchema,
  avatar: z.string().url().optional(),
});

export const companyInfoSchema = z.object({
  employeeId: z.string().min(3, "Employee ID must be at least 3 characters"),
  department: z.string().min(2, "Department must be specified"),
  designation: z.string().min(2, "Designation must be specified"),
  joiningDate: z
    .date()
    .refine(
      (date) => date <= new Date(),
      "Joining date cannot be in the future"
    ),
  employmentType: z.enum(["full-time", "part-time", "contract", "intern"]),
  workLocation: z.string().min(2, "Work location must be specified"),
  reportingManager: z.string().optional(),
  salary: z.number().min(0, "Salary must be a positive number"),
  benefits: z.array(z.string()).default([]),
  probationPeriod: z.number().min(0).max(12).optional(),
});

export const educationInfoSchema = z.object({
  degree: z.string().min(2, "Degree must be specified"),
  institution: z.string().min(2, "Institution must be specified"),
  completionYear: z
    .number()
    .min(1950, "Year must be after 1950")
    .max(new Date().getFullYear() + 10, "Year cannot be too far in the future"),
  grade: z.string().optional(),
  field: z.string().optional(),
});

export const experienceSchema = z.object({
  company: z.string().min(2, "Company name must be specified"),
  position: z.string().min(2, "Position must be specified"),
  startDate: z.date(),
  endDate: z.date().optional(),
  description: z.string().optional(),
  isCurrent: z.boolean().default(false),
});

export const documentSchema = z.object({
  name: z.string().min(1, "Document name is required"),
  type: z.enum([
    "resume",
    "cnic",
    "degree",
    "experience-letter",
    "photo",
    "contract",
    "other",
  ]),
  url: z.string().url("Invalid URL"),
  size: z.number().min(1, "File size must be greater than 0"),
  uploadedAt: z.date().default(() => new Date()),
});

export const employeeSchema = z.object({
  userId: z.string().optional(),
  personalInfo: personalInfoSchema,
  companyInfo: companyInfoSchema,
  educationInfo: z.array(educationInfoSchema).default([]),
  experience: z.array(experienceSchema).default([]),
  documents: z.array(documentSchema).default([]),
  status: z
    .enum(["active", "inactive", "terminated", "on-leave"])
    .default("active"),
  notes: z.string().optional(),
});

export const updateEmployeeSchema = employeeSchema.partial();

// Search and Filter Schemas
export const employeeSearchSchema = z.object({
  query: z.string().optional(),
  department: z.string().optional(),
  status: z.enum(["active", "inactive", "terminated", "on-leave"]).optional(),
  employmentType: z
    .enum(["full-time", "part-time", "contract", "intern"])
    .optional(),
  sortBy: z
    .enum(["name", "joiningDate", "department", "designation"])
    .default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
});
