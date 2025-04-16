"use client";

import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheckCircle, faEye } from "@fortawesome/free-solid-svg-icons";

interface NotificationPopupProps {
  pollData: any;
  markAsRead: (args: { endpoint: string; id: string; onSuccess: () => void }) => void;
  fetchReminders: () => void;
}

export default function NotificationPopup({
  pollData,
  markAsRead,
  fetchReminders,
}: NotificationPopupProps) {
  const router = useRouter();

  const notificationTypes = [
    {
      key: "reminders",
      label: (item: any) => item.message,
      viewRoute: (item: any) => `/reminder/${item.leadId}`,
      endpoint: "/api/reminders",
    },
    {
        key: "tasks",
        label: (item: any) => `Tasks: ${item.name}`,
        viewRoute: (item: any) => `/mytask/${item._id}`,
        endpoint: "/api/tasks",
      },
    {
      key: "admissions",
      label: (item: any) => `Admission Enquiry: ${item.name}`,
      viewRoute: (item: any) => `/admission/${item._id}`,
      endpoint: "/api/admission",
    },
    {
      key: "contacts",
      label: (item: any) => `Contacted Us: ${item.name}`,
      viewRoute: (item: any) => `/contact/${item._id}`,
      endpoint: "/api/contact",
    },
    {
      key: "visit",
      label: (item: any) => `Visit Enquiries: ${item.name}`,
      viewRoute: (item: any) => `/visit/${item._id}`,
      endpoint: "/api/visit",
    },
    {
      key: "users",
      label: (item: any) => `Users: ${item.name}`,
      viewRoute: (item: any) => `/user/${item._id}`,
      endpoint: "/api/users",
    },
  ];

  const hasNotifications = Object.values(pollData || {}).some(
    (arr: any) => Array.isArray(arr) && arr.length > 0
  );

  if (!hasNotifications) return null;

  return (
    <div className="fixed top-10 right-2 z-50 w-80 max-h-[90vh] overflow-y-auto bg-white shadow-xl rounded-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">New Notifications</h2>
      <ul className="space-y-4">
        {notificationTypes.map(({ key, label, viewRoute, endpoint }) =>
          pollData?.[key]?.map((item: any) => (
            <li key={item._id} className="border rounded-lg bg-gray-50 p-4">
              <p className="text-gray-700 font-semibold">{label(item)}</p>

              {key === "admissions" && (
                <>
                  <p className="text-sm text-gray-600">{item.collegeName} - {item.courseName}</p>
                  <p className="text-sm text-gray-600">Email: {item.email}</p>
                  <p className="text-sm text-gray-600">Phone: {item.phoneNumber}</p>
                  <p className="text-sm text-gray-600">Msg: {item.message}</p>
                </>
              )}
              {key === "contacts" && (
                <>
                  <p className="text-sm text-gray-600">Email: {item.email}</p>
                  <p className="text-sm text-gray-600">Phone: {item.phoneNumber}</p>
                </>
              )}
              {key === "visit" && (
                <>
                  <p className="text-sm text-gray-600">Email: {item.email}</p>
                  <p className="text-sm text-gray-600">Phone: {item.phoneNumber}</p>
                  <p className="text-sm text-gray-600">Date & Time: {item.date}, {item.time}</p>
                </>
              )}
              {key === "users" && (
                <>
                  <p className="text-sm text-gray-600">Phone: {item.phoneNumber}</p>
                </>
              )}

              <div className="mt-3 flex space-x-3">
                <button
                  onClick={() =>
                    markAsRead({ endpoint, id: item._id, onSuccess: fetchReminders })
                  }
                  className="flex items-center gap-1 px-3 py-1 bg-deepblue text-white rounded-lg hover:bg-blue-600 transition"
                >
                  <FontAwesomeIcon icon={faCheckCircle} className="h-5 w-5" />
                  <span className="text-sm">Mark as Read</span>
                </button>
                <button
                  onClick={() => {
                    markAsRead({ endpoint, id: item._id, onSuccess: fetchReminders });
                    router.push(viewRoute(item));
                  }}
                  className="flex items-center gap-1 px-3 py-1 bg-parrotgreen text-white rounded-lg hover:bg-green-600 transition"
                >
                  <FontAwesomeIcon icon={faEye} className="h-5 w-5" />
                  <span className="text-sm">View</span>
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
