"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Table from "../../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faEye,
  faTrashCan,
  faPlus,
  faSearch,
  faTimes,
  faUserTie,
  faCalendarAlt,
  faRotateLeft,
  faBan,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import TaskModal from "../../components/createTaskModal";
import RemarkModal from "../../components/remarkModal";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import usePersistentState from "../../hooks/usePersistentState";
import apiClient from "../../utils/apiClient";
import StatusModal from "@/app/components/statusModal";
import { AnimatePresence, motion } from "framer-motion";
import SearchableSelect from "../../components/searchableSelect";
import { io } from "socket.io-client";
import ReopenTaskModal from "@/app/components/ReopenTaskModal";
import BlockTaskModal from "@/app/components/BlockTaskModal";
import toast from "react-hot-toast";

const TaskManagePageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();

  const [taskManage, setTaskManage] = useState<any[]>([]);
  const [taskManageName, setTaskManageName] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTaskManageModal, setShowTaskManageModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSubtaskModal, setShowSubtaskModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = usePersistentState("task-filter-status", "");
  const [selectedPriority, setSelectedPriority] = usePersistentState("task-filter-priority", "");
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = usePersistentState("task-filter-employee", "");
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("task-filter-employee", "");
  const [dueDateFilter, setDueDateFilter] = usePersistentState("task-filter-due-date", "");
  const [searchQuery, setSearchQuery] = usePersistentState("task-filter-search", "");

  const [employees, setEmployees] = useState<{ label: string; value: string }[]>([]);

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);
  const [showReopenModal, setShowReopenModal] = useState(false);

  // ────────────────────────────────────────────────
  // Check if task is overdue (client-side)
  // ────────────────────────────────────────────────
 // Returns true only if today > due date (midnight comparison)
const isOverdue = (task: any) => {
  // Already in final states → never consider overdue again
  if (["DONE", "OVERDUE", "BLOCKED"].includes(task.status)) {
    return false;
  }

  if (!task.dueDate) return false;

  // Parse due date (assuming it's stored as YYYY-MM-DD or ISO)
  const due = new Date(task.dueDate);
  // Normalize to midnight UTC (or local — depending on your storage)
  const dueMidnight = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 0, 0, 0);

  // Current date at midnight
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);

  // Overdue only if current midnight > due midnight
  return todayMidnight > dueMidnight;
};

  // Process tasks → auto-set OVERDUE status
  const processTasks = (rawTasks: any[]) => {
    return rawTasks.map((task) => {
      if (isOverdue(task)) {
        return { ...task, status: "OVERDUE" };
      }
      return task;
    });
  };

  const handleReopenTask = async (reason: string) => {
    if (!selectedItem) return;

    try {
      const payload = {
        ...selectedItem,
        status: "PENDING",
        statusUpdatedAt: new Date().toISOString(),
        reopenedAt: new Date().toISOString(),
        reopenReason: reason.trim(),
      };

      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTaskManage(currentPage);
      setShowReopenModal(false);
    } catch (err) {
      console.error("Reopen failed:", err);
      alert("Failed to reopen task. Please try again.");
    }
  };

  const handleBlockTask = async (reason: string, responsibleId?: string) => {
    if (!selectedItem) return;

    try {
      const payload = {
        ...selectedItem,
        status: "BLOCKED",
        statusUpdatedAt: new Date().toISOString(),
        blockedReason: reason.trim(),
        blockedBy: { employeeName, employeeId, employeeEmail },
        blockedResponsible: responsibleId ? { id: responsibleId } : undefined,
      };

      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTaskManage(currentPage);
      setShowBlockModal(false);
    } catch (err) {
      console.error("Block failed:", err);
      alert("Failed to block task. Please try again.");
    }
  };

  // Fetch employees
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const resp = await apiClient.get("/api/employees");
        const list = (resp.data || []).map((e: any) => ({
          label: e.basicField?.name || e.basicField?.email || "Unknown",
          value: e._id,
        }));
        setEmployees(list.filter(Boolean));
      } catch (err) {
        console.error("Failed to fetch employees:", err);
        setEmployees([]);
      }
    };
    fetchEmployees();
  }, []);

  const stats = useMemo(() => {
    const done = taskManage.filter((t) => t.status === "DONE").length;
    const pending = taskManage.filter((t) => t.status === "PENDING").length;
    const progress = taskManage.filter((t) => ["IN_PROGRESS", "REVIEW", "BLOCKED"].includes(t.status)).length;
    const overdue = taskManage.filter((t) => t.status === "OVERDUE").length;

    return { total: totalTasks, done, pending, progress, overdue };
  }, [taskManage, totalTasks]);

  const columns = [
    { header: "Task Name", accessor: "name", type: "text" },
    { header: "Assignee", accessor: "employee.name", type: "text" },
    { header: "Status", accessor: "status", type: "status" },
    { header: "Priority", accessor: "priority", type: "priority" },
    { header: "Due Date", accessor: "dueDate", type: "date" },
    { header: "D R", accessor: "deadlineChanges", type: "change-reason" },
    { header: "Reopen Reason", accessor: "reopenReason", type: "change-reason" },
    {
      header: "Progress",
      accessor: "status",
      type: "custom",
      render: (status: string) => {
        let percentage = 0;
        let barColor = "bg-gray-300";

        switch (status?.toUpperCase()) {
          case "PENDING":
            percentage = 0;
            barColor = "bg-gray-300";
            break;
          case "PROGRESS":
          case "REVIEW":
          case "BLOCKED":
            percentage = 50;
            barColor = "bg-blue-500";
            break;
          case "DONE":
            percentage = 100;
            barColor = "bg-green-500";
            break;
          case "OVERDUE":
            percentage = 100;
            barColor = "bg-red-600";
            break;
          default:
            percentage = 0;
            barColor = "bg-gray-300";
        }

        return (
          <div className="flex items-center gap-2">
            <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full ${barColor} transition-all duration-500`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="text-sm font-medium text-gray-700">{percentage}%</span>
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
      header: "Blocked Reason",
      accessor: "blockedReason",
      type: "text",
      render: (reason: string | undefined, row: any) => {
        if (!reason) return <span className="text-gray-400">—</span>;
        return (
          <div
            className="max-w-[180px] truncate text-sm text-rose-700 cursor-pointer hover:text-rose-900"
            title={reason}
            onClick={() => {
              setSelectedItem(row);
              alert(`Blocked Reason: ${reason}`);
            // Optional: Later replace alert with a nice read-only modal
            }}
          >
            {reason}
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

  // Socket.IO
  useEffect(() => {
    if (!employeeId) return;
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";
    const socket = io(socketUrl);

    socket.on("connect", () => {
      console.log("Socket connected for TaskManage");
      socket.emit("join", employeeId);
    });

    const refreshTasks = () => {
      console.log("Socket refresh triggered");
      fetchTaskManage(currentPage);
    };

    socket.on("taskAssigned", refreshTasks);
    socket.on("task-updated", refreshTasks);
    socket.on("task-overdue", refreshTasks);
    socket.on("taskReopened", refreshTasks);
    socket.on("priorityChanged", refreshTasks);
    socket.on("newComment", refreshTasks);

    return () => {
      socket.disconnect();
      console.log("Socket disconnected");
    };
  }, [employeeId, currentPage]);

  // Fetch tasks with overdue processing
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTaskManage(
        currentPage,
        searchQuery,
        selectedStatus,
        selectedPriority,
        selectedEmployeeFilter,
        dueDateFilter
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [
    currentPage,
    pageLimit,
    searchQuery,
    selectedStatus,
    selectedPriority,
    selectedEmployeeFilter,
    dueDateFilter,
  ]);

  async function fetchTaskManage(
    page = currentPage,
    search: string | undefined = undefined,
    status: string | undefined = undefined,
    priority: string | undefined = undefined,
    employeeIdFilter: string | undefined = undefined,
    dueDate: string | undefined = undefined
  ) {
    setLoading(true);
    setError(null);

    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (status) url += `&status=${status}`;
    if (priority) url += `&priority=${priority}`;
    if (employeeIdFilter) url += `&employeeId=${employeeIdFilter}`;
    if (dueDate) url += `&dueDate=${dueDate}`;

    try {
      const resp = await apiClient.get(url);
      // Process tasks to mark overdue
      const processedTasks = processTasks(resp.data?.tasks || []);
      setTaskManage(processedTasks);
      setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0);
    } catch (err) {
      console.error("Fetch tasks failed:", err);
      setError("Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchTaskManageId(id: string) {
    setLoading(true);
    setError(null);
    try {
      const resp = await apiClient.get(`/api/tasks?id=${id}`);
      setTaskManageName(resp.data);
    } catch {
      setError("Failed to load task details.");
    } finally {
      setLoading(false);
    }
  }

  // ────────────────────────────────────────────────
  // Prevent status change for OVERDUE & BLOCKED
  // ────────────────────────────────────────────────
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

  async function handleEmployee(id: string, name: string) {
    if (!selectedItem) return;
    const now = new Date();
    const istOffset = 5.5 * 3600 * 1000;
    const assignedAt = new Date(now.getTime() + istOffset).toISOString();
    const payload = {
      ...selectedItem,
      employee: { id, name, assignedAt },
      by: { employeeName, employeeId, employeeEmail },
      notified: false,
    };
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTaskManage();
      setShowEmployeeModal(false);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleRemark(remark: string[], remarkUpdatedAt?: string[]) {
    if (!selectedItem) return;
    const payload = { ...selectedItem, remark, remarkUpdatedAt };
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
      fetchTaskManage();
      setShowRemarkModal(false);
    } catch (e) {
      console.error(e);
    }
  }

  const handleStatus = async (status: string) => {
    if (selectedItem) {
      // Extra safety check (though already blocked in openStatusModal)
      if (selectedItem.status === "OVERDUE" || selectedItem.status === "BLOCKED") {
        toast.error(`Cannot change status of ${selectedItem.status.toLowerCase()} task`);
        return;
      }

      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        status: status,
        statusUpdatedAt: createdAt,
      };
      try {
        const response = await apiClient.put(`/api/tasks?id=${selectedItem._id}`, payload);
        if (response.status === 200) {
          fetchTaskManage();
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };

  async function handleDelete() {
    if (!selectedItem) return;
    try {
      await apiClient.delete(`/api/tasks?id=${selectedItem._id}`);
      setTaskManage((prev) => prev.filter((t) => t._id !== selectedItem._id));
      setShowDeleteModal(false);
      fetchTaskManage();
    } catch (e) {
      console.error(e);
      setError("Failed to delete task.");
    }
  }

async function handleAddTaskManage(
  title: string,
  description?: string,
  priority?: string,
  attachment?: string,
  deadline?: string,
  subtasks?: any[],
  assignedTo?: { id: string; name: string },
  attachmentsFromModal?: string[]          // renamed for clarity
) {
  try {
    setLoading(true);
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const assignedAt = new Date(now.getTime() + istOffset).toISOString();

    let finalAttachments = attachmentsFromModal || [];

    if (taskManageName?._id) {
      // Edit mode: preserve old + add new
      const existing = taskManageName.attachments || [];
      finalAttachments = [...existing, ...finalAttachments];
      // Remove duplicates (optional but recommended)
      finalAttachments = [...new Set(finalAttachments)];
    }

    const payload: any = {
      name: title.trim(),
      desc: description?.trim() || "",
      priority: priority || "MEDIUM",
      dueDate: deadline || null,
      subtasks: subtasks || [],
      status: taskManageName ? taskManageName.status : "PENDING", // preserve status on edit
      by: { employeeName, employeeId, employeeEmail },
      attachments: finalAttachments,
      img: attachment || finalAttachments[0] || null, // optional legacy
    };

    if (assignedTo?.id && assignedTo?.name) {
      payload.employee = {
        id: assignedTo.id,
        name: assignedTo.name,
        assignedAt,
      };
    }

    console.log("Saving payload:", payload);

    let response;
    if (taskManageName?._id) {
      response = await apiClient.put(`/api/tasks?id=${taskManageName._id}`, payload);
    } else {
      response = await apiClient.post("/api/tasks", payload);
    }

    if (response.status === 200 || response.status === 201) {
      await fetchTaskManage(currentPage);
      setShowTaskManageModal(false);
      toast.success(taskManageName ? "Task updated!" : "Task created!");
    }
  } catch (err) {
    console.error("Save failed:", err);
    toast.error("Failed to save task.");
  } finally {
    setLoading(false);
  }
}

  // Handlers & utils
  const handleView = (item: any) => {
    router.push(`/leadSystem/taskmanage/${item._id}`);
  };

  function handleEdit(item: any) {
    setShowTaskManageModal(true);
    fetchTaskManageId(item._id);
  }

  function handleSearch(query: string) {
    setSearchQuery(query);
  }

  function handlePageChange(page: number) {
    if (page !== currentPage) changePage(page);
  }

  const handleOpenAddTaskModal = () => {
    setTaskManageName(null);
    setShowTaskManageModal(true);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedStatus("");
    setSelectedPriority("");
    setSelectedEmployeeFilter("");
    setDueDateFilter("");
    changePage(1);
  };

  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="taskmanage">
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white mt-12 border-b shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="text-xl font-bold text-deepblue">Tasks</div>
              <div className="flex items-center gap-4">
                {checkButtonVisibility(permissions, "taskmanage", "add") && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleOpenAddTaskModal}
                    className="bg-deepblue text-white px-5 py-2 rounded-lg font-medium flex items-center gap-2 transition"
                  >
                    <FontAwesomeIcon icon={faPlus} />
                    New Task
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Filters */}
        <div className="max-w-7xl mx-auto px-4 sm:px-2 lg:px-2 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="relative w-full sm:w-72">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    changePage(1);
                  }}
                  placeholder="Search tasks..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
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

              {/* Employee Filter */}
              <div className="w-full sm:w-64">
                {employees.length > 0 ? (
                  <SearchableSelect
                    options={employees}
                    value={selectedEmployeeFilter}
                    onChange={(val: any) => {
                      setSelectedEmployeeFilter(val || "");
                      changePage(1);
                    }}
                    placeholder="Filter by Employee"
                    //@ts-ignore
                    isClearable
                  />
                ) : (
                  <div className="px-4 py-2 border border-gray-300 rounded-lg text-gray-500 bg-gray-50">
                    Loading employees...
                  </div>
                )}
              </div>

              {/* Due Date Filter */}
              <div className="w-full sm:w-48">
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faCalendarAlt}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                  <input
                    type="date"
                    value={dueDateFilter}
                    onChange={(e) => {
                      setDueDateFilter(e.target.value);
                      changePage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Status */}
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  changePage(1);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white min-w-[140px]"
              >
                <option value="">Status</option>
                <option value="PENDING">Pending</option>
                <option value="PROGRESS">In Progress</option>
                <option value="REVIEW">Review</option>
                <option value="BLOCKED">Blocked</option>
                <option value="DONE">Done</option>
                <option value="OVERDUE">Overdue</option>
              </select>

              {/* Priority */}
              <select
                value={selectedPriority}
                onChange={(e) => {
                  setSelectedPriority(e.target.value);
                  changePage(1);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 bg-white min-w-[140px]"
              >
                <option value="">Priority</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              {/* Clear Filters */}
              {(searchQuery ||
                selectedStatus ||
                selectedPriority ||
                selectedEmployeeFilter ||
                dueDateFilter) && (
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800 transition"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl shadow overflow-hidden">
            {loading ? (
              <div className="p-12 flex justify-center">
                <Loader />
              </div>
            ) : taskManage.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No tasks found</div>
            ) : (
              <Table
                data={taskManage}
                //@ts-ignore
                columns={columns}
                itemsPerPage={pageLimit}
                pagination="manual"
                db={currentPage - 1}
                onSubtaskManageClick={(item) => {
                  setSelectedItem(item);
                  setShowSubtaskModal(true);
                }}
                onRemarkChangeClick={(item) => {
                  setSelectedItem(item);
                  setShowRemarkModal(true);
                }}
                onStatusChangeClick={openStatusModal}
                actions={(item) => (
                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      onClick={() => handleView(item)}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      <FontAwesomeIcon icon={faEye} />
                    </motion.button>

                    {checkButtonVisibility(permissions, "taskmanage", "edit") && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        onClick={() => handleEdit(item)}
                        className="text-purple-600 hover:text-purple-800"
                      >
                        <FontAwesomeIcon icon={faEdit} />
                      </motion.button>
                    )}

                    {checkButtonVisibility(permissions, "taskmanage", "delete") && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        onClick={() => {
                          setSelectedItem(item);
                          setShowDeleteModal(true);
                        }}
                        className="text-red-600 hover:text-red-800"
                      >
                        <FontAwesomeIcon icon={faTrashCan} />
                      </motion.button>
                    )}

                    {item.status === "DONE" && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        onClick={() => {
                          setSelectedItem(item);
                          setShowReopenModal(true);
                        }}
                        className="text-green-600 hover:text-green-800"
                        title="Reopen completed task"
                      >
                        <FontAwesomeIcon icon={faRotateLeft} />
                      </motion.button>
                    )}
                  </div>
                )}
              />
            )}

            <div className="p-4 border-t bg-gray-50 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => changePage(page)}
                onPageLimitChange={(limit) => {
                  setPageLimit(limit);
                  changePage(1);
                }}
                pageLimit={pageLimit}
              />
            </div>
          </div>
        </div>

        {/* Modals */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
        <RemarkModal
          show={showRemarkModal}
          onClose={() => setShowRemarkModal(false)}
          onSave={handleRemark}
          initialDates={selectedItem?.remarkUpdatedAt}
          initialValues={selectedItem?.remark}
        />
        <StatusModal
          show={showStatusModal}
          onClose={() => setShowStatusModal(false)}
          onStatusChange={handleStatus}
          onRequestBlock={() => {
            setShowBlockModal(true);
          }}
        />

        <TaskModal
          show={showTaskManageModal}
          onClose={() => setShowTaskManageModal(false)}
          onSave={handleAddTaskManage}
          name="Task"
          defaultValue={taskManageName?.name}
          defaultDesc={taskManageName?.desc}
          defaultPriority={taskManageName?.priority}
          defaultImg={taskManageName?.img}
          defaultDeadline={taskManageName?.dueDate}
          defaultSubtasks={taskManageName?.subtasks || []}
          defaultAttachments={taskManageName?.attachments || []}
          defaultAssignedTo={
            taskManageName?.employee
              ? { id: taskManageName.employee.id, name: taskManageName.employee.name }
              : undefined
          }
        />

        <ReopenTaskModal
          isOpen={showReopenModal}
          onClose={() => setShowReopenModal(false)}
          taskName={selectedItem?.name || "this task"}
          onConfirm={handleReopenTask}
        />

        <BlockTaskModal
          isOpen={showBlockModal}
          onClose={() => setShowBlockModal(false)}
          task={selectedItem}
          employees={employees}
          onConfirm={handleBlockTask}
        />
      </div>
    </RouteGuard>
  );
};

const TaskManagePage = () => (
  <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader /></div>}>
    <TaskManagePageContent />
  </Suspense>
);

export default TaskManagePage;