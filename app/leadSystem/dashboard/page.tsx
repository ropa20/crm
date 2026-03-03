"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import apiClient from "@/app/utils/apiClient"; // assuming this is your axios wrapper
import RouteGuard from "@/app/components/routegaurd"; // adjust path if needed
import PaidAmountChart from "@/app/components/paidAmountChart";
import Table from "@/app/components/table";
import Pagination from "@/app/components/pagination";
import Loader from "@/app/components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import { usePermissions } from "@/app/contexts/permissionContext"; // adjust path
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";
import usePersistentState from "@/app/hooks/usePersistentState";
import { motion } from "framer-motion";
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
  faMoneyBillWave,
  faTasks,
} from "@fortawesome/free-solid-svg-icons";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

type Tab = "revenue" | "employee-progress";

const Dashboard = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId } = useEmployeeContext();

  const isAdmin = useMemo(() => {
    if (permissions === "all") return true;
    if (Array.isArray(permissions)) return permissions.includes("admin");
    if (typeof permissions === "object" && permissions !== null) {
      return (
        (permissions as any).isAdmin === true ||
        (permissions as any).admin === true ||
        (permissions as any).role === "admin"
      );
    }
    return false;
  }, [permissions]);

  // ────────────────────────────────────────────────
  //  Shared / Global states
  // ────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<Tab>("revenue");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ────────────────────────────────────────────────
  //  REVENUE SECTION (Invoices + PaidAmountChart)
  // ────────────────────────────────────────────────
  const [invoices, setInvoices] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab !== "revenue") return;

    const fetchInvoices = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get("/api/invoice?pagination=manual");
        setInvoices(res.data?.invoices || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load invoices / revenue data.");
      } finally {
        setLoading(false);
      }
    };

    fetchInvoices();
  }, [activeTab]);

  // ────────────────────────────────────────────────
  //  EMPLOYEE PROGRESS SECTION
  // ────────────────────────────────────────────────
  const [isMounted, setIsMounted] = useState(false);
  const [employees, setEmployees] = useState<{ label: string; value: string }[]>([]);
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("progress-filter-employee", "");
  const [tasks, setTasks] = useState<any[]>([]);
  const [serverStats, setServerStats] = useState<any>(null);
  const [searchQuery, setSearchQuery] = usePersistentState("progress-filter-search", "");
  const [startDate, setStartDate] = usePersistentState("progress-filter-start-date", "");
  const [endDate, setEndDate] = usePersistentState("progress-filter-end-date", "");

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Force regular users to see only themselves
  useEffect(() => {
    if (!isMounted || isAdmin || !employeeId) return;
    if (selectedEmployee !== employeeId) {
      setSelectedEmployee(employeeId);
      changePage(1);
    }
  }, [isMounted, isAdmin, employeeId, selectedEmployee, setSelectedEmployee, changePage]);

  // Load employee dropdown (admins only)
  useEffect(() => {
    if (!isAdmin) return;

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
  }, [isAdmin]);

  // Fetch tasks when filters / page / tab change
  useEffect(() => {
    if (!isMounted || activeTab !== "employee-progress") return;

    const timer = setTimeout(() => {
      if (isAdmin || selectedEmployee) {
        fetchTasks(
          currentPage,
          searchQuery,
          selectedEmployee || undefined,
          startDate,
          endDate
        );
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [
    isMounted,
    activeTab,
    currentPage,
    pageLimit,
    searchQuery,
    selectedEmployee,
    startDate,
    endDate,
  ]);

  async function fetchTasks(
    page = currentPage,
    search = "",
    empId?: string,
    start?: string,
    end?: string
  ) {
    setLoading(true);
    setError(null);

    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (empId) url += `&employeeId=${empId}`;
    if (start) url += `&startDate=${start}`;
    if (end) url += `&endDate=${end}`;

    try {
      const resp = await apiClient.get(url);
      setTasks(resp.data?.tasks || []);
      setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0);
      setServerStats(resp.data?.stats || null);
    } catch (err) {
      console.error(err);
      setError("Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }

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

  const barChartData = useMemo(() => {
    const entries = Object.entries(stats.monthlyCompleted || {});
    entries.sort((a, b) => a[0].localeCompare(b[0]));

    const labels = entries.map(([key]) => {
      const [year, month] = key.split("-");
      const date = new Date(Number(year), Number(month) - 1, 1);
      return date.toLocaleString("default", { month: "short", year: "numeric" });
    });

    const data = entries.map(([, value]) => value);

    return {
      labels,
      datasets: [
        {
          label: "Completed Tasks",
          data,
          backgroundColor: "rgba(75, 192, 192, 0.6)",
          borderColor: "rgba(75, 192, 192, 1)",
          borderWidth: 1,
        },
      ],
    };
  }, [stats.monthlyCompleted]);

  const pieChartData = {
    labels: ["Completed", "Pending", "In Progress", "Overdue"],
    datasets: [
      {
        data: [stats.completed, stats.pending, stats.inProgress, stats.overdue],
        backgroundColor: ["#4ade80", "#9ca3af", "#3b82f6", "#ef4444"],
      },
    ],
  };

  const columns = [
    { header: "Task Name", accessor: "name", type: "text" },
    { header: "Status", accessor: "status", type: "status" },
    { header: "Priority", accessor: "priority", type: "priority" },
    { header: "Assigned Date", accessor: "employee.assignedAt", type: "date" },
    { header: "Completed Date", accessor: "statusUpdatedAt", type: "date" },
    { header: "Due Date", accessor: "dueDate", type: "date" },
    { header: "Reopen Reason", accessor: "reopenReason", type: "change-reason" },
  ];

  const exportToExcel = () => {
    if (!selectedEmployee) return;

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

    XLSX.writeFile(
      wb,
      `Employee_Progress_${selectedEmployee}_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    if (isAdmin) setSelectedEmployee("");
    setStartDate("");
    setEndDate("");
    changePage(1);
  };

  // ────────────────────────────────────────────────
  //  RENDER
  // ────────────────────────────────────────────────
  if (!isMounted) return <Loader />;

  const showEmployeeFilter = isAdmin;
  const showProgressContent = isAdmin || !!selectedEmployee;

  return (
    <RouteGuard requiredPermission="dashboard">
      <div className="min-h-screen bg-gray-50 pb-12">
        {/* HEADER */}
        <header className="bg-white mt-16 border-b shadow-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveTab("revenue")}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    activeTab === "revenue"
                      ? "bg-deepblue text-white shadow"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <FontAwesomeIcon icon={faMoneyBillWave} className="mr-2" />
                  Revenue
                </button>

                <button
                  onClick={() => setActiveTab("employee-progress")}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    activeTab === "employee-progress"
                      ? "bg-deepblue text-white shadow"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <FontAwesomeIcon icon={faTasks} className="mr-2" />
                  Employee Progress
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          {/* ───── REVENUE TAB ───── */}
          {activeTab === "revenue" && (
            <div className="space-y-8">
              <div className="bg-white p-8 rounded-xl shadow border">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                  <FontAwesomeIcon icon={faMoneyBillWave} className="text-green-600" />
                  Revenue Overview
                </h2>

                {loading ? (
                  <div className="h-64 flex items-center justify-center">
                    <Loader />
                  </div>
                ) : invoices.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    No invoices found
                  </div>
                ) : (
                  <PaidAmountChart invoices={invoices} />
                )}
              </div>
            </div>
          )}

          {/* ───── EMPLOYEE PROGRESS TAB ───── */}
          {activeTab === "employee-progress" && (
            <div className="space-y-8">
              {/* Filters */}
              <div className="bg-white p-6 rounded-xl shadow border">
                <div className="flex flex-wrap items-end gap-4">
                  <div className="relative flex-1 min-w-[240px]">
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
                      className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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

                  {showEmployeeFilter && (
                    <div className="w-full sm:w-64">
                      {employees.length > 0 ? (
                        <SearchableSelect
                          options={employees}
                          value={selectedEmployee}
                          onChange={(val: string) => {
                            setSelectedEmployee(val || "");
                            changePage(1);
                          }}
                          placeholder="Select Employee"
                          //@ts-ignore
                          isClearable
                        />
                      ) : (
                        <div className="px-4 py-2 border rounded-lg bg-gray-50 text-gray-500">
                          Loading employees...
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative w-44">
                      <FontAwesomeIcon
                        icon={faCalendarAlt}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          changePage(1);
                        }}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                    <span className="text-gray-500">to</span>
                    <div className="relative w-44">
                      <FontAwesomeIcon
                        icon={faCalendarAlt}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          changePage(1);
                        }}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {(searchQuery || startDate || endDate || (isAdmin && selectedEmployee)) && (
                    <button
                      onClick={clearFilters}
                      className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-800 flex items-center gap-2"
                    >
                      <FontAwesomeIcon icon={faFilter} />
                      Clear
                    </button>
                  )}

                  {showProgressContent && selectedEmployee && (
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={exportToExcel}
                      className="ml-auto bg-deepblue text-white px-5 py-2 rounded-lg font-medium flex items-center gap-2 shadow-sm hover:bg-green-700 transition"
                    >
                      <FontAwesomeIcon icon={faDownload} />
                      Export
                    </motion.button>
                  )}
                </div>
              </div>

              {/* Stats + Charts */}
              {showProgressContent ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    <StatCard title="Total Tasks" value={stats.total} color="gray" />
                    <StatCard title="Completed" value={stats.completed} color="green" />
                    <StatCard title="In Progress" value={stats.inProgress} color="blue" />
                    <StatCard title="Pending" value={stats.pending} color="amber" />
                    <StatCard
                      title="Delayed"
                      value={`${stats.delayedPercentage}%`}
                      color="red"
                      icon={faExclamationTriangle}
                    />
                    <StatCard
                      title="Reopened"
                      value={stats.reopenedCount}
                      color="purple"
                      icon={faRedoAlt}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ChartCard title="Monthly Completed Tasks" icon={faChartBar}>
                      <Bar
                        data={barChartData}
                        options={{
                          responsive: true,
                          plugins: { legend: { position: "top" } },
                        }}
                      />
                    </ChartCard>

                    <ChartCard title="Task Status Distribution" icon={faChartPie}>
                      <Pie
                        data={pieChartData}
                        options={{
                          responsive: true,
                          plugins: { legend: { position: "top" } },
                        }}
                      />
                    </ChartCard>
                  </div>

                  {/* Task Table */}
                  <div className="bg-white rounded-xl shadow border overflow-hidden">
                    <div className="p-5 border-b flex items-center gap-3">
                      <FontAwesomeIcon icon={faTasks} className="text-indigo-600 text-xl" />
                      <h3 className="font-bold text-lg">Task History</h3>
                    </div>

                    {loading ? (
                      <div className="p-20 flex justify-center">
                        <Loader />
                      </div>
                    ) : tasks.length === 0 ? (
                      <div className="p-16 text-center text-gray-500">No tasks found</div>
                    ) : (
                      <>
                        <Table
                          data={tasks}
                          //@ts-ignore
                          columns={columns}
                          itemsPerPage={pageLimit}
                          pagination="manual"
                          db={currentPage - 1}
                        />

                        <div className="p-4 border-t bg-gray-50 flex justify-center">
                          <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPageChange={changePage}
                            onPageLimitChange={(limit) => {
                              setPageLimit(limit);
                              changePage(1);
                            }}
                            pageLimit={pageLimit}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : isAdmin ? (
                <div className="bg-white p-16 text-center text-gray-600 rounded-xl shadow border">
                  Select an employee to view progress, stats and tasks.
                </div>
              ) : (
                <div className="bg-white p-16 text-center text-gray-600 rounded-xl shadow border">
                  Loading your progress...
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </RouteGuard>
  );
};

// ────────────────────────────────────────────────
//  Reusable small components
// ────────────────────────────────────────────────
function StatCard({
  title,
  value,
  color,
  icon,
}: {
  title: string;
  value: string | number;
  color: "gray" | "green" | "blue" | "amber" | "red" | "purple";
  icon?: any;
}) {
  const colors = {
    gray: "text-gray-700 border-gray-200",
    green: "text-green-700 border-green-200",
    blue: "text-blue-700 border-blue-200",
    amber: "text-amber-700 border-amber-200",
    red: "text-red-700 border-red-200",
    purple: "text-purple-700 border-purple-200",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white p-5 rounded-xl shadow border ${colors[color]} text-center relative`}
    >
      <div className="text-sm font-medium">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {icon && (
        <FontAwesomeIcon
          icon={icon}
          className={`absolute top-3 right-3 text-lg opacity-70 ${colors[color].split(" ")[0]}`}
        />
      )}
    </motion.div>
  );
}

function ChartCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white p-6 rounded-xl shadow border">
      <div className="flex items-center gap-3 mb-5">
        <FontAwesomeIcon icon={icon} className="text-indigo-600 text-xl" />
        <h3 className="font-bold text-lg">{title}</h3>
      </div>
      <div className="h-80">{children}</div>
    </div>
  );
}

const DashboardPage = () => (
  <Suspense fallback={<Loader />}>
    <Dashboard />
  </Suspense>
);

export default DashboardPage;