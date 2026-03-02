"use client";

import React, { useEffect, useRef } from "react";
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
const audioUnlocked = useRef(false);


useEffect(() => {
  const unlockAudio = () => {
    if (!audioUnlocked.current) {
      audioRef.current = new Audio("/sound/notification.mp3");
      audioRef.current.volume = 0.85;
      audioUnlocked.current = true;
      console.log("🔓 Audio unlocked by user interaction");
    }
  };

  window.addEventListener("click", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });

  return () => {
    window.removeEventListener("click", unlockAudio);
    window.removeEventListener("keydown", unlockAudio);
  };
}, []);
  // Confetti + sound on first appearance
useEffect(() => {
  if (isVisible && pollData?.length > 0 && audioUnlocked.current) {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#6366f1", "#a78bfa", "#f472b6", "#60a5fa"],
    });

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch((err) => {
        console.debug("Playback blocked:", err.message);
      });
    }
  }
}, [isVisible, pollData?.length]);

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

  // ────────────────────────────────────────────────────────────────
  // Fixed timezone-aware version – assumes server sends UTC dates
  // ────────────────────────────────────────────────────────────────
 const getTimeAgo = (dueDate?: string): string => {
  if (!dueDate) return "";

  // DO NOT append Z. Let browser parse ISO offset correctly.
  const due = new Date(dueDate);

  if (isNaN(due.getTime())) return "Invalid date";

  const now = new Date();

  const diffMs = due.getTime() - now.getTime();
  const absDiffMs = Math.abs(diffMs);

  const diffMinutes = Math.floor(absDiffMs / (1000 * 60));
  const diffHours = Math.floor(absDiffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));

  // Overdue
  if (diffMs < 0) {
    if (diffDays >= 2) return `Overdue ${diffDays} days ago`;
    if (diffDays === 1) return "Overdue yesterday";
    if (diffHours >= 1) return `Overdue ${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    return "Overdue";
  }

  // Upcoming
  if (diffDays > 1) return `Due in ${diffDays} days`;
  if (diffDays === 1) return "Due tomorrow";

  if (diffHours > 0) return `Due in ${diffHours} hour${diffHours > 1 ? "s" : ""}`;
  if (diffMinutes > 0) return `Due in ${diffMinutes} minute${diffMinutes > 1 ? "s" : ""}`;

  return "Due today";
};

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal container */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 60 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 60 }}
              transition={{ type: "spring", damping: 22, stiffness: 280 }}
              className="bg-gradient-to-br from-white/97 to-indigo-50/92 backdrop-blur-xl rounded-3xl shadow-2xl border border-indigo-100/60 w-full max-w-2xl max-h-[92vh] overflow-hidden relative"
            >
              {/* Header */}
              <div className="relative bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-7 sm:px-8 sm:py-8 text-white">
                <motion.div
                  animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
                  transition={{ duration: 1.4, repeat: 1 }}
                  className="absolute -top-7 left-1/2 -translate-x-1/2 w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-xl"
                >
                  <FontAwesomeIcon icon={faBell} className="text-indigo-600 text-3xl" />
                </motion.div>

                <h2 className="text-2xl sm:text-3xl font-bold text-center mt-5">
                  New Task{pollData.length > 1 ? "s" : ""} Assigned!
                </h2>
                <p className="text-indigo-100/90 text-center text-sm sm:text-base mt-2">
                  {pollData.length} new notification{pollData.length !== 1 ? "s" : ""}
                </p>
              </div>

              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/25 hover:bg-black/45 rounded-full w-10 h-10 flex items-center justify-center transition-all z-10"
                aria-label="Close notifications"
              >
                <FontAwesomeIcon icon={faTimes} className="text-lg" />
              </button>

              {/* Notification list */}
              <div className="p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[58vh] scrollbar-thin scrollbar-thumb-indigo-300/50 scrollbar-track-transparent">
                {pollData.map((notification, index) => (
                  <motion.div
                    key={notification._id || index}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.08, duration: 0.4 }}
                    className="bg-white/85 backdrop-blur-sm rounded-2xl border border-indigo-100/70 shadow-md hover:shadow-xl hover:border-indigo-300/80 transition-all group"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center flex-shrink-0 shadow-md">
                          <FontAwesomeIcon icon={faBell} className="text-white text-2xl" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 group-hover:text-indigo-700 transition-colors text-lg leading-tight">
                            {notification.name || "New Task Assigned"}
                          </h3>

                          {notification.desc && (
                            <p className="text-gray-600 mt-2 line-clamp-2 text-sm">
                              {notification.desc}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-x-4 gap-y-2.5 mt-4 text-xs">
                            {notification.priority && (
                              <div
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${getPriorityColor(
                                  notification.priority
                                )}`}
                              >
                                <FontAwesomeIcon icon={faExclamationTriangle} className="text-xs" />
                                <span className="font-medium">{notification.priority}</span>
                              </div>
                            )}

                            {notification.dueDate && (
                              <div className="flex items-center gap-1.5 text-blue-700/90">
                                <FontAwesomeIcon icon={faCalendarDays} className="text-sm" />
                                <span className="font-medium">{getTimeAgo(notification.dueDate)}</span>
                              </div>
                            )}

                            {notification.by?.employeeName && (
                              <div className="flex items-center gap-1.5 text-purple-700/90">
                                <FontAwesomeIcon icon={faUser} className="text-sm" />
                                <span>From: {notification.by.employeeName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex border-t border-gray-100/80 bg-gray-50/70 px-5 py-3.5 gap-3">
                      <button
                        onClick={() => {
                          router.push(`/leadSystem/taskmanage/${notification._id}`);
                          onClose();
                        }}
                        className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl transition font-medium shadow-sm"
                      >
                        <FontAwesomeIcon icon={faEye} />
                        View Task
                      </button>

                      <button
                        onClick={onClose}
                        className="flex items-center justify-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 px-6 rounded-xl transition font-medium"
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