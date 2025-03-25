"use client";
import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";
import { EmployeeProvider } from "./contexts/employeeContext";
import OneSignal from "react-onesignal";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useEffect(() => {
    async function initOneSignal() {
      if (typeof window === "undefined") return; // Prevent SSR issues

      await OneSignal.init({
        appId: process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!,
        safari_web_id: process.env.NEXT_PUBLIC_ONESIGNAL_SAFARI_ID!,
        allowLocalhostAsSecureOrigin: true, // For localhost testing
      });

      console.log("OneSignal initialized!");

      await OneSignal.Slidedown.promptPush(); // Show permission prompt

      const isSubscribed = await OneSignal.Notifications.isPushSupported();
      console.log("Push Notifications Supported:", isSubscribed);

      if (isSubscribed) {
        const playerId = await OneSignal.User.getExternalId(); // Correct API
        console.log("OneSignal Player ID:", playerId);
      }
    }

    initOneSignal();
  }, []);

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
          </body>
        </html>
      </PermissionsProvider>
    </EmployeeProvider>
  );
}
