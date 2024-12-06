import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

export type PermissionsContextType = {
  permissions: Record<string, string[]> | "all";
  role: string; // Add role property here
  loading: boolean;
  error: string | null;
  resetPermissions: () => void; // Add reset function type here
};

const PermissionsContext = createContext<PermissionsContextType>({
  permissions: {},
  role: "",
  loading: true,
  error: null,
  resetPermissions: () => {}, // Default empty function for reset
});

export const PermissionsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [permissions, setPermissions] = useState<PermissionsContextType["permissions"]>({});
  const [role, setRole] = useState<string>(""); // Track the role
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPermissions = async () => {
      const token = localStorage.getItem("token");
      const userRole = localStorage.getItem("role");

      if (!token || !userRole) {
        setError("No token or role found");
        setLoading(false);
        return;
      }

      try {
        const email = localStorage.getItem("email");

        if (userRole === "EMPLOYEE" && email) {
          const response = await axios.get(`/api/employees?email=${email}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          setPermissions(response.data?.permissions || {});
        } else if (userRole === "ADMIN" && email) {
          const response = await axios.get(
            `/api/auth/admin/login?email=${email}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          setPermissions(response?.data?.admin?.permissions || "all");
        }

        setRole(userRole); // Set the role from local storage
        setLoading(false);
      } catch (err) {
        console.error("Error fetching permissions:", err);
        setError("Failed to fetch permissions");
        setLoading(false);
      }
    };

    fetchPermissions();
  }, []);

  // Reset function to clear all permissions-related state
  const resetPermissions = () => {
    setPermissions({});
    setRole("");
    setLoading(true);
    setError(null);
  };

  return (
    <PermissionsContext.Provider
      value={{
        permissions,
        role,
        loading,
        error,
        resetPermissions, // Provide reset function in context
      }}
    >
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = () => useContext(PermissionsContext);
