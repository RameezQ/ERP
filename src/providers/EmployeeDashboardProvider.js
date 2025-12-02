"use client";
import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "@/lib/useAuth";
import moment from "moment-timezone";
import { useCompanyContext } from "@/providers/CompanyProvider";

const EmployeeDashboardContext = createContext();

export const EmployeeDashboardProvider = ({ children }) => {
  const { user } = useAuth();
  const { currentCompany } = useCompanyContext();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;

    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const url = `/api/employee-dashboard?employeeId=${user.id}&month=${moment().format(
          "YYYY-MM"
        )}&timezone=UTC`;

        const res = await fetch(url);
        const result = await res.json();
        if (result.success) setDashboardData(result.data);
      } catch (err) {
        console.error("Error loading dashboard data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.id, currentCompany?._id]);

  return (
    <EmployeeDashboardContext.Provider value={{ dashboardData, loading }}>
      {children}
    </EmployeeDashboardContext.Provider>
  );
};

export const useEmployeeDashboard = () => useContext(EmployeeDashboardContext);
