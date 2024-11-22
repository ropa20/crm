// contexts/PermissionsContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

interface PermissionsContextType {
  permissions: any;
  loading: boolean;
  error: string | null;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(
  undefined
);

export const PermissionsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPermissions = async () => {
      const email = localStorage.getItem("email");
      const token = localStorage.getItem("token");
      const role = localStorage.getItem("role");

      if (!email || !token) {
        setError("Unauthorized");
        setLoading(false);
        return;
      }

      try {
        if (role === "EMPLOYEE") {
          const response = await axios.get(`/api/employees?email=${email}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          setPermissions(response.data?.basicField?.permissions || []);
        } else if (role === "ADMIN") {
          const response = await axios.get(
            `/api/auth/admin/login?email=${email}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          setPermissions(response?.data?.admin?.permissions || []);
        }
      } catch (error) {
        console.error("Error fetching permissions:", error);
        setError("Failed to load permissions");
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, []);

  return (
    <PermissionsContext.Provider value={{ permissions, loading, error }}>
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error("usePermissions must be used within a PermissionsProvider");
  }
  return context;
};
