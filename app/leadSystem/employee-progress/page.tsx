'use client';

import { Suspense, useEffect, useMemo, useState } from "react";
import Table from "../../components/table";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartBar,
  faChartPie,
  faDownload,
  faFilter,
  faSearch,
  faTimes,
  faUser,
  faCalendarAlt,
  faRedoAlt,
  faExclamationTriangle,
} from "@fortawesome/free-solid-svg-icons";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import usePersistentState from "../../hooks/usePersistentState";
import apiClient from "../../utils/apiClient";
import { motion } from "framer-motion";
import SearchableSelect from "../../components/searchableSelect";
import * as XLSX from "xlsx";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const EmployeeProgressPageContent = () => {
  const { permissions } = usePermissions();
  const { employeeId } = useEmployeeContext();

  const [employees, setEmployees] = useState<{ label: string; value: string }[]>([]);
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("progress-filter-employee", "");
  const [tasks, setTasks] = useState<any[]>([]);
  const [serverStats, setServerStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = usePersistentState("progress-filter-search", "");
  const [startDate, setStartDate] = usePersistentState("progress-filter-start-date", "");
  const [endDate, setEndDate] = usePersistentState("progress-filter-end-date", "");

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);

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

  // Fetch tasks with filters
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks(currentPage, searchQuery, selectedEmployee, startDate, endDate);
    }, 300);

    return () => clearTimeout(timer);
  }, [currentPage, pageLimit, searchQuery, selectedEmployee, startDate, endDate]);

  async function fetchTasks(
    page = currentPage,
    search: string | undefined = undefined,
    employeeIdFilter: string | undefined = undefined,
    start: string | undefined = undefined,
    end: string | undefined = undefined
  ) {
    setLoading(true);
    setError(null);

    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (employeeIdFilter) url += `&employeeId=${employeeIdFilter}`;
    if (start) url += `&startDate=${start}`;
    if (end) url += `&endDate=${end}`;

    try {
      const resp = await apiClient.get(url);
      setTasks(resp.data?.tasks || []);
      setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0);
      setServerStats(resp.data?.stats || null);
    } catch (err) {
      console.error("Fetch tasks failed:", err);
      setError("Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }

  // Use server-provided stats (fallback when not loaded)
  const stats = useMemo(() => {
    if (serverStats) {
      return {
        total: serverStats.total ?? 0,
        completed: serverStats.done ?? 0,
        pending: serverStats.pending ?? 0,
        inProgress: serverStats.progress ?? 0,
        overdue: serverStats.overdue ?? 0,
        delayedTasks: serverStats.delayedTasks ?? 0,
        delayedPercentage: serverStats.delayedPercentage ?? "0.0",
        reopenedCount: serverStats.reopenedCount ?? 0,
        monthlyCompleted: serverStats.monthlyCompleted ?? {},
        avgCompletionTime: serverStats.avgCompletionTime ?? "0",
      };
    }

    // Fallback while loading or error
    return {
      total: totalTasks,
      completed: 0,
      pending: 0,
      inProgress: 0,
      overdue: 0,
      delayedTasks: 0,
      delayedPercentage: "0.0",
      reopenedCount: 0,
      monthlyCompleted: {},
      avgCompletionTime: "0",
    };
  }, [serverStats, totalTasks]);

  // Chart data
  const barChartData = {
    labels: Object.keys(stats.monthlyCompleted),
    datasets: [
      {
        label: "Completed Tasks",
        data: Object.values(stats.monthlyCompleted),
        backgroundColor: "rgba(75, 192, 192, 0.6)",
      },
    ],
  };

  const pieChartData = {
    labels: ["Completed", "Pending", "In Progress", "Overdue"],
    datasets: [
      {
        data: [stats.completed, stats.pending, stats.inProgress, stats.overdue],
        backgroundColor: ["#4ade80", "#9ca3af", "#3b82f6", "#ef4444"],
      },
    ],
  };

  // Table columns
  const columns = [
    { header: "Task Name", accessor: "name", type: "text" },
    { header: "Status", accessor: "status", type: "status" },
    { header: "Priority", accessor: "priority", type: "priority" },
    { header: "Assigned Date", accessor: "employee.assignedAt", type: "date" },
    { header: "Completed Date", accessor: "statusUpdatedAt", type: "date" },
    { header: "Due Date", accessor: "dueDate", type: "date" },
    { header: "Reopen Reason", accessor: "reopenReason", type: "change-reason" },
  ];

  // Export to Excel
  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(tasks);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tasks");

    const statsSheet = XLSX.utils.aoa_to_sheet([
      ["Metric", "Value"],
      ["Total Tasks", stats.total],
      ["Completed", stats.completed],
      ["Pending", stats.pending],
      ["In Progress / Review / Blocked", stats.inProgress],
      ["Overdue", stats.overdue],
      ["Delayed Tasks %", `${stats.delayedPercentage}%`],
      ["Reopened Tasks", stats.reopenedCount],
      ["Avg Completion Time (days)", stats.avgCompletionTime],
    ]);
    XLSX.utils.book_append_sheet(wb, statsSheet, "Summary");

    XLSX.writeFile(wb, `Employee_Progress_${selectedEmployee || "All"}_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedEmployee("");
    setStartDate("");
    setEndDate("");
    changePage(1);
  };

  if (loading && !searchQuery) return <Loader />;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white mt-12 border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="text-xl font-bold text-deepblue">Employee Progress</div>
            <div className="flex items-center gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={exportToExcel}
                className="bg-green-600 text-white px-5 py-2 rounded-lg font-medium flex items-center gap-2 transition"
              >
                <FontAwesomeIcon icon={faDownload} />
                Export
              </motion.button>
            </div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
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
                  value={selectedEmployee}
                  onChange={(val: any) => {
                    setSelectedEmployee(val || "");
                    changePage(1);
                  }}
                  placeholder="Select Employee"
                  //@ts-ignore
                  isClearable
                />
              ) : (
                <div className="px-4 py-2 border border-gray-300 rounded-lg text-gray-500 bg-gray-50">
                  Loading employees...
                </div>
              )}
            </div>

            {/* Date Range */}
            <div className="flex items-center gap-2">
              <div className="relative w-48">
                <FontAwesomeIcon
                  icon={faCalendarAlt}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    changePage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <span className="text-gray-500">to</span>
              <div className="relative w-48">
                <FontAwesomeIcon
                  icon={faCalendarAlt}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    changePage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Clear Filters */}
            {(searchQuery || selectedEmployee || startDate || endDate) && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800 transition flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faFilter} />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-4 rounded-xl shadow border border-gray-200 text-center"
          >
            <div className="text-sm text-gray-600">Total Tasks</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-4 rounded-xl shadow border border-green-200 text-center"
          >
            <div className="text-sm text-green-700">Completed</div>
            <div className="text-2xl font-bold text-green-700 mt-1">{stats.completed}</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white p-4 rounded-xl shadow border border-blue-200 text-center"
          >
            <div className="text-sm text-blue-700">In Progress</div>
            <div className="text-2xl font-bold text-blue-700 mt-1">{stats.inProgress}</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-4 rounded-xl shadow border border-amber-200 text-center"
          >
            <div className="text-sm text-amber-700">Pending</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{stats.pending}</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white p-4 rounded-xl shadow border border-red-200 text-center relative"
          >
            <div className="text-sm text-red-700">Delayed Tasks</div>
            <div className="text-2xl font-bold text-red-700 mt-1">
              {stats.delayedPercentage}%
            </div>
            <div className="absolute top-2 right-2">
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-500 text-lg" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-4 rounded-xl shadow border border-purple-200 text-center relative"
          >
            <div className="text-sm text-purple-700">Reopened Tasks</div>
            <div className="text-2xl font-bold text-purple-700 mt-1">{stats.reopenedCount}</div>
            <div className="absolute top-2 right-2">
              <FontAwesomeIcon icon={faRedoAlt} className="text-purple-500 text-lg" />
            </div>
          </motion.div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white p-6 rounded-xl shadow">
            <div className="flex items-center gap-2 mb-4">
              <FontAwesomeIcon icon={faChartBar} className="text-indigo-600" />
              <h3 className="font-bold text-lg">Monthly Completed Tasks</h3>
            </div>
            <Bar
              data={barChartData}
              options={{
                responsive: true,
                plugins: { legend: { position: "top" } },
              }}
            />
          </div>

          <div className="bg-white p-6 rounded-xl shadow">
            <div className="flex items-center gap-2 mb-4">
              <FontAwesomeIcon icon={faChartPie} className="text-indigo-600" />
              <h3 className="font-bold text-lg">Task Status Distribution</h3>
            </div>
            <Pie
              data={pieChartData}
              options={{
                responsive: true,
                plugins: { legend: { position: "top" } },
              }}
            />
          </div>
        </div>

        {/* Task History Table */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-4 border-b flex items-center gap-2">
            <FontAwesomeIcon icon={faUser} className="text-indigo-600" />
            <h3 className="font-bold text-lg">Task History</h3>
          </div>
          {loading ? (
            <div className="p-12 flex justify-center">
              <Loader />
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center text-gray-500">No tasks found</div>
          ) : (
            <Table
              data={tasks}
              //@ts-ignore
              columns={columns}
              itemsPerPage={pageLimit}
              pagination="manual"
              db={currentPage - 1}
            />
          )}
          <div className="p-4 border-t bg-gray-50 flex justify-center overflow-auto">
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
    </div>
  );
};

const EmployeeProgressPage = () => (
  <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader /></div>}>
    <EmployeeProgressPageContent />
  </Suspense>
);

export default EmployeeProgressPage;