"use client";
import React from "react";
import { usePathname } from "next/navigation";
import "./globals.css";
import Sidebar from "./components/sidebar";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <html lang="en">
      <head>{/* You can add meta tags, links, etc. here */}</head>
      <body>
        {!pathname.includes("/auth") && <Sidebar />}
        <div className="container">{children}</div>
      </body>
    </html>
  );
}
