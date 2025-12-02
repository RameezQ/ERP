import { useState, useEffect } from "react";
import { useCompanyContext } from "../providers/CompanyProvider";

export function useOrganogram() {
  const { currentCompanyId } = useCompanyContext();
  const [organogramData, setOrganogramData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchOrganogram = async (companyId = currentCompanyId) => {
    if (!companyId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/organogram?companyId=${companyId}`, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const result = await response.json();
      if (result.success) {
        setOrganogramData(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch organogram");
      }
    } catch (err) {
      console.error("Error fetching organogram:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshOrganogram = () => {
    fetchOrganogram(currentCompanyId);
  };

  // Auto-fetch when company changes
  useEffect(() => {
    if (currentCompanyId) {
      fetchOrganogram(currentCompanyId);
    }
  }, [currentCompanyId]);

  return {
    organogramData,
    hierarchy: organogramData?.hierarchy || [],
    totalEmployees: organogramData?.totalEmployees || 0,
    loading,
    error,
    refreshOrganogram,
    fetchOrganogram,
  };
}
