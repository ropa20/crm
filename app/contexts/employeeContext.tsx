"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

// Define the shape of the context
interface EmployeeContextType {
  employeeId: string | null;
  employeeName: string | null;
  employeeEmail: string | null;
  loading: boolean;
  error: string | null;
  fetchEmployeeId: () => void; // Add this method
}

const EmployeeContext = createContext<EmployeeContextType>({
  employeeId: null,
  employeeName: null,
  employeeEmail: null,
  loading: true,
  error: null,
  fetchEmployeeId: () => {}, // Default implementation
});

export const EmployeeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [employeeName, setEmployeeName] = useState<string | null>(null);
  const [employeeEmail, setEmployeeEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeeId = async () => {
    const email = localStorage.getItem("email");
    if (!email) {
      setError("Email not found in local storage.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(`/api/employees?email=${email}`);
      setEmployeeId(response.data._id);
      setEmployeeName(response?.data?.basicField?.name)
      setEmployeeEmail(response?.data?.basicField?.email)
    } catch (err) {
      console.error("Error fetching employee ID:", err);
      setError("Failed to fetch employee ID.");
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   fetchEmployeeId();
  // }, []);

  return (
    <EmployeeContext.Provider
      value={{ employeeId, employeeName, employeeEmail, loading, error, fetchEmployeeId }}
    >
      {children}
    </EmployeeContext.Provider>
  );
};


// Custom hook to use the context
export const useEmployeeContext = () => {
  return useContext(EmployeeContext);
};
