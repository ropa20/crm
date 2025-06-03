"use client";
import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";
import { EmployeeProvider } from "./contexts/employeeContext";
import socket from "./utils/socket";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
useEffect(() => {
    socket.connect();

    socket.emit("join", "room1");

    socket.on("newMessage", (msg) => {
      console.log("New message:", msg);
    });

    return () => {
      socket.emit("leave", "room1");
      socket.disconnect();
    };
  }, []);
  return (
    <EmployeeProvider>
      <PermissionsProvider>
        <html lang="en">
          <head>
          </head>
          <body className="relative">
            {/* Hide Sidebar for paths containing 'auth' or for the root path '/' */}
            {!pathname.includes("auth") &&
              !pathname.includes("invoicePdf") &&
              pathname !== "/" && <Sidebar />}
            {children}
          </body>
        </html>
      </PermissionsProvider>
    </EmployeeProvider>
  );
}
