import { z } from 'zod';

// User Schemas
export const userRoleSchema = z.enum(['admin', 'manager', 'hr', 'employee']);

export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: userRoleSchema,
  department: z.string().optional(),
});

export const updateUserSchema = createUserSchema.partial().omit({ password: true });

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = createUserSchema.extend({
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Employee Schemas
export const addressSchema = z.object({
  street: z.string().min(5, 'Street address must be at least 5 characters'),
  city: z.string().min(2, 'City must be at least 2 characters'),
  state: z.string().min(2, 'State must be at least 2 characters'),
  postalCode: z.string().min(4, 'Postal code must be at least 4 characters'),
  country: z.string().min(2, 'Country must be at least 2 characters'),
});

export const emergencyContactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  relationship: z.string().min(2, 'Relationship must be specified'),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number'),
  email: z.string().email('Invalid email address').optional(),
});

export const personalInfoSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, 'Invalid phone number'),
  cnic: z.string().regex(/^\d{5}-\d{7}-\d{1}$/, 'Invalid CNIC format (12345-1234567-1)'),
  dateOfBirth: z.date().refine((date) => {
    const age = new Date().getFullYear() - date.getFullYear();
    return age >= 18 && age <= 100;
  }, 'Age must be between 18 and 100 years'),
  gender: z.enum(['male', 'female', 'other']),
  maritalStatus: z.enum(['single', 'married', 'divorced', 'widowed']),
  address: addressSchema,
  emergencyContact: emergencyContactSchema,
});

export const companyInfoSchema = z.object({
  employeeId: z.string().min(3, 'Employee ID must be at least 3 characters'),
  department: z.string().min(2, 'Department must be specified'),
  designation: z.string().min(2, 'Designation must be specified'),
  joiningDate: z.date().refine((date) => date <= new Date(), 'Joining date cannot be in the future'),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'intern']),
  workLocation: z.string().min(2, 'Work location must be specified'),
  reportingManager: z.string().optional(),
  salary: z.number().min(0, 'Salary must be a positive number'),
  benefits: z.array(z.string()).default([]),
});

export const educationInfoSchema = z.object({
  degree: z.string().min(2, 'Degree must be specified'),
  institution: z.string().min(2, 'Institution must be specified'),
  completionYear: z.number()
    .min(1950, 'Year must be after 1950')
    .max(new Date().getFullYear() + 10, 'Year cannot be too far in the future'),
  grade: z.string().optional(),
  field: z.string().optional(),
});

export const documentSchema = z.object({
  name: z.string().min(1, 'Document name is required'),
  type: z.enum(['resume', 'cnic', 'degree', 'experience-letter', 'photo', 'contract', 'other']),
  url: z.string().url('Invalid URL'),
  size: z.number().min(1, 'File size must be greater than 0'),
});

export const employeeSchema = z.object({
  userId: z.string().optional(),
  personalInfo: personalInfoSchema,
  companyInfo: companyInfoSchema,
  educationInfo: z.array(educationInfoSchema).default([]),
  documents: z.array(documentSchema).default([]),
  status: z.enum(['active', 'inactive', 'terminated', 'on-leave']).default('active'),
});

export const updateEmployeeSchema = employeeSchema.partial();

// Search and Filter Schemas
export const employeeSearchSchema = z.object({
  query: z.string().optional(),
  department: z.string().optional(),
  status: z.enum(['active', 'inactive', 'terminated', 'on-leave']).optional(),
  employmentType: z.enum(['full-time', 'part-time', 'contract', 'intern']).optional(),
  sortBy: z.enum(['name', 'joiningDate', 'department', 'designation']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
});

// File Upload Schema
export const fileUploadSchema = z.object({
  file: z.any().refine((file) => file instanceof File, 'Please select a file'),
  folder: z.string().optional(),
}).refine((data) => {
  if (!data.file) return false;
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  return allowedTypes.includes(data.file.type);
}, 'Invalid file type. Only images, PDF, and Word documents are allowed')
.refine((data) => {
  if (!data.file) return false;
  const maxSize = 5 * 1024 * 1024; // 5MB
  return data.file.size <= maxSize;
}, 'File size must be less than 5MB');

// Export type inference
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type EmployeeInput = z.infer<typeof employeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type EmployeeSearchInput = z.infer<typeof employeeSearchSchema>;
export type FileUploadInput = z.infer<typeof fileUploadSchema>;
