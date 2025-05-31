// TaskManagePage.tsx
"use client";

import { Suspense, useEffect, useState } from "react";
import Table from "../../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import EmployeeListModal from "../../components/employeeModal";
import Loader from "../../components/loader";
import TaskModal from "../../components/createTaskModal";
import RemarkModal from "../../components/remarkModal";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import SearchableSelect from "../../components/searchableSelect";
import apiClient from "../../utils/apiClient";
import socket from "@/app/utils/socket";

const statuses = ["DONE", "PENDING", "PROGRESS"];

const TaskManagePageContent = () => {
    const router = useRouter();
    const { permissions } = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();

    // State
    const [taskManage, setTaskManage] = useState<any[]>([]);
    const [taskManageName, setTaskManageName] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showTaskManageModal, setShowTaskManageModal] = useState(false);
    const [showEmployeeModal, setShowEmployeeModal] = useState(false);
    const [showRemarkModal, setShowRemarkModal] = useState(false);

    const [employees, setEmployees] = useState<any[]>([]);
    const [selectedEmployee, setSelectedEmployee] = useState<string>("");

    const [searchQuery, setSearchQuery] = useState("");
    const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);

    const { currentPage, changePage } = usePersistentPage(1);
    const [pageLimit, setPageLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [selectedStatus, setSelectedStatus] = useState("");

    // Columns definition for <Table>
    const columns = [
        { header: "Task Name", accessor: "name", type: "text" },
        { header: "Assigned by", accessor: "by.employeeName", type: "text" },
        { header: "Assigned at", accessor: "employee.assignedAt", type: "dateTime" },
        { header: "Assigned to", accessor: "employee.name", type: "employee" },
        { header: "Status", accessor: "status", type: "priority" },
        { header: "Priority", accessor: "priority", type: "priority" },
        { header: "Remark", accessor: "remark", type: "remark" },
    ];

    // Fetch list on mount & filters
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchTaskManage(currentPage, searchQuery, selectedEmployee, selectedStatus);
        }, 500);
        return () => clearTimeout(timer);
    }, [currentPage, pageLimit, selectedEmployee, searchQuery, selectedStatus]);

    useEffect(() => {
        fetchEmployees();
    }, []);

    // === API calls via apiClient ===

    async function fetchEmployees() {
        setLoading(true);
        try {
            const resp = await apiClient.get<any[]>("/api/employees");
            const list = (resp.data || []).map((e: any) => ({
                label: e.basicField.email,
                value: e._id,
            }));
            setEmployees(list.filter(Boolean));
        } catch (e: any) {
            setError(e.message || "Failed to fetch employees.");
        } finally {
            setLoading(false);
        }
    }

    async function fetchTaskManage(
        page = currentPage,
        search = "",
        empId = "",
        status = ""
    ) {
        setLoading(true);
        setError(null);
        try {
            const resp = await apiClient.get(
                `/api/tasks?search=${encodeURIComponent(
                    search
                )}&employeeId=${empId}&page=${page}&limit=${pageLimit}&status=${status}`
            );
            setTaskManage(resp.data?.tasks);
            setTotalPages(resp.data.totalPages || 1);
        } catch {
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

    async function handleRemark(
        remark: string[],
        remarkUpdatedAt?: string[]
    ) {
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

    async function handleDelete() {
        if (!selectedItem) return;
        try {
            await apiClient.delete(`/api/tasks?id=${selectedItem._id}`);
            setTaskManage((prev) =>
                prev.filter((t) => t._id !== selectedItem._id)
            );
            setShowDeleteModal(false);
            fetchTaskManage();
        } catch (e) {
            console.error(e);
            setError("Failed to delete task.");
        }
    }

    async function handleAddTaskManage(
        name: string,
        desc: string,
        priority: string
    ) {
        try {
            setLoading(true);
            if (taskManageName?._id) {
                await apiClient.put(`/api/tasks?id=${taskManageName._id}`, {
                    name,
                    desc,
                    priority,
                });
            } else {
                await apiClient.post("/api/tasks", {
                    name,
                    desc,
                    priority,
                    status: "PENDING",
                });
            }
            fetchTaskManage();
            setShowTaskManageModal(false);
        } catch {
            setError(`Failed to ${taskManageName?._id ? "update" : "add"} task.`);
        } finally {
            setLoading(false);
        }
    }

    // Handlers & utils
  const handleView = (item: any) => {
    router.push(`/leadSystem/taskmanage/${item._id}`);
    }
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
        setTaskManageName(null); // Reset the taskManageName state
        setShowTaskManageModal(true);
    };

    // Socket.IO useEffect
    useEffect(() => {
        function handleTaskUpdated(task: any) {
            setTaskManage((prevTasks) => {
                const existingTaskIndex = prevTasks.findIndex((t) => t._id === task._id);

                if (existingTaskIndex !== -1) {
                    // If task exists, update it
                    const updatedTasks = [...prevTasks];
                    updatedTasks[existingTaskIndex] = task;
                    return updatedTasks;
                } else {
                    // If task doesn't exist, add it (new task)
                    return [...prevTasks, task];
                }
            });
        }

        function handleTaskDeleted(task: any) {
            setTaskManage((prevTasks) => prevTasks.filter((t) => t._id !== task._id));
        }

        function handleNewTask(task: any) {
            setTaskManage((prevTasks) => [...prevTasks, task]);
        }

        function handleTaskManageUpdated(updatedTask: any) {
            setTaskManage((prevTasks) => {
                const existingTaskIndex = prevTasks.findIndex((t) => t._id === updatedTask._id);

                if (existingTaskIndex !== -1) {
                    const updatedTasks = [...prevTasks];
                    updatedTasks[existingTaskIndex] = updatedTask;
                    return updatedTasks;
                } else {
                    return [...prevTasks, updatedTask];
                }
            });
        }

        socket.connect();

        socket.on("taskUpdated", handleTaskUpdated);
        socket.on("taskDeleted", handleTaskDeleted);
        socket.on("newTask", handleNewTask);
        socket.on("taskManageUpdated", handleTaskManageUpdated);

        return () => {
            socket.off("taskUpdated", handleTaskUpdated);
            socket.off("taskDeleted", handleTaskDeleted);
            socket.off("newTask", handleNewTask);
            socket.off("taskManageUpdated", handleTaskManageUpdated);
            socket.disconnect();
        };
    }, []);

    if (loading && !searchQuery) return <Loader />;

    return (
        <RouteGuard requiredPermission="taskmanage">
            <div className="container mx-auto px-2">
                {/* Header */}
                <div className="flex items-center justify-between px-2 mt-5">
                    <h1 className="md:text-2xl text-base text-deepblue">
                        Task Manager
                    </h1>
                    {checkButtonVisibility(permissions, "taskmanage", "add") && (
                        <button
                            className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen ml-2 text-white rounded-lg text-xs md:text-sm lg:text-base px-4 py-1 md:px-6 md:py-2 lg:px-8 lg:py-3"
                            onClick={handleOpenAddTaskModal}
                        >
                            + Add Task
                        </button>
                    )}
                </div>

                {/* Search & Filters */}
                <div className="my-2 flex gap-1 mx-2">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => handleSearch(e.target.value)}
                        placeholder="Search by task name, employee, email"
                        className="border p-1 w-full lg:w-1/2 rounded-lg text-xs md:text-sm"
                    />
                </div>
                <div className="flex flex-wrap gap-2 mx-2 my-2">
                    <div className="w-40">
                        <SearchableSelect
                            options={employees}
                            value={selectedEmployee}
                            onChange={setSelectedEmployee}
                            placeholder="Select Employee"
                        />
                        {selectedEmployee && (
                            <button
                                className="absolute right-1 top-3 text-gray-500 hover:text-red-500 text-xs"
                                onClick={() => setSelectedEmployee("")}
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <div className="w-40">
                        <select
                            className="border rounded-lg px-2 py-1 mt-1 focus:ring focus:ring-deepblue focus:outline-none text-xs md:text-sm pr-4"
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                        >
                            <option value="">Status</option>
                            {statuses.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                        {selectedStatus && (
                            <button
                                className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-xs"
                                onClick={() => setSelectedStatus("")}
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                {/* Data Table */}
                <div className="my-3 px-2">
                    <Table
                        data={taskManage}
                        //@ts-ignore
                        columns={columns}
                        itemsPerPage={pageLimit}
                        pagination="manual"
                        db={currentPage - 1}
                        onEmployeeSelect={(item) => {
                            setSelectedItem(item);
                            setShowEmployeeModal(true);
                        }}
                        onRemarkChangeClick={(item) => {
                            setSelectedItem(item);
                            setShowRemarkModal(true);
                        }}
                        actions={(item) => (
                            <div className="flex gap-2">
                                <button onClick={() => handleView(item)}>
                                    <FontAwesomeIcon icon={faEye} />
                                </button>
                                {checkButtonVisibility(
                                    permissions,
                                    "taskmanage",
                                    "edit"
                                ) && (
                                        <button
                                            className="text-purple-400"
                                            onClick={() => handleEdit(item)}
                                        >
                                            <FontAwesomeIcon icon={faEdit} />
                                        </button>
                                    )}
                                {checkButtonVisibility(
                                    permissions,
                                    "taskmanage",
                                    "delete"
                                ) && (
                                        <button
                                            className="text-bloodred"
                                            onClick={() => {
                                                setSelectedItem(item);
                                                setShowDeleteModal(true);
                                            }}
                                        >
                                            <FontAwesomeIcon icon={faTrashCan} />
                                        </button>
                                    )}
                            </div>
                        )}
                    />

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        onPageLimitChange={(limit) => {
                            setPageLimit(limit);
                            changePage(1);
                        }}
                        pageLimit={pageLimit}
                    />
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
                <TaskModal
                    show={showTaskManageModal}
                    onClose={() => setShowTaskManageModal(false)}
                    //@ts-ignore
                    onSave={handleAddTaskManage}
                    name="Task"
                    defaultValue={taskManageName?.name}
                    defaultDesc={taskManageName?.desc}
                    defaultPriority={taskManageName?.priority}
                />
                <EmployeeListModal
                    show={showEmployeeModal}
                    onClose={() => setShowEmployeeModal(false)}
                    handleEmployee={handleEmployee}
                />
            </div>
        </RouteGuard>
    );
};

const TaskManagePage = () => (
    <Suspense fallback={<div>Loading...</div>}>
        <TaskManagePageContent />
    </Suspense>
);

export default TaskManagePage;