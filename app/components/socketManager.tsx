// components/SocketManager.tsx
"use client";

import { useEffect } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";
import socket from "../lib/socket"; // your socket.io-client instance
import toast, { Toaster } from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faClock,
  faExclamationTriangle,
  faCheckCircle,
  faEdit,
  faCommentDots,
  faRedo,
} from "@fortawesome/free-solid-svg-icons";

const SocketManager = () => {
  const { employeeId, employeeName } = useEmployeeContext();

  useEffect(() => {
    if (!employeeId) return;

    console.log(`🔌 SocketManager: Joining room for ${employeeName || "user"} (${employeeId})`);

    // Join personal employee room
    socket.emit("join", employeeId);

    // ────────────────────────────────────────────────
    // Listen to all notification events
    // ────────────────────────────────────────────────

    // 1. New task assigned
    socket.on("taskAssigned", (data) => {
      toast.success(
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faBell} className="text-blue-500" />
          <div>
            <p className="font-medium">New Task Assigned</p>
            <p className="text-sm">{data.name}</p>
            {data.message && <p className="text-xs text-gray-500 mt-1">{data.message}</p>}
          </div>
        </div>,
        { duration: 7000, position: "top-right" }
      );
    });

    // 2. Deadline reminder (24h or 1h)
    socket.on("deadlineReminder", (data) => {
      const isUrgent = data.hoursLeft <= 1;
      toast.custom(
        (t) => (
          <div
            className={`${
              t.visible ? "animate-enter" : "animate-leave"
            } max-w-md w-full bg-white shadow-xl rounded-xl pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden`}
          >
            <div className="p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <FontAwesomeIcon
                    icon={faClock}
                    className={`h-6 w-6 ${isUrgent ? "text-red-500" : "text-amber-500"}`}
                  />
                </div>
                <div className="ml-3 w-0 flex-1">
                  <p className="text-base font-medium text-gray-900">
                    {isUrgent ? "URGENT: " : "Reminder: "}Deadline Approaching
                  </p>
                  <p className="mt-1 text-sm text-gray-600">{data.message}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    Due: {new Date(data.dueDate).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ),
        { duration: 10000 }
      );
    });

    // 3. Task overdue
    socket.on("task-overdue", (data) => {
      toast.error(
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500" />
          <div>
            <p className="font-medium">Task Overdue!</p>
            <p className="text-sm">{data.name}</p>
          </div>
        </div>,
        { duration: 8000 }
      );
    });

    // 4. Priority changed
    socket.on("priorityChanged", (data) => {
      toast(
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faEdit} className="text-purple-500" />
          <div>
            <p className="font-medium">Priority Updated</p>
            <p className="text-sm">
              {data.name}: {data.oldPriority} → <strong>{data.newPriority}</strong>
            </p>
          </div>
        </div>,
        { duration: 6000, icon: "⚡" }
      );
    });

    // 5. New comment / remark
    socket.on("newComment", (data) => {
      toast(
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faCommentDots} className="text-indigo-500" />
          <div>
            <p className="font-medium">New Comment</p>
            <p className="text-sm truncate max-w-xs">{data.comment}</p>
            <p className="text-xs text-gray-500 mt-1">On: {data.name}</p>
          </div>
        </div>,
        { duration: 7000 }
      );
    });

    // 6. Task reopened
    socket.on("taskReopened", (data) => {
      toast.success(
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faRedo} className="text-green-500" />
          <div>
            <p className="font-medium">Task Reopened</p>
            <p className="text-sm">{data.name}</p>
          </div>
        </div>,
        { duration: 6000 }
      );
    });

    // Optional: general task update
    socket.on("task-updated", (data) => {
      console.log("Task updated:", data);
      // You can refresh tasks list here if needed
    });

    return () => {
      socket.disconnect();
      console.log("SocketManager: Disconnected");
    };
  }, [employeeId]);

  return (
    <>
      {/* Toast container - place it here so it's global */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 5000,
          style: {
            borderRadius: "10px",
            background: "#fff",
            boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
          },
        }}
      />
    </>
  );
};

export default SocketManager;