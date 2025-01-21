"use client";
import React from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";
import { EmployeeProvider } from "./contexts/employeeContext";
import InfoCard from "./components/infoCard";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Example employee data; in a real scenario, replace with data from context or API
  const employee = {
    name: "John Doe",
    email: "john.doe@example.com",
    role: "Admin",
    tasksAssigned: 8,
  };

  return (
    <EmployeeProvider>
      <PermissionsProvider>
        <html lang="en">
          <head>{/* Add meta tags, links, etc. here */}</head>
          <body className="relative">
            {/* Hide Sidebar for paths containing 'auth' or for the root path '/' */}
            {!pathname.includes("auth") &&
              !pathname.includes("invoicePdf") &&
              pathname !== "/" && <Sidebar />}
            {children}

            {/* Add Employee Info Card for all pages except auth/invoicePdf/root */}
            {!pathname.includes("auth") &&
              !pathname.includes("invoicePdf") &&
              pathname !== "/" && (
                <InfoCard
                  name={employee.name}
                  email={employee.email}
                  role={employee.role}
                  tasksAssigned={employee.tasksAssigned}
                />
              )}
          </body>
        </html>
      </PermissionsProvider>
    </EmployeeProvider>
  );
}
