"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";

interface ReopenTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskName: string;
  onConfirm: (reason: string) => void;
}

export default function ReopenTaskModal({
  isOpen,
  onClose,
  taskName,
  onConfirm,
}: ReopenTaskModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError("Reason is required");
      return;
    }
    onConfirm(reason.trim());
    setReason("");
    setError("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-amber-600 text-white px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Reopen Task</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <p className="text-gray-700">
            You are about to <strong>reopen</strong> the task:
          </p>
          <p className="font-medium text-gray-900 break-words">
            "{taskName}"
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reason (required) <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Type reason here..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            />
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
            className="px-5 py-2 bg-white border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700 transition font-medium"
          >
            Reopen
          </button>
        </div>
      </div>
    </div>
  );
}