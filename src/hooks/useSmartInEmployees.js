"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
// import {
//   getAllEmployees,
//   getEmployeeById,
//   getEmployeeAttendance,
//   createEmployee,
//   updateEmployee,
//   deleteEmployee,
//   authenticateUser,
//   getAllTransactions,
// } from "@/lib/api/zktApi";

// Custom hook for SmartIn API authentication
// export function useSmartInAuth() {
//   return useMutation({
//     mutationFn: () => authenticateUser(),
//     onSuccess: (data) => {
//       toast.success("Successfully authenticated with SmartIn API");
//     },
//     onError: (error) => {
//       toast.error(`Authentication failed: ${error.message}`);
//     },
//   });
// }

// export function useSmartInEmployees(filters = {}, enabled = true) {
//   return useQuery({
//     queryKey: ["smartin-employees", filters],
//     queryFn: async () => {
//       return getAllTransactions({
//         PageNumber: filters.page || 1,
//         PageSize: filters.pageSize || 10,
//         Search: filters.search || "",
//         DepartmentId: filters.departmentId || null,
//         from: filters.from,
//         to: filters.to,
//       });
//     },
//     enabled: enabled,
//     staleTime: 5 * 60 * 1000, // 5 minutes
//     retry: (failureCount, error) => {
//       // Don't retry if it's an auth error
//       if (
//         error.message.includes("authentication") ||
//         error.message.includes("token")
//       ) {
//         return false;
//       }
//       return failureCount < 3;
//     },
//   });
// }

// export function useSmartInEmployee(employeeId, enabled = true) {
//   return useQuery({
//     queryKey: ["smartin-employee", employeeId],
//     queryFn: async () => {
//       // No need for token from localStorage, using environment variables
//       return getEmployeeById(employeeId);
//     },
//     enabled: enabled && !!employeeId,
//     staleTime: 5 * 60 * 1000,
//   });
// }

// Custom hook to get employee attendance
// export function useSmartInEmployeeAttendance(
//   employeeId,
//   dateRange = {},
//   enabled = true
// ) {
//   return useQuery({
//     queryKey: ["smartin-employee-attendance", employeeId, dateRange],
//     queryFn: async () => {
//       const token =
//         typeof window !== "undefined"
//           ? localStorage.getItem("smartin-token")
//           : null;

//       if (!token) {
//         throw new Error("No SmartIn authentication token found");
//       }

//       return getEmployeeAttendance(token, {
//         EmployeeId: employeeId,
//         StartDate:
//           dateRange.startDate ||
//           new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
//         EndDate: dateRange.endDate || new Date().toISOString(),
//       });
//     },
//     enabled: enabled && !!employeeId,
//     staleTime: 2 * 60 * 1000, // 2 minutes for attendance data
//   });
// }

// // Custom hook to create employee in SmartIn
// // export function useCreateSmartInEmployee() {
// //   const queryClient = useQueryClient();

// //   return useMutation({
// //     mutationFn: async (employeeData) => {
// //       const token =
// //         typeof window !== "undefined"
// //           ? localStorage.getItem("smartin-token")
// //           : null;

// //       if (!token) {
// //         throw new Error("No SmartIn authentication token found");
// //       }

// //       return createEmployee(token, employeeData);
// //     },
// //     onSuccess: () => {
// //       queryClient.invalidateQueries({ queryKey: ["smartin-employees"] });
// //       toast.success("Employee created successfully in SmartIn system");
// //     },
// //     onError: (error) => {
// //       toast.error(`Failed to create employee: ${error.message}`);
// //     },
// //   });
// // }

// // Custom hook to update employee in SmartIn
// export function useUpdateSmartInEmployee() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async ({ employeeId, employeeData }) => {
//       const token =
//         typeof window !== "undefined"
//           ? localStorage.getItem("smartin-token")
//           : null;

//       if (!token) {
//         throw new Error("No SmartIn authentication token found");
//       }

//       return updateEmployee(token, employeeId, employeeData);
//     },
//     onSuccess: (_, { employeeId }) => {
//       queryClient.invalidateQueries({ queryKey: ["smartin-employees"] });
//       queryClient.invalidateQueries({
//         queryKey: ["smartin-employee", employeeId],
//       });
//       toast.success("Employee updated successfully in SmartIn system");
//     },
//     onError: (error) => {
//       toast.error(`Failed to update employee: ${error.message}`);
//     },
//   });
// }

// // Custom hook to delete employee from SmartIn
// export function useDeleteSmartInEmployee() {
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async (employeeId) => {
//       const token =
//         typeof window !== "undefined"
//           ? localStorage.getItem("smartin-token")
//           : null;

//       if (!token) {
//         throw new Error("No SmartIn authentication token found");
//       }

//       return deleteEmployee(token, employeeId);
//     },
//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["smartin-employees"] });
//       toast.success("Employee deleted successfully from SmartIn system");
//     },
//     onError: (error) => {
//       toast.error(`Failed to delete employee: ${error.message}`);
//     },
//   });
// }

// // Utility function to check if SmartIn token exists
// export function useSmartInAuthStatus() {
//   return useQuery({
//     queryKey: ["smartin-auth-status"],
//     queryFn: () => {
//       const token =
//         typeof window !== "undefined"
//           ? localStorage.getItem("smartin-token")
//           : null;
//       return { isAuthenticated: !!token, token };
//     },
//     staleTime: Infinity, // This doesn't change often
//   });
// }
