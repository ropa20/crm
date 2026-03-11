
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faTimes, faCheckCircle, faSpinner } from "@fortawesome/free-solid-svg-icons";
import apiClient from "../utils/apiClient"; // adjust path
import toast from "react-hot-toast";
import { useState } from "react";

interface Subtask {
  _id?: string;        // backend ID if exists
  text: string;
  completed: boolean;
  priority?: "HIGH" | "MEDIUM" | "LOW";
  assignedTo?: {
    id: string;
    name: string;
  };

  dueDate?: string;
}

interface SubtaskCompleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  taskName: string;
  subtasks: Subtask[];
  onSubtaskUpdated: () => void;
}

export const SubtaskCompleteModal = ({
  isOpen,
  onClose,
  taskId,
  taskName,
  subtasks,
  onSubtaskUpdated,
}: SubtaskCompleteModalProps) => {
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [localSubtasks, setLocalSubtasks] = useState<Subtask[]>(() => 
    subtasks.map(s => ({ ...s })) // deep copy on open
  );

  if (!isOpen) return null;

  const pending = localSubtasks.filter(s => !s.completed);

  const markAsDone = async (index: number) => {
    if (loadingIndex !== null) return;
    setLoadingIndex(index);

    try {
      const updated = localSubtasks.map((s, i) =>
        i === index ? { ...s, completed: true } : { ...s }
      );

      setLocalSubtasks(updated); // optimistic UI update

      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });

      toast.success("Subtask marked as done!");
      onSubtaskUpdated();
      // Close after success
      setTimeout(onClose, 600);
    } catch (err) {
      console.error(err);
      toast.error("Failed to mark done");
      // Revert optimistic update if needed
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.92 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b bg-gradient-to-r from-indigo-50 to-blue-50">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-indigo-900">Complete Subtasks</h3>
                  <p className="text-sm text-indigo-700 mt-0.5 truncate max-w-[320px]">{taskName}</p>
                </div>
                <button onClick={onClose} className="text-gray-600 hover:text-gray-900 text-xl">
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto max-h-[55vh]">
              {pending.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 text-5xl mb-4" />
                  <p className="text-lg font-medium">All subtasks completed!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pending.map((sub, idx) => {
                    const isLoading = loadingIndex === idx;
                    return (
                      <div
                        key={sub._id || idx}
                        onClick={() => !isLoading && markAsDone(idx)}
                        className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer group ${
                          isLoading ? "opacity-60 cursor-wait bg-gray-50" : "hover:bg-indigo-50/30 hover:border-indigo-400"
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 group-hover:border-indigo-500 flex items-center justify-center flex-shrink-0">
                            {isLoading ? (
                              <FontAwesomeIcon icon={faSpinner} className="text-indigo-600 animate-spin text-sm" />
                            ) : (
                              <FontAwesomeIcon icon={faCheck} className="text-transparent group-hover:text-indigo-600 text-sm" />
                            )}
                          </div>
                          <span className="text-gray-800 font-medium group-hover:text-indigo-700 break-words">
                            {sub.text || "Unnamed subtask"}
                          </span>
                        </div>
                        {sub.priority && (
                          <span className={`text-xs px-3 py-1 rounded-full font-medium flex-shrink-0 ${
                            sub.priority === "HIGH" ? "bg-red-100 text-red-700" :
                            sub.priority === "MEDIUM" ? "bg-amber-100 text-amber-700" :
                            "bg-emerald-100 text-emerald-700"
                          }`}>
                            {sub.priority}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end">
              <button
                onClick={onClose}
                disabled={loadingIndex !== null}
                className="px-6 py-2.5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};