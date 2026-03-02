"use client";

import { useEffect } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";
import socket from "../lib/socket";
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

// 🔹 Format due date in IST consistently
const formatIST = (dateStr: string) => {
  const raw = new Date(dateStr);

  // Normalize to end-of-day IST
  const istEndOfDay = new Date(
    raw.getFullYear(),
    raw.getMonth(),
    raw.getDate(),
    23, 59, 0
  );

  return istEndOfDay.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// 🔹 Calculate remaining time safely
const getTimeLeftText = (dueDate: string) => {
  if (!dueDate) return "";

  // 1️⃣ Parse original date
  const raw = new Date(dueDate);

  if (isNaN(raw.getTime())) return "Invalid date";

  // 2️⃣ Convert to IST end-of-day (23:59:59)
  const istEndOfDay = new Date(
    raw.getFullYear(),
    raw.getMonth(),
    raw.getDate(),
    23, 59, 59, 999
  );

  const now = new Date();

  const diffMs = istEndOfDay.getTime() - now.getTime();

  if (diffMs <= 0) return "Overdue";

  const diffMin = Math.ceil(diffMs / 60000);
  const diffHr = Math.ceil(diffMs / 3600000);

  if (diffHr >= 24) return `Due in ${Math.ceil(diffHr / 24)} day(s)`;
  if (diffHr >= 1) return `Due in ${diffHr} hour(s)`;
  if (diffMin > 0) return `Due in ${diffMin} min`;
  return "Due very soon";
};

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
            {data.message && (
              <p className="text-xs text-gray-500 mt-1">{data.message}</p>
            )}
          </div>
        </div>,
        { duration: 7000 }
      );
    });

    // 2. Deadline reminder (FIXED)
    socket.on("deadlineReminder", (data) => {
      const timeLeft = getTimeLeftText(data.dueDate);
      const isUrgent = timeLeft.includes("min") || timeLeft === "Due very soon";

      toast.custom(
        (t) => (
          <div
            className={`${
              t.visible ? "animate-enter" : "animate-leave"
            } max-w-md w-full bg-white shadow-xl rounded-xl ring-1 ring-black ring-opacity-5 overflow-hidden`}
          >
            <div className="p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <FontAwesomeIcon
                    icon={faClock}
                    className={`h-6 w-6 ${
                      isUrgent ? "text-red-500" : "text-amber-500"
                    }`}
                  />
                </div>

                <div className="ml-3 flex-1">
                  <p className="text-base font-semibold text-gray-900">
                    {isUrgent ? "URGENT: " : "Reminder: "}Deadline Approaching
                  </p>

                  <p className="mt-1 text-sm text-gray-600">{data.message}</p>

                  {/* ✅ Correct IST timeline */}
                  <p className="mt-2 text-xs text-gray-500">
                    Due: {formatIST(data.dueDate)}
                  </p>

                  {/* ✅ Accurate remaining time */}
                  <p className="mt-1 text-xs font-medium text-indigo-600">
                    {timeLeft}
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
            <p className="text-xs text-gray-500 mt-1">
              Due: {formatIST(data.dueDate)}
            </p>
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
        { duration: 6000 }
      );
    });

    // 5. New comment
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

    return () => {
      socket.disconnect();
    };
  }, [employeeId]);

  return <Toaster position="top-right" />;
};

export default SocketManager;