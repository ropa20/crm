"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSearch,
  faTimes,
  faCheckCircle,
  faSpinner,
  faBan,
  faClock,
  faExclamationTriangle,
  faEdit,
} from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";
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
import toast from "react-hot-toast";



const statuses = ["PENDING", "PROGRESS", "REVIEW", "BLOCKED", "DONE", "OVERDUE"];

const MyTaskPageContent = () => {
  const router = useRouter();
  const { employeeId } = useEmployeeContext();

  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(false);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
 
  


  const openStatusModal = (item: any) => {
  if (item.status === "OVERDUE") {
    toast.error("This task is Overdue. Status cannot be changed.", {
      duration: 4000,
      position: "top-center",
    });
    return;
  }

  if (item.status === "BLOCKED") {
    toast.error("This task is Blocked. Status cannot be changed.", {
      duration: 4000,
      position: "top-center",
    });
    return;
  }

  setSelectedItem(item);
  setShowStatusModal(true);
};

  const fetchTasks = async (page = currentPage) => {
    if (!employeeId) return;

    setLoading(true);
    setError(null);

    try {
      let url = `/api/tasks?employeeId=${employeeId}&page=${page}&limit=${pageLimit}`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
      if (selectedStatus) url += `&status=${selectedStatus}`;

      const res = await apiClient.get(url);
      setTasks(res.data?.tasks || []);
      setTotalPages(res.data?.totalPages || 1);
      setStats(res.data?.stats);
    } catch (err) {
      console.error("Failed to fetch my tasks:", err);
      setError("Failed to load your tasks. Please try again.");
    } finally {
      setLoading(false);
    }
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

const [stats, setStats] = useState({
  total: 0,
  pending: 0,
  progress: 0,
  done: 0,
  overdue: 0,
});

  const columns = [
    { header: "Task Name", accessor: "name", type: "text" },
    {
      header: "Status",
      accessor: "status",
      type: "status",
      render: (status: string) => {
        const colors: Record<string, string> = {
          PENDING: "bg-amber-100 text-amber-800 border-amber-300",
          PROGRESS: "bg-blue-100 text-blue-800 border-blue-300",
          REVIEW: "bg-purple-100 text-purple-800 border-purple-300",
          BLOCKED: "bg-rose-100 text-rose-800 border-rose-300",
          DONE: "bg-emerald-100 text-emerald-800 border-emerald-300",
          OVERDUE: "bg-red-100 text-red-800 border-red-300 font-semibold",
        };
        return (
          <span
            className={`inline-flex px-3 py-1 text-xs font-medium rounded-full border ${colors[status] || "bg-gray-100 text-gray-800"}`}
          >
            {status.replace("_", " ")}
          </span>
        );
      },
    },
    { header: "Due Date", accessor: "dueDate", type: "date" },
    {
      header: "Subtasks",
      accessor: "subtasks",
      type: "custom",
      render: (subtasks: any[] | undefined) => {
        if (!subtasks || subtasks.length === 0) return <span className="text-gray-400">—</span>;
        const total = subtasks.length;
        const done = subtasks.filter((s: any) => s.completed).length;
        return (
          <span className={`font-medium ${done === total ? "text-green-600" : "text-gray-700"}`}>
            {done}/{total}
          </span>
        );
      },
    },
    {
      header: "Progress",
      accessor: "status",
      type: "custom",
      render: (status: string) => {
        let percent = 0;
        let color = "bg-gray-300";

        if (status === "PENDING") percent = 0;
        else if (["PROGRESS", "REVIEW", "BLOCKED"].includes(status)) percent = 50;
        else if (status === "DONE") percent = 100;

        if (percent === 50) color = "bg-blue-500";
        if (percent === 100) color = "bg-green-500";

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
      header: "Remark",
      accessor: "remark",
      type: "custom",
      render: (remarks: string[] | undefined, row: any) => {
        if (!remarks || remarks.length === 0) {
          return (
            <span
              className="text-gray-400 text-sm cursor-pointer hover:text-indigo-600 transition"
              onClick={() => {
                setSelectedItem(row);
                setShowRemarkModal(true);
              }}
            >
              —
            </span>
          );
        }

        const latestRemark = remarks[remarks.length - 1];
        return (
          <div
            className="max-w-[220px] truncate text-sm text-gray-700 cursor-pointer hover:text-indigo-600 transition"
            title={latestRemark}
            onClick={() => {
              setSelectedItem(row);
              setShowRemarkModal(true);
            }}
          >
            {latestRemark}
          </div>
        );
      },
    },
  ];



// Add this new handler
const handleDeadlineChange = async (
  newDate: string,
  reason: string,
  notifyAssignor: boolean
) => {
  if (!selectedItem) return;

  try {
    const payload = {
      ...selectedItem,
      dueDate: newDate,           // ISO date string e.g. "2025-02-20"
      deadlineChangeReason: reason,
      deadlineChangeRequestedAt: new Date().toISOString(),
      // Optional: you can add history array later
      // deadlineChanges: [...(selectedItem.deadlineChanges || []), { old: selectedItem.dueDate, new: newDate, reason, at: new Date().toISOString() }]
    };

    await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);

    // Optional: notify assignor via socket/email (if backend supports)
    if (notifyAssignor) {
      // You can emit a socket event here or let backend handle it
      console.log("Notifying assignor about deadline change");
    }

    fetchTasks(currentPage);
    setShowDeadlineModal(false);
  } catch (err) {
    console.error("Deadline update failed:", err);
    alert("Failed to update deadline. Please try again.");
  }
};


  const handleView = (item: any) => {
    router.push(`/leadSystem/mytask/${item._id}`);
  };

  const handleStatusChange = async (status: string) => {
    if (!selectedItem) return;

    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const updatedAt = new Date(now.getTime() + istOffset);

    const payload = {
      ...selectedItem,
      status,
      statusUpdatedAt: updatedAt.toISOString(),
    };

    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTasks(currentPage);
      setShowStatusModal(false);
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  const handleRemarkSave = async (remark: string[], remarkUpdatedAt?: string[]) => {
    if (!selectedItem) return;

    const payload = {
      ...selectedItem,
      remark,
      remarkUpdatedAt,
    };

    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTasks(currentPage);
      setShowRemarkModal(false);
    } catch (err) {
      console.error("Remark update failed:", err);
    }
  };

  const renderActions = (item: any) => (
    <div className="flex items-center gap-4">
      <button
        onClick={() => handleView(item)}
        className="text-indigo-600 hover:text-indigo-800 transition"
        title="View Details"
      >
        <FontAwesomeIcon icon={faEye} />
      </button>

      {/* Edit Remark Button */}
      <button
        onClick={() => {
          setSelectedItem(item);
          setShowRemarkModal(true);
        }}
        className="text-purple-600 hover:text-purple-800 transition"
        title="Edit Remark"
      >
        <FontAwesomeIcon icon={faEdit} />
      </button>


      {/* New: Change Deadline Button – only show if task is active */}
    {item.status !== "DONE" && item.status !== "OVERDUE" && (
      <button
        onClick={() => {
          setSelectedItem(item);
          setShowDeadlineModal(true);
        }}
        className="text-orange-600 hover:text-orange-800 transition"
        title="Change Deadline"
      >
        <FontAwesomeIcon icon={faClock} />
      </button>
    )}





    
    </div>

  );

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      fetchTasks(page);
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedStatus("");
    changePage(1);
  };

  if (loading && !tasks.length) return <Loader />;

  return (
<div className="min-h-screen bg-gray-50">
  {/* Compact stats header */}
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

  {/* Filters - very compact */}
  <div className="px-5 sm:px-7 lg:px-10 py-4">
    <div className="bg-white rounded border border-gray-200 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <FontAwesomeIcon
            icon={faSearch}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
            placeholder="Search tasks..."
            className="w-full pl-10 pr-10 py-2 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(""); changePage(1); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <FontAwesomeIcon icon={faTimes} size="sm" />
            </button>
          )}
        </div>

        <select
          value={selectedStatus}
          onChange={e => { setSelectedStatus(e.target.value); changePage(1); }}
          className="py-2 px-4 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-indigo-400 min-w-[160px]"
        >
          <option value="">All Status</option>
          {statuses.map(s => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>

        {(searchQuery || selectedStatus) && (
          <button
            onClick={clearFilters}
            className="px-4 py-2 text-xs text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  </div>

  {/* Table – scrollable only here */}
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
          <div className="min-w-[1100px]">    {/* ← increased from 1000px */}
            <Table
              data={tasks}
              //@ts-ignore
              columns={columns}
              actions={renderActions}
              handleView={handleView}
              onStatusChangeClick={openStatusModal}
              onRemarkChangeClick={item => {
                setSelectedItem(item);
                setShowRemarkModal(true);
              }}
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
            onPageChange={handlePageChange}
            onPageLimitChange={limit => {
              setPageLimit(limit);
              changePage(1);
            }}
            pageLimit={pageLimit}
          />
        </div>
      </div>
    )}
  </div>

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


{/* Add the new modal at the bottom (after RemarkModal) */}
<DeadlineChangeModal
  isOpen={showDeadlineModal}
  onClose={() => setShowDeadlineModal(false)}
  task={selectedItem}
  onConfirm={handleDeadlineChange}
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