"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBell,
  faEye,
  faTrashCan,
  faCalendarDays,
  faExclamationTriangle,
  faUser,
  faCommentDots,
  faCheckCircle,
} from "@fortawesome/free-solid-svg-icons";
import confetti from "canvas-confetti";

interface NotificationPopupProps {
  pollData: any[]; // array of new notifications/tasks
  isVisible: boolean;
  onClose: () => void;
}

export default function NotificationPopup({
  pollData,
  isVisible,
  onClose,
}: NotificationPopupProps) {
  const router = useRouter();

  // Confetti + sound on first appearance
  useEffect(() => {
    if (isVisible && pollData.length > 0) {
      // Confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#a78bfa", "#f472b6", "#60a5fa"],
      });

      // Play notification sound
      const audio = new Audio("/sound/notification.mp3");
      audio.volume = 1.0;
      audio.currentTime = 0;

      audio.play()
        .then(() => console.log("Notification sound played"))
        .catch((err) => {
          console.warn("Sound blocked (needs user interaction):", err.message);
        });
    }
  }, [isVisible, pollData.length]);

  if (!isVisible || !pollData || pollData.length === 0) return null;

  const getPriorityColor = (priority?: string) => {
    switch (priority?.toUpperCase()) {
      case "HIGH":
        return "bg-red-50 text-red-700 border-red-200";
      case "MEDIUM":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "LOW":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  // ────────────────────────────────────────────────
  // Improved getTimeAgo – correct "Due today" handling
  // ────────────────────────────────────────────────
  const getTimeAgo = (dueDate?: string): string => {
    if (!dueDate) return "";

    const now = new Date();
    const due = new Date(dueDate);

    if (isNaN(due.getTime())) return "Invalid date";

    const diffMs = due.getTime() - now.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    // Already past due date/time → Overdue
    if (diffMs < 0) {
      if (Math.abs(diffDays) >= 2) {
        return `Overdue ${Math.abs(diffDays)} days ago`;
      }
      if (Math.abs(diffDays) === 1) {
        return "Overdue yesterday";
      }
      if (Math.abs(diffHours) >= 1) {
        return `Overdue ${Math.abs(diffHours)} hour${Math.abs(diffHours) > 1 ? "s" : ""} ago`;
      }
      return "Overdue";
    }

    // Future or today
    if (diffDays > 1) {
      return `Due in ${diffDays} days`;
    }
    if (diffDays === 1) {
      return "Due tomorrow";
    }

    // Same day
    if (diffHours > 0) {
      return `Due in ${diffHours} hour${diffHours > 1 ? "s" : ""}`;
    }
    if (diffMinutes > 0) {
      return `Due in ${diffMinutes} minute${diffMinutes > 1 ? "s" : ""}`;
    }

    return "Due today";
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 50 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="bg-gradient-to-br from-white/95 to-indigo-50/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-indigo-100/50 w-full max-w-2xl max-h-[90vh] overflow-hidden relative"
            >
              {/* Header */}
              <div className="relative bg-gradient-to-r from-indigo-600 to-purple-600 px-8 py-6 text-white">
                <motion.div
                  animate={{ rotate: [0, -15, 15, -10, 10, 0] }}
                  transition={{ duration: 1.5, repeat: 1 }}
                  className="absolute -top-6 left-1/2 -translate-x-1/2 w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg"
                >
                  <FontAwesomeIcon icon={faBell} className="text-indigo-600 text-3xl" />
                </motion.div>

                <h2 className="text-2xl font-bold text-center mt-4">
                  New Task{pollData.length > 1 ? "s" : ""} Assigned!
                </h2>
                <p className="text-indigo-100 text-center text-sm mt-1">
                  {pollData.length} new notification{pollData.length !== 1 ? "s" : ""}
                </p>
              </div>

              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/30 hover:bg-black/50 rounded-full w-10 h-10 flex items-center justify-center transition-all z-10"
                aria-label="Close"
              >
                <FontAwesomeIcon icon={faTimes} className="text-lg" />
              </button>

              {/* Notification items */}
              <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh]">
                {pollData.map((notification, index) => (
                  <motion.div
                    key={notification._id || index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/80 backdrop-blur-sm rounded-2xl border border-indigo-100 shadow-md hover:shadow-xl hover:border-indigo-300 transition-all group overflow-hidden"
                  >
                    <div className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center flex-shrink-0 shadow-md">
                          <FontAwesomeIcon icon={faBell} className="text-white text-2xl" />
                        </div>

                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 group-hover:text-indigo-700 transition text-lg">
                            {notification.name || "New Task Assigned"}
                          </h3>

                          {notification.desc && (
                            <p className="text-gray-600 mt-1.5 line-clamp-2 text-sm">
                              {notification.desc}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs">
                            {notification.priority && (
                              <div
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${getPriorityColor(notification.priority)}`}
                              >
                                <FontAwesomeIcon icon={faExclamationTriangle} />
                                <span className="font-medium">{notification.priority}</span>
                              </div>
                            )}

                            {notification.dueDate && (
                              <div className="flex items-center gap-1.5 text-blue-700">
                                <FontAwesomeIcon icon={faCalendarDays} />
                                <span className="font-medium">{getTimeAgo(notification.dueDate)}</span>
                              </div>
                            )}

                            {notification.by?.employeeName && (
                              <div className="flex items-center gap-1.5 text-purple-700">
                                <FontAwesomeIcon icon={faUser} />
                                <span>From: {notification.by.employeeName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex border-t border-gray-100 bg-gray-50/80 px-5 py-3 gap-3">
                      <button
                        onClick={() => {
                          router.push(`/leadSystem/taskmanage/${notification._id}`);
                          onClose();
                        }}
                        className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 transition font-medium"
                      >
                        <FontAwesomeIcon icon={faEye} />
                        View Task
                      </button>

                      <button
                        onClick={onClose}
                        className="flex items-center justify-center gap-2 bg-gray-200 text-gray-700 py-2.5 px-5 rounded-lg hover:bg-gray-300 transition"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                        Dismiss
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}