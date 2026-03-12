"use client";
import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";
import { PermissionsProvider } from "./contexts/permissionContext";
import { EmployeeProvider } from "./contexts/employeeContext";
import SocketManager from "./components/socketManager";
import { useTokenCheck } from "./hooks/useTokenCheck";
import { Toaster } from "react-hot-toast";
import NotificationPopup from "./components/NotificationPopup";
import socket from "./lib/socket";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useTokenCheck(); // This runs on every page to check token validity

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotification, setShowNotification] = useState(false);

  useEffect(() => {
    const unlockAudio = () => {
      // Correct path: starts with /
      const audio = new Audio("/sound/notification.mp3");
      audio.volume = 0; // silent unlock
      audio
        .play()
        .then(() => console.log("Audio unlocked successfully"))
        .catch((err) =>
          console.log("Unlock failed (normal on first load):", err),
        );
      audio.pause();

      // Remove listeners after first real interaction
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
    };

    // Listen for user interaction
    document.addEventListener("click", unlockAudio);
    document.addEventListener("touchstart", unlockAudio); // mobile
    document.addEventListener("keydown", unlockAudio);

    return () => {
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  // Global socket listener for notifications
  useEffect(() => {
    if (!socket.connected) socket.connect();

    const handleNewTask = (data: any) => {
      setNotifications((prev) => [data, ...prev]);
      setShowNotification(true);
      // Optional: play sound
      // new Audio("/notify.mp3").play().catch(() => {});
    };

    socket.on("taskAssigned", handleNewTask);
    socket.on("newComment", handleNewTask);
    socket.on("priorityChanged", handleNewTask);
    socket.on("taskReopened", handleNewTask);
    // Add others if needed

    return () => {
      socket.off("taskAssigned", handleNewTask);
      // socket.disconnect(); // keep connected globally
    };
  }, []);

  return (
    <EmployeeProvider>
      <PermissionsProvider>
        <html lang="en">
          <head></head>
          <body className="relative">
            <Toaster position="top-right" />
            <SocketManager />

            {/* Global Notification Popup */}
            <NotificationPopup
              pollData={notifications}
              isVisible={showNotification}
              onClose={() => {
                setShowNotification(false);
                setNotifications([]); // clear after close
              }}
            />

            {/* Hide Sidebar for paths containing 'auth' or for the root path '/' */}
            {!pathname.includes("auth") &&
              !pathname.includes("cv-preview") &&
              !pathname.includes("invoicePdf") &&
              !pathname.includes("privacy-policy") &&
              !pathname.includes("data-deletion") &&
              pathname !== "/" && <Sidebar />}
            {children}
          </body>
        </html>
      </PermissionsProvider>
    </EmployeeProvider>
  );
}
