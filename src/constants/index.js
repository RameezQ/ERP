// Employee and form metadata constants
export const employeeData = {
  formTitle: "Add New Employee",
  title: "Employees",
};

export const designation = {
  formTitle: "Designation",
  title: "Designations",
  heading: "Designation List",
};

export const companyMetaData = {
  formTitle: "Company",
  title: "Companies",
  heading: "Company List",
};

export const department = {
  formTitle: "Department",
  title: "Departments",
  heading: "Department List",
};

// Blood groups enum
export const bloodGroups = [
  { value: "A+", label: "A+" },
  { value: "A-", label: "A-" },
  { value: "B+", label: "B+" },
  { value: "B-", label: "B-" },
  { value: "AB+", label: "AB+" },
  { value: "AB-", label: "AB-" },
  { value: "O+", label: "O+" },
  { value: "O-", label: "O-" },
];

// Menu items for navigation
export const menuItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "Dashboard",
  },
  {
    label: "Employees",
    href: "/hr/employees",
    icon: "Users",
  },
  {
    label: "Setup",
    icon: "Settings",
    submenu: [
      { label: "Companies", href: "/config/company" },
      { label: "Departments", href: "/config/department" },
      { label: "Designations", href: "/config/designation" },
    ],
  },
];

// User roles
export const USER_ROLES = {
  ADMIN: "admin",
  HR: "hr",
  MANAGER: "manager",
  EMPLOYEE: "employee",
};

// Role permissions
export const ROLE_PERMISSIONS = {
  [USER_ROLES.ADMIN]: [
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
    "designations.view",
    "designations.create",
    "designations.edit",
    "designations.delete",
    "dashboard.view",
    "reports.view",
    "settings.view",
    "settings.edit",
  ],
  [USER_ROLES.HR]: [
    "employees.view",
    "employees.create",
    "employees.edit",
    "employees.delete",
    "companies.view",
    "departments.view",
    "departments.create",
    "departments.edit",
    "designations.view",
    "designations.create",
    "designations.edit",
    "dashboard.view",
    "reports.view",
  ],
  [USER_ROLES.MANAGER]: [
    "employees.view",
    "employees.edit",
    "departments.view",
    "designations.view",
    "dashboard.view",
    "reports.view",
  ],
  [USER_ROLES.EMPLOYEE]: ["dashboard.view"],
};
