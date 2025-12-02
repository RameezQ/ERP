import { useState, useEffect } from "react";
import { useCrud } from "./useCrud";
import apiClient from "@/lib/api/apiClient";

// Main hook for report assignments
export const useReportAssignments = (options = {}) => {
  return useCrud("report-assignments", "/api/report-assignments", {
    ...options,
    defaultParams: {
      limit: 10,
      ...options.defaultParams,
    },
  });
};

// Hook for individual report assignment
export const useReportAssignment = (id) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAssignment = async () => {
    if (!id) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get(`report-assignments/${id}`);
      setData(response.data.data);
    } catch (err) {
      console.error("Error fetching assignment:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateAssignment = async (data) => {
    const response = await apiClient.put(`report-assignments/${id}`, data);
    return response.data.data;
  };

  const deleteAssignment = async () => {
    const response = await apiClient.delete(`report-assignments/${id}`);
    return response.data;
  };

  // Auto-fetch when id changes
  useEffect(() => {
    fetchAssignment();
  }, [id]);

  return {
    data,
    loading,
    error,
    refetch: fetchAssignment,
    updateAssignment,
    deleteAssignment,
  };
};

// Simple hook for employee-specific assignments - no complex CRUD hooks
export const useEmployeeAssignments = (employeeId) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAssignments = async () => {
    console.log(employeeId, "employeeId in fetchAssignments");
    if (!employeeId) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      console.log("Direct fetch for employeeId:", employeeId);

      const response = await fetch(
        `/api/report-assignments?employeeId=${employeeId}`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Direct fetch result:", result);

      setData(result.data);
    } catch (err) {
      console.error("Error fetching assignments:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch when employeeId changes
  useEffect(() => {
    fetchAssignments();
  }, [employeeId]);

  return {
    data,
    loading,
    error,
    refetch: fetchAssignments,
  };
};

// Hook to check if user has reports due today
export const useReportsDueToday = (employeeId) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const checkDueToday = async () => {
    if (!employeeId) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/report-assignments/due-today?employeeId=${employeeId}`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      console.error("Error checking reports due today:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch when employeeId changes
  useEffect(() => {
    checkDueToday();
  }, [employeeId]);

  return {
    data,
    loading,
    error,
    refetch: checkDueToday,
    // Convenience properties
    hasDueToday: data?.hasDueToday || false,
    assignments: data?.assignments || [],
    summary: data?.summary || { totalDue: 0, pastDue: 0, upcoming: 0 },
  };
};

// Hook for report template assignments
export const useReportTemplateAssignments = (
  reportTemplateId,
  options = {}
) => {
  return useReportAssignments({
    ...options,
    defaultParams: {
      reportTemplateId,
      ...options.defaultParams,
    },
  });
};

// Hook for assignment statistics
export const useAssignmentStats = () => {
  const getStats = async (filters = {}) => {
    const queryParams = new URLSearchParams(filters);
    const response = await apiClient.get(
      `report-assignments/stats?${queryParams}`
    );
    return response.data.data;
  };

  return { getStats };
};

export default useReportAssignments;
