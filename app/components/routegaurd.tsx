// components/RouteGuard.tsx
"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePermissions } from "../contexts/permissionContext";

type RouteGuardProps = {
  children: React.ReactNode;
  requiredPermission: string;
};

const RouteGuard = ({ children, requiredPermission }: RouteGuardProps) => {
  const { permissions, loading, error } = usePermissions();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (
      error ||
      (!permissions?.includes(requiredPermission) && permissions !== "all")
    ) {
      router.push("/dashboard");
    }
  }, [permissions, requiredPermission, loading, error, router]);

  if (loading) {
    return <div>Loading...</div>;
  }

  return <>{children}</>;
};

export default RouteGuard;
