"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface OfficeLocation {
  lat: number;
  lng: number;
  radiusMeters: number;
}

/** Haversine formula — returns distance in metres between two coordinates */
function getDistanceMetres(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const CHECK_INTERVAL_MS = 60_000; 
const LOGOUT_DELAY_MS   = 3_000;  

export function useGeofenceGuard(
  geofenceEnabled: boolean,
  officeLocation?: OfficeLocation,
  onLogout?: () => void
) {
  const router = useRouter();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doLogout = (message: string) => {
    toast.error(message, {
      duration: LOGOUT_DELAY_MS + 500,
      style: {
        background: "#7f1d1d",
        color: "#fff",
        fontWeight: "600",
        fontSize: "14px",
        padding: "14px 18px",
        borderRadius: "10px",
      },
      icon: "🚫",
    });

    // Delay redirect so user can read the toast
    setTimeout(() => {
      localStorage.clear();
      onLogout?.();
      router.push("/");
    }, LOGOUT_DELAY_MS);
  };

  const checkLocation = () => {
    if (!geofenceEnabled || !officeLocation) return;
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const distance = getDistanceMetres(
          pos.coords.latitude,
          pos.coords.longitude,
          officeLocation.lat,
          officeLocation.lng
        );

        if (distance > officeLocation.radiusMeters) {
          console.warn(`[Geofence] Outside radius (${Math.round(distance)}m). Logging out.`);
          doLogout(
            `You are ${Math.round(distance)}m away from the office. Logging you out…`
          );
        }
      },
      (err) => {
        console.warn("[Geofence] Location denied. Logging out for safety.", err);
        doLogout("Location access denied. You have been logged out for security.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (!geofenceEnabled || !officeLocation) return;

    checkLocation();
    intervalRef.current = setInterval(checkLocation, CHECK_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geofenceEnabled, officeLocation?.lat, officeLocation?.lng, officeLocation?.radiusMeters]);
}
