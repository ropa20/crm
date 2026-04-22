"use client";
import React, { useState } from "react";
import apiClient from "@/app/utils/apiClient";

interface OfficeLocation {
  lat: number;
  lng: number;
  radiusMeters: number;
}

interface GeofenceToggleProps {
  employeeId: string;
  initialEnabled: boolean;
  initialOfficeLocation?: OfficeLocation;
  onUpdated?: (enabled: boolean, location: OfficeLocation) => void;
}

const DEFAULT_RADIUS = 300; // metres

export default function GeofenceToggle({
  employeeId,
  initialEnabled,
  initialOfficeLocation,
  onUpdated,
}: GeofenceToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [officeLocation, setOfficeLocation] = useState<OfficeLocation>(
    initialOfficeLocation ?? { lat: 0, lng: 0, radiusMeters: DEFAULT_RADIUS }
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);

  const showMsg = (type: "success" | "error", text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  /** Use browser geolocation to auto-fill office lat/lng */
  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      showMsg("error", "Geolocation is not supported by this browser.");
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOfficeLocation((prev) => ({
          ...prev,
          lat: parseFloat(pos.coords.latitude.toFixed(6)),
          lng: parseFloat(pos.coords.longitude.toFixed(6)),
        }));
        setFetchingLocation(false);
        showMsg("success", "Current location detected. Review and save.");
      },
      () => {
        setFetchingLocation(false);
        showMsg("error", "Could not detect location. Please enter manually.");
      }
    );
  };

  const handleSave = async () => {
    if (enabled && (officeLocation.lat === 0 && officeLocation.lng === 0)) {
      showMsg("error", "Please set a valid office location before enabling geofence.");
      return;
    }
    setSaving(true);
    try {
      await apiClient.patch(`/api/employees/geofence?id=${employeeId}`, {
        geofenceEnabled: enabled,
        officeLocation,
      });
      showMsg("success", "Geofence settings saved successfully.");
      onUpdated?.(enabled, officeLocation);
    } catch {
      showMsg("error", "Failed to save geofence settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-5 bg-white shadow-lg rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-900 to-blue-700">
        <div>
          <h3 className="text-white font-semibold text-lg">Location Lock</h3>
          <p className="text-blue-200 text-sm">
            Auto-logout employee if they are outside the office radius
          </p>
        </div>

        {/* Toggle switch */}
        <button
          onClick={() => setEnabled((v) => !v)}
          className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors duration-300 focus:outline-none ${
            enabled ? "bg-green-400" : "bg-gray-400"
          }`}
          aria-label="Toggle geofence"
        >
          <span
            className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform duration-300 ${
              enabled ? "translate-x-7" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* Body */}
      <div className="px-6 py-5 space-y-4">
        {/* Status badge */}
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${
              enabled ? "bg-green-500" : "bg-gray-400"
            }`}
          />
          <span className={`text-sm font-medium ${enabled ? "text-green-700" : "text-gray-500"}`}>
            {enabled ? "Geofence ENABLED — employee will be auto-logged out if outside radius" : "Geofence DISABLED"}
          </span>
        </div>

        {/* Location fields */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Office Latitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={officeLocation.lat}
              onChange={(e) =>
                setOfficeLocation((prev) => ({ ...prev, lat: parseFloat(e.target.value) || 0 }))
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. 25.5941"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Office Longitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={officeLocation.lng}
              onChange={(e) =>
                setOfficeLocation((prev) => ({ ...prev, lng: parseFloat(e.target.value) || 0 }))
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. 85.1376"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Allowed Radius (metres)
            </label>
            <input
              type="number"
              min={50}
              max={10000}
              value={officeLocation.radiusMeters}
              onChange={(e) =>
                setOfficeLocation((prev) => ({
                  ...prev,
                  radiusMeters: parseInt(e.target.value) || DEFAULT_RADIUS,
                }))
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. 300"
            />
          </div>
        </div>

        {/* Detect button */}
        <button
          onClick={detectCurrentLocation}
          disabled={fetchingLocation}
          className="text-sm text-blue-600 underline hover:text-blue-800 disabled:opacity-50"
        >
          {fetchingLocation ? "Detecting..." : "📡 Use my current location as office location"}
        </button>

        {/* Feedback message */}
        {msg && (
          <div
            className={`text-sm px-4 py-2 rounded-md ${
              msg.type === "success"
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* Save button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-900 hover:bg-blue-800 text-white px-5 py-2 rounded-md text-sm font-semibold disabled:opacity-60 transition-colors"
          >
            {saving ? "Saving..." : "Save Geofence Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
