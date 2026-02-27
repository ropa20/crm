// components/BlockTaskModal.tsx
"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBan, faTimes, faSave, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { useState } from "react";
import SearchableSelect from "./searchableSelect"; // assuming you have this

interface BlockTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: any | null;
  employees: { label: string; value: string }[]; // for responsible person dropdown
  onConfirm: (reason: string, responsibleId?: string) => Promise<void>;
}

export default function BlockTaskModal({
  isOpen,
  onClose,
  task,
  employees,
  onConfirm,
}: BlockTaskModalProps) {
  const [reason, setReason] = useState("");
  const [responsible, setResponsible] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError("Please enter a reason for blocking the task");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onConfirm(reason.trim(), responsible || undefined);
      setReason("");
      setResponsible("");
      onClose();
    } catch (err) {
      setError("Failed to block task. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden border border-gray-200"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-rose-600 to-rose-700 px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FontAwesomeIcon icon={faBan} className="text-xl" />
                  <h2 className="text-xl font-semibold">Block Task</h2>
                </div>
                <button
                  onClick={onClose}
                  className="text-white/80 hover:text-white transition"
                >
                  <FontAwesomeIcon icon={faTimes} className="text-xl" />
                </button>
              </div>
              <p className="mt-1 text-white/80 text-sm">
                {task?.name || "Selected Task"}
              </p>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Reason for Blocking <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter detailed reason why this task is blocked..."
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none resize-none"
                />
              </div>

              {/* Responsible Person */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tag Responsible Person (optional)
                </label>
                <SearchableSelect
                  options={employees}
                  value={responsible}
                  onChange={(val: string) => setResponsible(val)}
                  placeholder="Select responsible employee..."
                  //@ts-ignore
                  isClearable
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-2.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition flex items-center gap-2 disabled:opacity-70"
              >
                {loading ? (
                  <FontAwesomeIcon icon={faSpinner} spin />
                ) : (
                  <FontAwesomeIcon icon={faSave} />
                )}
                {loading ? "Blocking..." : "Block Task"}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}