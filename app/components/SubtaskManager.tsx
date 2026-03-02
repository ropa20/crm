
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faTimes, faCheckCircle } from "@fortawesome/free-solid-svg-icons";
import apiClient from "../utils/apiClient"; // adjust path
import toast from "react-hot-toast";

interface Subtask {
  _id?: string;        // backend ID if exists
  text: string;
  completed: boolean;
  priority?: "HIGH" | "MEDIUM" | "LOW";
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
  // Filter only subtasks that are NOT yet completed
  const pendingSubtasks = subtasks.filter(s => !s.completed);

  if (!isOpen) return null;

  const handleMarkComplete = async (subtask: Subtask) => {
    if (!subtask._id) {
      toast.error("Cannot update this subtask (missing ID)");
      return;
    }

    try {
      // Call your backend to mark this specific subtask as done
      await apiClient.patch(`/api/tasks/${taskId}/subtasks/${subtask._id}/complete`, {
        completed: true,
      });

      toast.success("Subtask marked as done!");
      onSubtaskUpdated(); // refresh main task list
      onClose();           // close modal after success (optional – you can keep open)
    } catch (err) {
      console.error(err);
      toast.error("Failed to mark subtask as done");
    }
  };

  const handleMarkAll = async () => {
    try {
      // Optional: mark all at once (if backend supports)
      await apiClient.patch(`/api/tasks/${taskId}/subtasks/complete-all`, {
        subtaskIds: pendingSubtasks.map(s => s._id),
      });

      toast.success("All subtasks marked as done!");
      onSubtaskUpdated();
      onClose();
    } catch (err) {
      toast.error("Failed to mark all subtasks");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b bg-gradient-to-r from-indigo-50 to-blue-50">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-indigo-900">
                    Complete Subtasks
                  </h3>
                  <p className="text-sm text-indigo-700 mt-0.5 truncate max-w-[300px]">
                    {taskName}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-gray-800 text-xl"
                >
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 max-h-[55vh] overflow-y-auto">
              {pendingSubtasks.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 text-4xl mb-3" />
                  <p>All subtasks are already completed!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingSubtasks.map((sub) => (
                    <div
                      key={sub._id}
                      onClick={() => handleMarkComplete(sub)}
                      className="flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer transition-all group"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-6 h-6 rounded-full border-2 border-gray-300 group-hover:border-indigo-500 flex items-center justify-center transition-colors">
                          <FontAwesomeIcon icon={faCheck} className="text-transparent group-hover:text-indigo-600 text-sm" />
                        </div>
                        <span className="text-gray-800 font-medium group-hover:text-indigo-700 transition-colors">
                          {sub.text}
                        </span>
                      </div>

                      {sub.priority && (
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          sub.priority === "HIGH" ? "bg-red-100 text-red-700" :
                          sub.priority === "MEDIUM" ? "bg-amber-100 text-amber-700" :
                          "bg-emerald-100 text-emerald-700"
                        }`}>
                          {sub.priority}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-between items-center">
              <button
                onClick={onClose}
                className="px-5 py-2.5 text-gray-700 font-medium rounded-lg border border-gray-300 hover:bg-gray-100 transition"
              >
                Close
              </button>

              {pendingSubtasks.length > 1 && (
                <button
                  onClick={handleMarkAll}
                  className="px-6 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition shadow-sm"
                >
                  Mark All Done
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};