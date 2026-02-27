"use client";

import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheckCircle,
  faSpinner,
  faBan,
  faClock,
  faTimesCircle,
} from "@fortawesome/free-solid-svg-icons";

interface StatusModalProps {
  show: boolean;
  onClose: () => void;
  onStatusChange: (status: string) => void;
  onRequestBlock?: () => void;      // ← NEW: special handler for BLOCKED
  isOverdue?: boolean;
}

const StatusModal: React.FC<StatusModalProps> = ({
  show,
  onClose,
  onStatusChange,
  onRequestBlock,
}) => {
  if (!show) return null;

  const statuses = [
    {
      value: "DONE",
      label: "Done",
      color: "bg-emerald-500 hover:bg-emerald-600",
      icon: faCheckCircle,
      textColor: "text-white",
    },
    {
      value: "PROGRESS",
      label: "In Progress",
      color: "bg-blue-500 hover:bg-blue-600",
      icon: faSpinner,
      textColor: "text-white",
    },
    {
      value: "REVIEW",
      label: "Review",
      color: "bg-purple-500 hover:bg-purple-600",
      icon: faClock,
      textColor: "text-white",
    },
    {
      value: "BLOCKED",
      label: "Blocked",
      color: "bg-rose-500 hover:bg-rose-600",
      icon: faBan,
      textColor: "text-white",
    },
    {
      value: "PENDING",
      label: "Pending",
      color: "bg-amber-500 hover:bg-amber-600",
      icon: faTimesCircle,
      textColor: "text-white",
    },
  ];

  const handleStatusClick = (status: string) => {
    if (status === "BLOCKED" && onRequestBlock) {
      // Instead of changing status, trigger block modal flow
      onRequestBlock();
      onClose(); // close status modal
    } else {
      onStatusChange(status);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-gray-100">
          <h2 className="text-xl font-semibold text-gray-900 text-center">
            Update Task Status
          </h2>
          <p className="text-sm text-gray-500 text-center mt-1">
            Choose the current status of the task
          </p>
        </div>

        {/* Status Buttons */}
        <div className="p-6 space-y-3">
          {statuses.map((status) => (
            <button
              key={status.value}
              onClick={() => handleStatusClick(status.value)}
              className={`
                w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-xl
                font-medium text-base transition-all duration-200
                shadow-sm hover:shadow-md active:scale-[0.98]
                ${status.color} ${status.textColor}
              `}
            >
              <FontAwesomeIcon icon={status.icon} className="text-lg" />
              {status.label}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="
              px-6 py-2.5 rounded-xl text-gray-700 font-medium
              border border-gray-300 hover:bg-gray-100
              transition-all duration-200 active:scale-95
            "
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default StatusModal;