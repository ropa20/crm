"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSearch,
  faTimes,
  faClock,
  faEdit,
  faTasks,
  faCheck,
  faCheckCircle,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import Table from "../../components/table";
import Loader from "../../components/loader";
import StatusModal from "../../components/statusModal";
import RemarkModal from "../../components/remarkModal";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import apiClient from "../../utils/apiClient";
import { useEmployeeContext } from "../../contexts/employeeContext";
import { io } from "socket.io-client";
import DeadlineChangeModal from "../../components/deadlineChangeModal";
import BlockTaskModal from "../../components/BlockTaskModal";
import toast from "react-hot-toast";

const statuses = ["PENDING", "PROGRESS", "REVIEW", "BLOCKED", "DONE", "OVERDUE"];

// Subtask Completion Modal (kept for checkbox-style "mark done")
/* const SubtaskCompleteModal = ({
  isOpen,
  onClose,
  taskId,
  taskName,
  subtasks,
  onUpdated,
}: {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  taskName: string;
  subtasks: any[];
  onUpdated: () => void;
}) => {
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  console.log("[COMPLETE MODAL] Opened. Task:", taskId, "Subtasks:", subtasks);

  const pending = subtasks.filter((s) => !s.completed);

  const markAsDone = async (index: number) => {
    console.log("[COMPLETE CLICK] Index:", index, "Text:", subtasks[index]?.text);

    if (loadingIndex !== null) return;

    if (index < 0 || index >= subtasks.length) {
      toast.error("Invalid subtask");
      return;
    }

    setLoadingIndex(index);

    try {
      const updated = subtasks.map((s, i) => i === index ? { ...s, completed: true } : s);

      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });

      toast.success("Subtask marked as done!");
      onUpdated();
      onClose();
    } catch (err: any) {
      console.error("[COMPLETE ERROR]", err);
      toast.error("Failed to mark done");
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
            onClick={(e) => e.stopPropagation()}
          >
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

            <div className="p-6 overflow-y-auto max-h-[55vh]">
              {pending.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 text-5xl mb-4" />
                  <p className="text-lg font-medium">All subtasks completed!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pending.map((sub, pendingIdx) => {
                    const realIndex = subtasks.findIndex(s => s.text === sub.text && !s.completed);

                    return (
                      <div
                        key={pendingIdx}
                        onClick={() => realIndex !== -1 && markAsDone(realIndex)}
                        className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer group ${
                          loadingIndex === realIndex ? "opacity-60 cursor-wait bg-gray-50" : "hover:bg-indigo-50/30 hover:border-indigo-400"
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 group-hover:border-indigo-500 flex items-center justify-center flex-shrink-0">
                            {loadingIndex === realIndex ? (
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
}; */

// New Subtask Status Modal (for status change on click)
const SubtaskStatusModal = ({
  isOpen,
  onClose,
  taskId,
  subtask,
  onUpdated,
}: {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  subtask: any;
  onUpdated: () => void;
}) => {

  if (!isOpen || !subtask) return null;

const handleStatusChange = async (newStatus: string) => {
  try {

    const updatedSubtasks = subtask.parentSubtasks.map((s: any, i: number) => {
      if (i === subtask.index) {
        return {
          ...s,
          status: newStatus,
          completed: newStatus === "DONE",
        };
      }
      return s;
    });

    await apiClient.put(`/api/tasks?id=${taskId}`, {
      subtasks: updatedSubtasks,
    });

    toast.success(`Subtask status → ${newStatus}`);

    onUpdated();
    onClose();

  } catch (err) {
    console.error("Subtask update failed:", err);
    toast.error("Failed to update subtask status");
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
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.9 }}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold">Update Subtask Status</h3>
                <button onClick={onClose}>
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>

              <p className="text-sm text-gray-600 mt-2">{subtask.text}</p>
            </div>

            <div className="p-6 space-y-3">
              {statuses.map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(status)}
                  className={`w-full py-3 rounded-lg text-white font-medium ${
                    status === "PENDING"
                      ? "bg-orange-500"
                      : status === "PROGRESS"
                      ? "bg-blue-500"
                      : status === "REVIEW"
                      ? "bg-purple-500"
                      : status === "BLOCKED"
                      ? "bg-red-500"
                      : status === "DONE"
                      ? "bg-green-500"
                      : "bg-gray-500"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="p-4 border-t flex justify-end">
              <button
                onClick={onClose}
                className="px-5 py-2 bg-gray-200 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const MyTaskPageContent = () => {
  const router = useRouter();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();

  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
  const [showSubtaskModal, setShowSubtaskModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showSubtaskStatusModal, setShowSubtaskStatusModal] = useState(false);
  const [selectedTaskForSubtasks, setSelectedTaskForSubtasks] = useState<any>(null);
  const [selectedSubtask, setSelectedSubtask] = useState<any>(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    progress: 0,
    done: 0,
    overdue: 0,
  });

  // ... handleStatusChange, handleBlockTask, openStatusModal, openSubtaskCompleteModal unchanged ...
const handleStatusChange = async (newStatus: string) => {
    if (!selectedItem) return;

    if (newStatus === "BLOCKED") {
      setShowBlockModal(true);
      // We keep status modal open or close it — here we close it for cleaner UX
      setShowStatusModal(false);
      return;
    }

    // Normal status change
    if (selectedItem.status === "OVERDUE" || selectedItem.status === "BLOCKED") {
      toast.error(`Cannot change status for ${selectedItem.status.toLowerCase()} tasks.`);
      return;
    }

    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const updatedAt = new Date(now.getTime() + istOffset).toISOString();

    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem,
        status: newStatus,
        statusUpdatedAt: updatedAt,
      });
      toast.success(`Status updated to ${newStatus}`);
      fetchTasks(currentPage);
      setShowStatusModal(false);
    } catch (err) {
      console.error("Status update failed:", err);
      toast.error("Failed to update status");
    }
  };

  // Handle actual blocking (called from BlockTaskModal)
  const handleBlockTask = async (reason: string, responsibleId?: string) => {
    if (!selectedItem) return;

    try {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const updatedAt = new Date(now.getTime() + istOffset).toISOString();

      const payload = {
        ...selectedItem,
        status: "BLOCKED",
        statusUpdatedAt: updatedAt,
        blockedReason: reason.trim(),
        blockedBy: { employeeName, employeeId, employeeEmail },
        blockedResponsible: responsibleId ? { id: responsibleId } : undefined,
      };

      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      toast.success("Task blocked successfully");
      fetchTasks(currentPage);
      setShowBlockModal(false);
    } catch (err) {
      console.error("Block failed:", err);
      toast.error("Failed to block task. Please try again.");
    }
  };

  const openStatusModal = (item: any) => {
    if (item.status === "OVERDUE" || item.status === "BLOCKED") {
      toast.error(`Cannot change status for ${item.status.toLowerCase()} tasks.`);
      return;
    }
    setSelectedItem(item);
    setShowStatusModal(true);
  };

  const openSubtaskCompleteModal = (task: any) => {
    if (task.status === "DONE" || task.status === "OVERDUE") {
      toast.error("Cannot update subtasks for completed or overdue tasks.");
      return;
    }
    if (!task.subtasks?.length) {
      toast("No subtasks to complete", { icon: "ℹ️" });
      return;
    }
    setSelectedTaskForSubtasks(task);
    setShowSubtaskModal(true);
  };

 
  // Socket.IO real-time refresh (same as TaskManagePage)
  useEffect(() => {
    if (!employeeId) return;

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
    const socket = io(socketUrl, {
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Join employee's personal room
    socket.emit("join", employeeId);

    console.log(`Socket connected for MyTask - Employee: ${employeeId}`);

    const refreshTasks = () => {
      console.log("Socket event triggered refresh in MyTask");
      fetchTasks(currentPage);
    };


    

    // Listen to all relevant events
    socket.on("taskAssigned", refreshTasks);
    socket.on("task-updated", refreshTasks);
    socket.on("task-overdue", refreshTasks);
    socket.on("taskReopened", refreshTasks);
    socket.on("priorityChanged", refreshTasks);
    socket.on("newComment", refreshTasks);
    socket.on("deadlineReminder", refreshTasks); // optional

    // Cleanup on unmount or employeeId/currentPage change
    return () => {
      socket.disconnect();
      console.log("Socket disconnected from MyTask");
    };
  }, [employeeId, currentPage]);

  // Initial fetch + filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks(currentPage);
    }, 300);
    return () => clearTimeout(timer);
  }, [currentPage, pageLimit, selectedStatus, searchQuery, employeeId]);

  const handleView = (item: any) => router.push(`/leadSystem/mytask/${item._id}`);

  const handleRemarkSave = async (remark: string[], remarkUpdatedAt?: string[]) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem,
        remark,
        remarkUpdatedAt,
      });
      fetchTasks(currentPage);
      setShowRemarkModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeadlineChange = async (newDate: string, reason: string, notify: boolean) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem,
        dueDate: newDate,
        deadlineChangeReason: reason,
        deadlineChangeRequestedAt: new Date().toISOString(),
      });
      fetchTasks(currentPage);
      setShowDeadlineModal(false);
    } catch (err) {
      toast.error("Failed to request deadline change");
    }
  };
const openSubtaskStatusModal = (task: any, subtask: any, index: number) => {
  setSelectedTaskForSubtasks(task);

  setSelectedSubtask({
    ...subtask,
    index,
    parentSubtasks: task.subtasks,
  });

  setShowSubtaskStatusModal(true);
};

const fetchTasks = async (page = currentPage) => {
  if (!employeeId) return;

  setLoading(true);
  setError(null);

  try {
    // Add timestamp to prevent any caching
    let url = `/api/tasks?employeeId=${employeeId}&page=${page}&limit=${pageLimit}&ts=${Date.now()}`;
    if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
    if (selectedStatus) url += `&status=${selectedStatus}`;

    const res = await apiClient.get(url, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
    setTasks(res.data?.tasks || []);
    setTotalPages(res.data?.totalPages || 1);
    setStats(res.data?.stats || stats);
  } catch (err) {
    console.error("Failed to fetch tasks:", err);
    setError("Failed to load tasks.");
  } finally {
    setLoading(false);
  }
};

  // Socket.IO, useEffect, handleView, handleRemarkSave, handleDeadlineChange unchanged ...

const columns = [
  { header: "Task Name", accessor: "name", type: "text" },

  {
    header: "Status",
    accessor: "status",
    type: "status",
    render: (status: string) => {
      const colors = {
        PENDING: "bg-amber-100 text-amber-800 border-amber-300",
        PROGRESS: "bg-blue-100 text-blue-800 border-blue-300",
        REVIEW: "bg-purple-100 text-purple-800 border-purple-300",
        BLOCKED: "bg-rose-100 text-rose-800 border-rose-300",
        DONE: "bg-emerald-100 text-emerald-800 border-emerald-300",
        OVERDUE: "bg-red-100 text-red-800 border-red-300 font-semibold",
      };
      return (
        <span
          className={`inline-flex px-3 py-1 text-xs font-medium rounded-full border ${
            colors[status] || "bg-gray-100 text-gray-800"
          }`}
        >
          {status.replace("_", " ")}
        </span>
      );
    },
  },

  { header: "Due Date", accessor: "dueDate", type: "date" },

  // ────────────────────────────────────────────────────────────────
  // Subtask Due – now correctly receives subtasks array
  // ────────────────────────────────────────────────────────────────
 {
  header: "Subtask Due",
  accessor: "subtasks",
  type: "custom",
  render: (subtasksValue: any[] | null, row: any) => {
    const subtasks = Array.isArray(subtasksValue) ? subtasksValue : [];

    if (!subtasks.length) {
      return <span className="text-gray-400 text-sm">No subtasks</span>;
    }

    const dueItems = subtasks
      .filter((sub: any) => sub?.dueDate) // accept ANY date format
      .map((sub: any) => {
        const dateObj = new Date(sub.dueDate);

        if (isNaN(dateObj.getTime())) return null;

        return {
          date: dateObj.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          text: sub.text || "Unnamed",
          assignedId: sub?.assignedTo?.id || "—",
        };
      })
      .filter(Boolean);

    if (!dueItems.length) {
      return <span className="text-gray-400 text-sm">No due dates</span>;
    }

    return (
      <div className="text-xs space-y-1">
        {dueItems.map((item: any, i: number) => (
          <div
            key={i}
            className="text-amber-700 cursor-pointer hover:underline"
            title={`Assigned ID: ${item.assignedId}`}
          >
            {item.date}
            <span className="text-gray-500 text-[10px] ml-1">
              ({item.text.slice(0, 12)}
              {item.text.length > 12 ? "..." : ""})
            </span>
          </div>
        ))}
      </div>
    );
  },
},

  // ────────────────────────────────────────────────────────────────
  // Subtask Status – also needs accessor
  // ────────────────────────────────────────────────────────────────
  {
    header: "Subtask Status",
    accessor: "subtasks",
    type: "custom",
    minWidth: "140px",
    render: (subtasksValue: any[] | null, row: any) => {
      const subtasks = Array.isArray(subtasksValue) ? subtasksValue : [];
      const mySubtasks = subtasks.filter((s: any) => s?.assignedTo?.id === employeeId);
       
      if (mySubtasks.length === 0) {
        return <span className="text-gray-400 text-sm">—</span>;
      }

    const now = new Date();

const statuses = mySubtasks.map((s: any) => s.status || "PENDING");

let subStatus = "PENDING";

      let colorClass =
        "bg-amber-100 text-amber-800 border-amber-300 cursor-pointer hover:opacity-80 transition";

     if (statuses.includes("OVERDUE")) {
  subStatus = "OVERDUE";
} else if (statuses.every((s) => s === "DONE")) {
  subStatus = "DONE";
} else if (statuses.includes("BLOCKED")) {
  subStatus = "BLOCKED";
} else if (statuses.includes("REVIEW")) {
  subStatus = "REVIEW";
} else if (statuses.includes("PROGRESS")) {
  subStatus = "PROGRESS";
}

      return (
        <span
          className={`inline-flex px-3 py-1 text-xs font-medium rounded-full border ${colorClass}`}
onClick={(e) => {
  e.stopPropagation();

  const pendingSub = mySubtasks.find(
    (s) => s.status !== "DONE" && !s.completed
  );

  if (pendingSub) {
    const index = row.subtasks.findIndex(
      (s: any) => s._id === pendingSub._id
    );

    if (index !== -1) {
      openSubtaskStatusModal(row, pendingSub, index);
    }
  } else {
    toast("All subtasks completed");
  }
}}
        >
          {subStatus}
        </span>
      );
    },
  },

  {
    header: "Progress",
    accessor: "status",
    type: "custom",
    render: (status: string) => {
      let percent = status === "PENDING" ? 0 : ["PROGRESS", "REVIEW", "BLOCKED"].includes(status) ? 50 : 100;
      let color = percent === 0 ? "bg-gray-300" : percent === 50 ? "bg-blue-500" : "bg-green-500";
      return (
        <div className="flex items-center gap-2">
          <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className={`h-full ${color}`} style={{ width: `${percent}%` }} />
          </div>
          <span className="text-sm font-medium">{percent}%</span>
        </div>
      );
    },
  },

  {
    header: "Subtasks",
    accessor: "subtasks",
    type: "subtasks",
  },

  {
    header: "Remark",
    accessor: "remark",
    type: "custom",
    render: (remarks: string[] | undefined, row: any) => {
      if (!remarks?.length) {
        return (
          <span
            className="text-gray-400 cursor-pointer hover:text-indigo-600"
            onClick={() => {
              setSelectedItem(row);
              setShowRemarkModal(true);
            }}
          >
            —
          </span>
        );
      }
      const latest = remarks[remarks.length - 1];
      return (
        <div
          className="max-w-[220px] truncate text-sm cursor-pointer hover:text-indigo-600"
          title={latest}
          onClick={() => {
            setSelectedItem(row);
            setShowRemarkModal(true);
          }}
        >
          {latest}
        </div>
      );
    },
  },
];

  const renderActions = (item: any) => (
    <div className="flex items-center gap-4">
      <button onClick={() => handleView(item)} title="View" className="text-indigo-600 hover:text-indigo-800">
        <FontAwesomeIcon icon={faEye} />
      </button>

      <button
        onClick={() => {
          setSelectedItem(item);
          setShowRemarkModal(true);
        }}
        title="Add Remark"
        className="text-purple-600 hover:text-purple-800"
      >
        <FontAwesomeIcon icon={faEdit} />
      </button>

      {item.status !== "DONE" && item.status !== "OVERDUE" && (
        <button
          onClick={() => {
            setSelectedItem(item);
            setShowDeadlineModal(true);
          }}
          title="Request Deadline Change"
          className="text-orange-600 hover:text-orange-800"
        >
          <FontAwesomeIcon icon={faClock} />
        </button>
      )}
    </div>
  );

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedStatus("");
    changePage(1);
  };

  if (loading && !tasks.length) return <Loader />;

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto bg-gray-50">
      {/* Stats header */}
      <header className="bg-white border-b border-gray-200 mt-14 shadow-sm sticky top-0 z-10">
        <div className="px-5 sm:px-7 lg:px-10 py-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h1 className="text-xl font-bold text-gray-900">My Tasks</h1>

            <div className="grid grid-cols-5 gap-2.5">
              <div className="bg-white p-3 rounded border border-gray-200 text-center">
                <p className="text-[10px] text-gray-500">Total</p>
                <p className="text-lg font-bold">{stats.total}</p>
              </div>
              <div className="bg-white p-3 rounded border border-amber-200 text-center">
                <p className="text-[10px] text-amber-600">Pending</p>
                <p className="text-lg font-bold text-amber-700">{stats.pending}</p>
              </div>
              <div className="bg-white p-3 rounded border border-blue-200 text-center">
                <p className="text-[10px] text-blue-600">Progress</p>
                <p className="text-lg font-bold text-blue-700">{stats.progress}</p>
              </div>
              <div className="bg-white p-3 rounded border border-green-200 text-center">
                <p className="text-[10px] text-green-600">Done</p>
                <p className="text-lg font-bold text-green-700">{stats.done}</p>
              </div>
              <div className="bg-white p-3 rounded border border-red-200 text-center">
                <p className="text-[10px] text-red-600">Overdue</p>
                <p className="text-lg font-bold text-red-700">{stats.overdue}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[240px]">
            <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                changePage(1);
              }}
              placeholder="Search your tasks..."
              className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  changePage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            )}
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              changePage(1);
            }}
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white"
          >
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>

          {(searchQuery || selectedStatus) && (
            <button
              onClick={clearFilters}
              className="px-4 py-2.5 text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="px-5 sm:px-7 lg:px-10 pb-10">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded p-6 text-center text-red-700 text-sm">
            {error}
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded border border-gray-200 p-10 text-center text-gray-600 text-sm">
            No tasks found
          </div>
        ) : (
          <div className="bg-white rounded border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[1100px]">
                <Table
                  data={tasks}
                  //@ts-ignore
                  columns={columns}
                  actions={renderActions}
                  handleView={handleView}
                  onStatusChangeClick={openStatusModal}
                  onRemarkChangeClick={(item) => {
                    setSelectedItem(item);
                    setShowRemarkModal(true);
                  }}
                  onSubtaskManageClick={openSubtaskCompleteModal}
                  pagination="manual"
                  itemsPerPage={pageLimit}
                  db={currentPage - 1}
                />
              </div>
            </div>

            <div className="p-4 border-t bg-gray-50 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => {
                  changePage(p);
                  fetchTasks(p);
                }}
                onPageLimitChange={(limit) => {
                  setPageLimit(limit);
                  changePage(1);
                }}
                pageLimit={pageLimit}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <StatusModal
        show={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        onStatusChange={handleStatusChange}
        isOverdue={selectedItem?.status === "OVERDUE"}
      />

      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemarkSave}
        initialDates={selectedItem?.remarkUpdatedAt}
        initialValues={selectedItem?.remark}
      />

      <DeadlineChangeModal
        isOpen={showDeadlineModal}
        onClose={() => setShowDeadlineModal(false)}
        task={selectedItem}
        onConfirm={handleDeadlineChange}
      />
{/* 
      <SubtaskCompleteModal
        isOpen={showSubtaskModal}
        onClose={() => setShowSubtaskModal(false)}
        taskId={selectedTaskForSubtasks?._id || ""}
        taskName={selectedTaskForSubtasks?.name || "Task"}
        subtasks={selectedTaskForSubtasks?.subtasks || []}
        onUpdated={() => fetchTasks(currentPage)}
      /> */}

      <BlockTaskModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        task={selectedItem}
        onConfirm={handleBlockTask}
        employees={[]}
      />

      <SubtaskStatusModal
        isOpen={showSubtaskStatusModal}
        onClose={() => setShowSubtaskStatusModal(false)}
        taskId={selectedTaskForSubtasks?._id || ""}
        subtask={selectedSubtask}
        onUpdated={() => fetchTasks(currentPage)}
      />
    </div>
  );
};

const MyTaskPage = () => (
  <Suspense fallback={<Loader />}>
    <MyTaskPageContent />
  </Suspense>
);

export default MyTaskPage;