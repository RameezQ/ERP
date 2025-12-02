"use client";
import {
  CheckCircle,
  XCircle,
  Clock,
  CalendarX,
  Home,
  Sun,
  Briefcase,
  SplitSquareHorizontal,
  PartyPopper,
  HeartPulse,
  Coffee,
  CalendarHeart,
  Ban,
  Landmark,
  Sparkles,
  Baby,
  LogOut,
  UserX,
  PauseCircle,
  UserCheck,
  Moon,
  Flag,
  Activity,
} from "lucide-react";

import {
  HomeIcon,
  UserGroupIcon,
  Cog6ToothIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  ClipboardDocumentCheckIcon,
  BriefcaseIcon,
  CurrencyDollarIcon,
  DocumentCheckIcon,
  FolderIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { Building2, Group, UserPlus, Settings, User } from "lucide-react";

export const menuItems = [
  { name: "Dashboard", href: "/dashboard", icon: HomeIcon },
  { name: "Accounts", href: "/accounts", icon: BanknotesIcon },
  { name: "Support", href: "/support", icon: ClipboardDocumentCheckIcon },
  { name: "Compliance", href: "/compliance", icon: DocumentCheckIcon },
  { name: "Users", href: "/users", icon: UsersIcon },

  {
    name: "HR",
    icon: BriefcaseIcon,
    children: [
      { name: "Employee", href: "/hr/employees", icon: UserGroupIcon },
      { name: "Payroll", href: "/hr/payroll", icon: CurrencyDollarIcon },
      { name: "Request", href: "/hr/request", icon: FolderIcon },
    ],
  },

  { name: "Fee Structure", href: "/fee-structure", icon: BuildingLibraryIcon },
  { name: "Transaction", href: "/transaction", icon: BanknotesIcon },
  { name: "Accountancy", href: "/accountancy", icon: Cog6ToothIcon },
  {
    name: "Cash Management",
    href: "/cash-management",
    icon: CurrencyDollarIcon,
  },
  {
    name: "SetUp",
    icon: Settings,
    children: [
      { name: "Company", href: "/config/company", icon: Building2 },
      { name: "Designation", href: "/config/designation", icon: User },
      { name: "Department", href: "/config/department", icon: Group },
      { name: "Team", href: "/config/team", icon: UserPlus },
    ],
  },
];

export const companyStatus = [
  {
    name: "Active",
    value: "active",
    bgColor: "bg-green-100",
    textColor: "text-green-600",
  },
];
export const leaveStatus = [
  {
    name: "Pending",
    value: "pending",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-600",
    icon: Clock, // Represents health
  },
  {
    name: "Approved",
    value: "approved",
    bgColor: "bg-green-100",
    textColor: "text-green-600",
    icon: CheckCircle, // Represents casual/relaxing
  },
  {
    name: "Rejected",
    value: "rejected",
    bgColor: "bg-red-100",
    textColor: "text-red-600",
    icon: XCircle, // Represents planned annual time off
  },
  {
    name: "Cancelled",
    value: "cancelled",
    bgColor: "bg-gray-100",
    textColor: "text-gray-600",
    icon: Ban, // Generic icon for approved/special leave
  },
];
export const lastDayOptions = [
  { value: "full", label: "Full Day" },
  { value: "half", label: "Half Day" }, // ✅ must match schema
  { value: "non-working", label: "Non-working Day" },
];

export const leaveReason = [
  {
    name: "Sick / Medical",
    value: "sick",
    icon: HeartPulse, // Health-related
  },
  {
    name: "Casual",
    value: "casual",
    icon: Coffee, // Casual/relaxing
  },
  {
    name: "Annual",
    value: "annual",
    icon: CalendarHeart, // Planned time off
  },
  {
    name: "Bereavement",
    value: "bereavement",
    icon: Landmark, // Symbolic for mourning
  },
  {
    name: "Special",
    value: "special",
    icon: Sparkles, // Special occasion
  },
  {
    name: "Maternity",
    value: "maternity",
    icon: Baby, // Obvious for maternity leave
  },
];
export const userStatus = [
  {
    value: "active",
    name: "Active",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
  },
  {
    value: "inactive",
    name: "Inactive",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
  },
  {
    value: "suspended",
    name: "Suspended",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
  },
];

export const userRoles = [
  { value: "admin", name: "Admin" },
  { value: "manager", name: "Manager" },
  { value: "employee", name: "Employee" },
];
export const attendanceStatus = [
  {
    name: "Present",
    mark: "P",
    value: "present",
    bgColor: "bg-green-100",
    textColor: "text-green-600",
    icon: CheckCircle,
  },
  {
    name: "Absent",
    mark: "A",
    value: "absent",
    bgColor: "bg-red-100",
    textColor: "text-red-600",
    icon: XCircle,
  },
  {
    name: "Leave",
    mark: "L",
    value: "leave",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-600",
    icon: CalendarX,
  },
  {
    name: "Late",
    mark: "LT",
    value: "late",
    bgColor: "bg-orange-100",
    textColor: "text-orange-600",
    icon: Clock,
  },
  {
    name: "Half Day",
    mark: "HD",
    value: "half_day",
    bgColor: "bg-blue-100",
    textColor: "text-blue-600",
    icon: SplitSquareHorizontal,
  },
  {
    name: "Work From Home",
    mark: "WFH",
    value: "wfh",
    bgColor: "bg-indigo-100",
    textColor: "text-indigo-600",
    icon: Home,
  },
  {
    name: "Holiday",
    mark: "H",
    value: "holiday",
    bgColor: "bg-teal-100",
    textColor: "text-teal-600",
    icon: PartyPopper,
  },
];
export const employeeStatus = [
  {
    name: "Active",
    value: "Active",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    icon: CheckCircle,
  },
  {
    name: "Probation",
    value: "Probation",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-700",
    icon: Clock,
  },
  {
    name: "Suspended",
    value: "Suspended",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    icon: Ban,
  },
  {
    name: "On Leave",
    value: "On Leave",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    icon: CalendarX,
  },
  {
    name: "Resigned",
    value: "Resigned",
    bgColor: "bg-orange-100",
    textColor: "text-orange-700",
    icon: LogOut,
  },
  {
    name: "Terminated",
    value: "Terminated",
    bgColor: "bg-red-200",
    textColor: "text-red-800",
    icon: UserX,
  },
  {
    name: "Retired",
    value: "Retired",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
    icon: Briefcase,
  },
  {
    name: "Contract Ended",
    value: "Contract_ended",
    bgColor: "bg-gray-200",
    textColor: "text-gray-700",
    icon: PauseCircle,
  },
];
export const shiftTypes = [
  { key: "morning", label: "Morning Shift" },
  { key: "evening", label: "Evening Shift" },
  { key: "night", label: "Night Shift" },
  { key: "rotational", label: "Rotational Shift" },
];

// Task: priorities, statuses (same style as employeeStatus)
export const taskPriorities = [
  {
    label: "Low",
    value: "low",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
    icon: Flag,
  },
  {
    label: "Medium",
    value: "medium",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    icon: Flag,
  },
  {
    label: "High",
    value: "high",
    bgColor: "bg-orange-100",
    textColor: "text-orange-700",
    icon: Flag,
  },
  {
    label: "Urgent",
    value: "urgent",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    icon: Flag,
  },
];

export const taskStatuses = [
  {
    label: "Not Started",
    value: "not_started",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
    icon: Clock,
  },
  {
    label: "In Progress",
    value: "in_progress",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
    icon: Activity,
  },
  {
    label: "Blocked",
    value: "blocked",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
    icon: Ban,
  },
  {
    label: "Completed",
    value: "completed",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
    icon: CheckCircle,
  },
  {
    label: "On Hold",
    value: "on_hold",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-700",
    icon: PauseCircle,
  },
];

export const resignationReason = [
  {
    name: "Better Opportunity",
    value: "better_opportunity",
    icon: Briefcase, // Career-related change
  },
  {
    name: "Relocation",
    value: "relocation",
    icon: Home, // Moving to another place
  },
  {
    name: "Personal Reasons",
    value: "personal",
    icon: User, // General personal matters
  },
  {
    name: "Health Issues",
    value: "health",
    icon: HeartPulse, // Health-related
  },
  {
    name: "Work-Life Balance",
    value: "work_life_balance",
    icon: Coffee, // Relaxation and balance
  },
  {
    name: "Retirement",
    value: "retirement",
    icon: PartyPopper, // Celebration for retirement
  },
];
// utils/requestEnums.js
export const requestCategory = Object.freeze({
  RESIGNATION: "resignation",
  LEAVE: "leave",
  ADVANCE: "advance",
  LOAN: "loan",
});

export const requestStatus = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});
export const notificationTypes = [
  { key: "in_app", label: "In App" },
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
  { key: "none", label: "None" },
];
export const bloodGroups = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
export const currencyOptions = [
  "PKR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "SAR",
  "INR",
];
