"use client";
import Script from "next/script";
import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";
import { EmployeeProvider, useEmployeeContext } from "./contexts/employeeContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  return (
    <EmployeeProvider>
      <PermissionsProvider>
        <html lang="en">
          <head>
          <Script
          src="https://cdn.onesignal.com/sdks/OneSignalSDK.js"
          strategy="beforeInteractive"
          onLoad={() => console.log("✅ OneSignal script loaded")}
          />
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
