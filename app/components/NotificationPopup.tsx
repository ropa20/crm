"use client";

import { useRouter } from "next/navigation";

interface NotificationPopupProps {
  pollData: any[];
}

export default function NotificationPopup({ pollData }: NotificationPopupProps) {
  const router = useRouter();

  console.log("🔔 NotificationPopup received pollData:", pollData);

  if (!pollData || pollData.length === 0) return null; // Don't show popup if there's nothing to show

  return (
    <div className="fixed top-10 right-2 z-50 w-80 max-h-[90vh] overflow-y-auto bg-white shadow-xl rounded-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">New Notifications</h2>
      <ul className="space-y-4">
        {pollData.map((notification) => (
          <li key={notification._id} className="p-3 rounded border border-gray-200 shadow-sm">
            <div className="font-semibold text-gray-900">{notification.name}</div>
            {notification.desc && (
              <div className="text-sm text-gray-600 mt-1">{notification.desc}</div>
            )}
            {notification.priority && (
              <div className="text-xs text-red-500 mt-1">Priority: {notification.priority}</div>
            )}
            <div className="text-xs text-gray-400 mt-2">
              From: {notification.by?.employeeName ?? "System"}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
