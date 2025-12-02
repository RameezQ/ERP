"use client";
import { useState, useEffect, useCallback } from "react";
import apiClient from "@/lib/api/apiClient";
import { toast } from "sonner";

const useAllEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAllEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/employees?pageSize=1000"); // Fetch all employees
      const fetchedEmployees = response.data?.employees || [];
      setEmployees(fetchedEmployees);
    } catch (error) {
      console.error("Error fetching all employees:", error);
      toast.error("Failed to fetch employees.");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllEmployees();
  }, [fetchAllEmployees]);

  return { employees, loading, refetch: fetchAllEmployees };
};

export default useAllEmployees;
