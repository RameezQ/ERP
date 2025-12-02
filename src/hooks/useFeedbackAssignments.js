import { useCrud } from "./useCrud";
import { useState, useEffect } from "react";
import apiClient from "@/lib/api/apiClient";

export const useFeedbackAssignments = (options = {}) => {
  return useCrud("feedback-assignment", "/api/feedback-assignment", {
    ...options,
    defaultParams: {
      limit: 10,
      ...options.defaultParams,
    },
  });
};

export const useFeedbackAssignment = (id) => {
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
      const response = await apiClient.get(`feedback-assignment/${id}`);
      setData(response.data.data);
    } catch (err) {
      console.error("Error fetching assignment:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateAssignment = async (data) => {
    const response = await apiClient.put(`feedback-assignment/${id}`, data);
    return response.data.data;
  };

  const deleteAssignment = async () => {
    const response = await apiClient.delete(`feedback-assignment/${id}`);
    return response.data;
  };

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

export const useEmployeeFeedbackAssignments = (employeeId) => {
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
        `/api/feedback-assignment?employeeId=${employeeId}`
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

// Hook to check if user has feedbacks due today
export const useFeedbacksDueToday = (employeeId) => {
  const [data, setData] = useState({
    hasDueToday: false,
    assignments: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const checkDueToday = async () => {
    if (!employeeId) {
      setData({
        hasDueToday: false,
        assignments: [],
      });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

    const res = await fetch(
      `/api/feedback-assignment/due-today?employeeId=${employeeId}`
    );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
      }
     const result = await res.json();
      console.log(result, "all response data");

      if (result.success) {
        setData({
          hasDueToday: result.hasDueToday,
          assignments: result.assignments || [],
        });
      } else {
        throw new Error(result.error || "Failed to fetch due feedbacks");
      }
    } catch (err) {
      console.error("Error checking feedbacks due today:", err);
      setError(err.message);
      // Reset data on error
      setData({
        hasDueToday: false,
        assignments: [],
      });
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
