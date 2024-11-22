"use client";
import React from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <PermissionsProvider>
      <html lang="en">
        <head>{/* You can add meta tags, links, etc. here */}</head>
        <body>
          {!pathname.includes("/auth") && <Sidebar />}
          {children}
        </body>
      </html>
    </PermissionsProvider>
  );
}
