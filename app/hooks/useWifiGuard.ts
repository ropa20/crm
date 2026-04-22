"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const CHECK_INTERVAL_MS = 60_000; // check every 60 seconds
const LOGOUT_DELAY_MS   = 3_000;  // time to read the toast before redirect

export function useWifiGuard(
  wifiLockEnabled: boolean,
  officeIp: string | undefined,
  onLogout?: () => void
) {
  const router = useRouter();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doLogout = (message: string) => {
    toast.error(message, {
      duration: LOGOUT_DELAY_MS + 500,
      style: {
        background: "#1e3a5f",
        color: "#fff",
        fontWeight: "600",
        fontSize: "14px",
        padding: "14px 18px",
        borderRadius: "10px",
      },
      icon: "📶",
    });

    setTimeout(() => {
      localStorage.clear();
      onLogout?.();
      router.push("/");
    }, LOGOUT_DELAY_MS);
  };

  const checkIp = async () => {
    if (!wifiLockEnabled || !officeIp) return;

    try {
      const res = await fetch("/api/check-ip");
      if (!res.ok) return;

      const data = await res.json();
      const currentIp: string = data.ip ?? "";

      if (currentIp !== officeIp) {
        console.warn(`[WiFiGuard] IP mismatch — current: ${currentIp}, office: ${officeIp}`);
        doLogout(
          `You are not connected to the office network. Logging you out…`
        );
      }
    } catch (err) {
      console.error("[WiFiGuard] Failed to check IP:", err);
    }
  };

  useEffect(() => {
    if (!wifiLockEnabled || !officeIp) return;

    // Check immediately on mount / setting change
    checkIp();

    intervalRef.current = setInterval(checkIp, CHECK_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wifiLockEnabled, officeIp]);
}
