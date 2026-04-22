"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import apiClient from "../utils/apiClient";
import { useGeofenceGuard } from "../hooks/useGeofenceGuard";

interface OfficeLocation {
  lat: number;
  lng: number;
  radiusMeters: number;
}

// Define the shape of the context
interface EmployeeContextType {
  employeeId: string | null;
  employeeName: string | null;
  employeeEmail: string | null;
  role: string | null;
  loading: boolean;
  error: string | null;
  geofenceEnabled: boolean;
  officeLocation: OfficeLocation | undefined;
  refetchEmployeeDetails: () => void;
  logout: () => void;
}

const EmployeeContext = createContext<EmployeeContextType>({
  employeeId: null,
  employeeName: null,
  employeeEmail: null,
  role: null,
  loading: true,
  error: null,
  geofenceEnabled: false,
  officeLocation: undefined,
  refetchEmployeeDetails: () => {},
  logout: () => {},
});

export const EmployeeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [employeeName, setEmployeeName] = useState<string | null>(null);
  const [employeeEmail, setEmployeeEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [geofenceEnabled, setGeofenceEnabled] = useState<boolean>(false);
  const [officeLocation, setOfficeLocation] = useState<OfficeLocation | undefined>(undefined);

  const fetchEmployeeDetails = async () => {
    const email = localStorage.getItem("email");
    const userRole = localStorage.getItem("role"); // Assuming role is saved in localStorage
    if (!email || !userRole) {
      setError("Email or role not found in local storage.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let response;

      if (userRole === "ADMIN") {
        // Call API to get admin details
        response = await apiClient.get(`/api/auth/admin/login?email=${email}`);
        setEmployeeName(response?.data?.admin?.name || null);
        setEmployeeEmail(response?.data?.admin?.email || null);
        setEmployeeId(response?.data?.admin?._id);
      } else if (userRole === "EMPLOYEE") {
        // Call API to get employee details
        response = await apiClient.get(`/api/employees?email=${email}`);
        setEmployeeName(response?.data?.basicField?.name || null);
        setEmployeeEmail(response?.data?.basicField?.email || null);
        setEmployeeId(response?.data?._id);
        // Load geofence settings
        setGeofenceEnabled(!!response?.data?.geofenceEnabled);
        setOfficeLocation(response?.data?.officeLocation ?? undefined);
      } else if (userRole === "HR") {
        // Call API to get HR details
        response = await apiClient.get(`/api/hr?email=${email}`);
        setEmployeeName(response?.data?.basicField?.name || null);
        setEmployeeEmail(response?.data?.basicField?.email || null);
        setEmployeeId(response?.data?._id);
      } else {
        setLoading(false);
        return;
      }

      setRole(userRole);
      setError(null);
    } catch (err) {
      console.error("Error fetching employee details:", err);
      setError("Failed to fetch employee details.");
      localStorage.clear();
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.clear();
    setEmployeeId(null);
    setEmployeeName(null);
    setEmployeeEmail(null);
    setRole(null);
    setError(null);
    setGeofenceEnabled(false);
    setOfficeLocation(undefined);
  };

  // ── Auto-logout if employee is outside office radius ──────────────────────
  // Must be placed AFTER logout is defined
  useGeofenceGuard(geofenceEnabled, officeLocation, logout);

  useEffect(() => {
    if (!employeeId || !employeeName || !employeeEmail || !role) {
      fetchEmployeeDetails();
    }
  }, [employeeId, employeeName, employeeEmail, role]);

  return (
    <EmployeeContext.Provider
      value={{
        employeeId,
        employeeName,
        employeeEmail,
        role,
        loading,
        error,
        geofenceEnabled,
        officeLocation,
        refetchEmployeeDetails: fetchEmployeeDetails,
        logout,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  );
};

// Custom hook to use the context
export const useEmployeeContext = () => {
  return useContext(EmployeeContext);
};
