"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";

interface DeadlineChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: any; // the selected task object
  onConfirm: (newDate: string, reason: string, notifyAssignor: boolean) => void;
}

export default function DeadlineChangeModal({
  isOpen,
  onClose,
  task,
  onConfirm,
}: DeadlineChangeModalProps) {
  const [newDate, setNewDate] = useState(task?.dueDate || "");
  const [reason, setReason] = useState("");
  const [notifyAssignor, setNotifyAssignor] = useState(true);
  const [error, setError] = useState("");

  if (!isOpen || !task) return null;

  const formatDateForDisplay = (dateStr: string) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: undefined,
    });
  };

  const handleSubmit = () => {
    if (!newDate) {
      setError("Please select a new deadline date");
      return;
    }
    if (!reason.trim()) {
      setError("Reason is required");
      return;
    }

    onConfirm(newDate, reason.trim(), notifyAssignor);
    setReason("");
    setError("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-deepblue text-white px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Deadline Change</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-deepblue mb-1">
              Old Date
            </label>
            <div className="text-gray-900 font-medium">
              {formatDateForDisplay(task.dueDate)}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-deepblue mb-1">
              New Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 border border-deepblue rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-deepblue mb-1">
              Reason (required) <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-deepblue rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Please explain why the deadline needs to be changed..."
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="notify"
              checked={notifyAssignor}
              onChange={(e) => setNotifyAssignor(e.target.checked)}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="notify" className="ml-2 text-sm text-gray-700">
              Notify assignor
            </label>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border border-deepblue rounded-md text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-deepblue text-white rounded-md hover:bg-indigo-700 transition"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}