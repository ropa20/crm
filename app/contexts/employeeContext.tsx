"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

// Define the shape of the context
interface EmployeeContextType {
  employeeId: string | null;
  loading: boolean;
  error: string | null;
}

const EmployeeContext = createContext<EmployeeContextType>({
  employeeId: null,
  loading: true,
  error: null,
});

// Create a provider component
export const EmployeeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const email = localStorage.getItem("email");

    const fetchEmployeeId = async () => {
      try {
        const response = await axios.get(`/api/employees?email=${email}`);
        setEmployeeId(response.data._id);
      } catch (err) {
        console.error("Error fetching employee ID:", err);
        setError("Failed to fetch employee ID.");
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeId();
  }, []);

  return (
    <EmployeeContext.Provider value={{ employeeId, loading, error }}>
      {children}
    </EmployeeContext.Provider>
  );
};

// Custom hook to use the context
export const useEmployeeContext = () => {
  return useContext(EmployeeContext);
};
