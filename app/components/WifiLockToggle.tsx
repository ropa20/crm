"use client";
import React, { useState } from "react";
import apiClient from "@/app/utils/apiClient";

interface WifiLockToggleProps {
  employeeId: string;
  initialEnabled: boolean;
  initialOfficeIp?: string;
  onUpdated?: (enabled: boolean, ip: string) => void;
}

export default function WifiLockToggle({
  employeeId,
  initialEnabled,
  initialOfficeIp,
  onUpdated,
}: WifiLockToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [officeIp, setOfficeIp] = useState(initialOfficeIp ?? "");
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showMsg = (type: "success" | "error", text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  /** Fetch the current public IP from the server and use it as the office IP */
  const detectCurrentIp = async () => {
    setDetecting(true);
    try {
      const res = await fetch("/api/check-ip");
      const data = await res.json();
      if (data.ip && data.ip !== "unknown") {
        setOfficeIp(data.ip);
        showMsg("success", `Detected IP: ${data.ip} — Review and save.`);
      } else {
        showMsg("error", "Could not detect IP. Please enter manually.");
      }
    } catch {
      showMsg("error", "Failed to detect IP. Please enter manually.");
    } finally {
      setDetecting(false);
    }
  };

  const handleSave = async () => {
    if (enabled && !officeIp.trim()) {
      showMsg("error", "Please set the office IP before enabling WiFi Lock.");
      return;
    }
    setSaving(true);
    try {
      await apiClient.patch(`/api/employees/wifi-lock?id=${employeeId}`, {
        wifiLockEnabled: enabled,
        officeIp: officeIp.trim(),
      });
      showMsg("success", "WiFi Lock settings saved successfully.");
      onUpdated?.(enabled, officeIp.trim());
    } catch {
      showMsg("error", "Failed to save WiFi Lock settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-5 bg-white shadow-lg rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-900 to-indigo-700">
        <div>
          <h3 className="text-white font-semibold text-lg">WiFi Network Lock</h3>
          <p className="text-indigo-200 text-sm">
            Auto-logout employee if not connected to the office network
          </p>
        </div>

        {/* Toggle switch */}
        <button
          onClick={() => setEnabled((v) => !v)}
          className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors duration-300 focus:outline-none ${
            enabled ? "bg-green-400" : "bg-gray-400"
          }`}
          aria-label="Toggle WiFi Lock"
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
            {enabled
              ? "WiFi Lock ENABLED — employee must be on office network"
              : "WiFi Lock DISABLED"}
          </span>
        </div>

        {/* How it works info box */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-md px-4 py-3 text-xs text-indigo-700 leading-relaxed">
          <strong>How it works:</strong> All devices on the same office WiFi/router share the same
          public IP. The system checks whether the employee's current IP matches the saved office IP
          every 60 seconds.
        </div>

        {/* IP field */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Office Public IP Address
          </label>
          <input
            type="text"
            value={officeIp}
            onChange={(e) => setOfficeIp(e.target.value)}
            placeholder="e.g. 103.21.58.240"
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
          />
        </div>

        {/* Detect button */}
        <button
          onClick={detectCurrentIp}
          disabled={detecting}
          className="text-sm text-indigo-600 underline hover:text-indigo-800 disabled:opacity-50"
        >
          {detecting ? "Detecting…" : "🌐 Use my current IP as office IP"}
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

        {/* Save */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-indigo-900 hover:bg-indigo-800 text-white px-5 py-2 rounded-md text-sm font-semibold disabled:opacity-60 transition-colors"
          >
            {saving ? "Saving…" : "Save WiFi Lock Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
