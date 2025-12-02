// NESTED SIDEBAR STRUCTURE - Add modules here, permissions auto-created!
const SIDEBAR_MODULES = [
  {
    name: "Admin Dashboard",
    icon: "HomeIcon",
    route: "/dashboard",
    permission: "dashboard.view",
  },
  {
    name: "Employee Dashboard",
    icon: "HomeIcon",
    route: "/employee-dashboard",
    permission: "employee_dashboard.view",
  },
  {
    name: "My Profile",
    icon: "UserCircleIcon",
    route: "/profile",
    permission: "profile.view",
  },
  {
    name: "Tasks",
    icon: "ClipboardDocumentListIcon",
    route: "/task",
    permission: "task.view",
  },
  {
    name: "Todo",
    icon: "PlusCircleIcon",
    route: "/todo",
    permission: "todo.view",
  },
  {
    name: "Requests",
    icon: "TagIcon",
    route: "/requests",
    permission: "requests.view",
  },
  {
    name: "Attendance History",
    icon: "ClockIcon",
    route: "/attendance-history",
    permission: "attendance-history.view",
  },
  // 👥 HR CATEGORY
  {
    category: "HR Management",
    icon: "UserGroupIcon",
    children: [
      {
        name: "Employees",
        icon: "UserGroupIcon",
        route: "/hr/employees",
        permission: "employees.view",
        extraPermission: ["employees.manage", "employees.export"], // Array format for multiple permissions
      },

      {
        name: "Attendance",
        icon: "ClockIcon",
        route: "/hr/attendence",
        permission: "attendance.view",
      },
      {
        name: "Monthly Attendance",
        icon: "CalendarIcon",
        route: "/hr/monthlyAttendence",
        permission: "monthly_attendance.view",
      },
      {
        name: "Payroll",
        icon: "CurrencyDollarIcon",
        route: "/hr/payroll",
        permission: "payroll.view",
      },
      {
        name: "Score Card",
        icon: "TrophyIcon",
        route: "/hr/scorecard",
        permission: "scorecard.view",
        extraPermission: ["scorecard.manage", "scorecard.export"], // Array format for multiple permissions
      },
      {
        name: "Fine",
        icon: "ExclamationTriangleIcon",
        route: "/hr/fine",
        permission: "fine.view",
        extraPermission: ["fine.manage", "fine.export"], // Array format for multiple permissions
      },

      {
        name: "Leaves Type",
        icon: "DocumentPlusIcon",
        route: "/hr/leaves-type",
        permission: "leaves-type.view",
      },

      {
        name: "Allowances",
        icon: "ChartPieIcon",
        route: "/hr/allowances",
        permission: "allowances.view",
      },
      {
        name: "Deductions",
        icon: "UserGroupIcon",
        route: "/hr/deductions",
        permission: "deductions.view",
      },

      {
        name: "HR Settings",
        icon: "Cog6ToothIcon",
        route: "/hr/setting",
        permission: "hr_settings.view",
      },
      {
        name: "Organogram",
        icon: "UsersIcon",
        route: "/hr/organogram",
        permission: "organogram.view",
      },
    ],
  },

  // 📊 REPORTS CATEGORY
  {
    category: "Reports",
    icon: "DocumentTextIcon",
    children: [
      {
        name: "Assign Reports",
        icon: "DocumentTextIcon",
        route: "/report/assign",
        permission: "report_assign.view",
      },
      {
        name: "Report Templates",
        icon: "ClipboardDocumentListIcon",
        route: "/report/templates",
        permission: "report_templates.view",
      },
      {
        name: "Report Submission",
        icon: "DocumentChartBarIcon",
        route: "/report/submission",
        permission: "report_submission.view",
      },
      {
        name: "Report Submitted",
        icon: "PaperClipIcon",
        route: "/report/submitted",
        permission: "report_submitted.view",
      },
    ],
  },
  // Feedbacks
  {
    category: "Feedbacks",
    icon: "HandThumbUpIcon",
    children: [
      {
        name: "Feedback Template",
        icon: "HandThumbUpIcon",
        route: "/feedbacks/feedback-template",
        permission: "feedback-template.view",
      },
      {
        name: "Assign Feedback",
        icon: "ArrowPathRoundedSquareIcon",
        route: "/feedbacks/assign",
        permission: "assign-feedback.view",
      },
      {
        name: "Feedback Submission",
        icon: "PaperAirplaneIcon",
        route: "/feedbacks/submittion",
        permission: "submittion.view",
      },
      {
        name: "Feedback Submitted",
        icon: "ChatBubbleOvalLeftEllipsisIcon",
        route: "/feedbacks/feedback-submitted",
        permission: "feedback-submitted.view",
      },
    ],
  },
  // 📊 BUSINESS CATEGORY
  {
    category: "Business",
    icon: "ChartBarIcon",
    children: [
      {
        name: "Projects",
        icon: "FolderIcon",
        route: "/business/projects",
        permission: "projects.view",
      },
    ],
  },

  // 🔧 ADMIN CATEGORY
  {
    category: "Administration",
    icon: "UserIcon",
    adminOnly: false,
    children: [
      {
        name: "Users",
        icon: "UserIcon",
        route: "/admin/user",
        permission: "users.view",
        adminOnly: false,
      },
      {
        name: "Roles",
        icon: "KeyIcon",
        route: "/admin/roles",
        permission: "roles.view",
        adminOnly: false,
      },
      {
        name: "Permissions",
        icon: "KeyIcon",
        route: "/admin/permissions",
        permission: "permissions.view",
        adminOnly: false,
      },
      {
        name: "User Permissions",
        icon: "UserIcon",
        route: "/admin/user-permissions",
        permission: "user_permissions.view",
        adminOnly: false,
      },
      {
        name: "Permission Matrix",
        icon: "ChartBarIcon",
        route: "/admin/permission-matrix",
        permission: "permission_matrix.view",
        adminOnly: false,
      },
      {
        name: "Bulk Permissions",
        icon: "UsersIcon",
        route: "/admin/bulk-permissions",
        permission: "bulk_permissions.view",
        adminOnly: false,
      },
    ],
  },
  // Emails
  {
    category: "Emails",
    icon: "InboxIcon",
    children: [
      {
        name: "Sent Email",
        icon: "Cog8ToothIcon",
        route: "/emails/sentemail",
        permission: "email.view",
      },
      {
        name: "Email Templates",
        icon: "ChatBubbleOvalLeftEllipsisIcon",
        route: "/emails/email-templates",
        permission: "email-templates.view",
      },
    ],
  },
  // All Requests
  // {
  //   name: "HR Requests",
  //   icon: "ClipboardDocumentListIcon",
  //   route: "/request",
  //   permission: "hr_requests.view",
  // },

  // Tasks

  // Events
  {
    name: "Events",
    icon: "AcademicCapIcon",
    route: "/events",
    permission: "events.view",
  },
  // News
  {
    name: "News",
    icon: "BellAlertIcon",
    route: "/news",
    permission: "news.view",
  },
  // Share Drive
  {
    name: "Share Drive",
    icon: "ServerIcon",
    route: "/share-drive",
    permission: "share-drive.view",
  },
  // ⚙️ CONFIGURATION CATEGORY
  {
    category: "Configuration",
    icon: "PuzzlePieceIcon",
    children: [
      {
        name: "Companies",
        icon: "BuildingOffice2Icon",
        route: "/config/company",
        permission: "companies.view",
      },
      {
        name: "Departments",
        icon: "IdentificationIcon",
        route: "/config/department",
        permission: "departments.view",
      },
      {
        name: "Teams",
        icon: "UsersIcon",
        route: "/config/team",
        permission: "teams.view",
      },
      {
        name: "Designations",
        icon: "UserIcon",
        route: "/config/designation",
        permission: "designations.view",
      },
    ],
  },
  // Inventory
  {
    category: "Inventory",
    icon: "InformationCircleIcon",
    children: [
      {
        name: "Inventory Items",
        icon: "CubeIcon",
        route: "/inventory/items",
        permission: "inventory.view",
      },
      {
        name: "Inventory Categories",
        icon: "FolderIcon",
        route: "/inventory/categories",
        permission: "inventory_categories.view",
      },
      {
        name: "Inventory Transactions",
        icon: "DocumentTextIcon",
        route: "/inventory/transactions",
        permission: "inventory_transactions.view",
      },
    ],
  },
  // Accounts
  {
    category: "Accounts",
    icon: "CurrencyDollarIcon",
    children: [
      {
        name: "Chart of Accounts",
        icon: "CurrencyDollarIcon",
        route: "/accounts/chartofaccount",
        permission: "chartofaccount.view",
      },
      {
        name: "Journal Entries",
        icon: "CubeIcon",
        route: "/accounts/journalentries",
        permission: "journalentries.view",
      },
    ],
  },
  //  SETTINGS
  {
    name: "Settings",
    icon: "Cog6ToothIcon",
    route: "/settings",
    permission: "settings.view",
  },
];

//  HELPER: Get flat list of all modules for permissions
export const getSidebarModules = () => {
  const flatModules = [];

  function flatten(mod) {
    if (mod.children && Array.isArray(mod.children)) {
      mod.children.forEach(flatten);
    } else if (mod.name) {
      flatModules.push(mod);
    }
  }

  SIDEBAR_MODULES.forEach(flatten);
  return flatModules;
};

// Export the nested structure too
export const getNestedSidebarModules = () => SIDEBAR_MODULES;

export default SIDEBAR_MODULES;
