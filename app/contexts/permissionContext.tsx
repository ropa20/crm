import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

export type PermissionsContextType = {
  permissions: Record<string, string[]> | "all";
  role: string;
  loading: boolean;
  error: string | null;
  resetPermissions: () => void;
  fetchPermissions: () => void; // Add a function to manually trigger fetching
};

const PermissionsContext = createContext<PermissionsContextType>({
  permissions: {},
  role: "",
  loading: true,
  error: null,
  resetPermissions: () => {},
  fetchPermissions: () => {}, // Add a placeholder for this function
});

export const PermissionsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [permissions, setPermissions] = useState<PermissionsContextType["permissions"]>({});
  const [role, setRole] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch permissions logic
  const fetchPermissions = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("role");
    const email = localStorage.getItem("email");

    if (!token || !userRole || !email) {
      setError("Invalid login session. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      let fetchedPermissions = {};
      if (userRole === "EMPLOYEE" && email) {
        const response = await axios.get(`/api/employees?email=${email}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        fetchedPermissions = response.data?.permissions || {};
      } else if (userRole === "ADMIN" && email) {
        const response = await axios.get(`/api/auth/admin/login?email=${email}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        fetchedPermissions = response?.data?.admin?.permissions || "all";
      }

      setPermissions(fetchedPermissions);
      setRole(userRole);
      setError(null);
    } catch (err) {
      console.error("Error fetching permissions:", err);
      setError("Failed to fetch permissions.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch permissions only on first load or when the user logs in
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      fetchPermissions();
    } else {
      setLoading(false); // No token found, set loading to false
    }
  }, []); // Empty dependency ensures this runs only on component mount

  // Reset state when logging out
  const resetPermissions = () => {
    setPermissions({});
    setRole("");
    setLoading(true); // Reset loading state so the component shows loading during logout
    setError(null);
  };

  // Reset state on login
  const checkLoginStatus = () => {
    const token = localStorage.getItem("token");
    if (token) {
      fetchPermissions(); // Fetch permissions after login
    } else {
      setLoading(false); // If no token is found, set loading to false
    }
  };

  // Detect login changes
  useEffect(() => {
    checkLoginStatus(); // Check the login status on mount or token change
  }, [localStorage.getItem("token")]); // Check when token in localStorage changes

  return (
    <PermissionsContext.Provider
      value={{
        permissions,
        role,
        loading,
        error,
        resetPermissions,
        fetchPermissions, // Expose the function to fetch permissions manually
      }}
    >
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = () => useContext(PermissionsContext);
