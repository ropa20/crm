"use client";
import React, { useEffect, useMemo, useState, Suspense, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import apiClient from "@/app/utils/apiClient";
import RouteGuard from "@/app/components/routegaurd";
import PaidAmountChart from "@/app/components/paidAmountChart";
import Table from "@/app/components/table";
import Pagination from "@/app/components/pagination";
import Loader from "@/app/components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import { usePermissions } from "@/app/contexts/permissionContext";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";
import usePersistentState from "@/app/hooks/usePersistentState";
import { motion, AnimatePresence } from "framer-motion";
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
  faCalendarAlt,
  faRedoAlt,
  faExclamationTriangle,
  faMoneyBillWave,
  faTasks,
  faCheckCircle,
  faSpinner,
  faClock,
  faLayerGroup,
  faBolt,
  faArrowTrendUp,
} from "@fortawesome/free-solid-svg-icons";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

type Tab = "revenue" | "employee-progress";

const STAT_LABEL_MAP: Record<string, string> = {
  total: "All Tasks",
  completed: "Completed Tasks",
  inProgress: "In Progress Tasks",
  pending: "Pending Tasks",
  overdue: "Overdue Tasks",
  delayed: "Delayed / Blocked Tasks",
  reopened: "Reopened Tasks",
};

const STAT_CONFIG = [
  { key: "total",     label: "Total Tasks",  icon: faLayerGroup,        gradient: "from-[#6366f1] to-[#8b5cf6]", glow: "shadow-indigo-200",  textAccent: "text-indigo-600",  bg: "bg-indigo-50",  ring: "ring-indigo-400"  },
  { key: "completed", label: "Completed",    icon: faCheckCircle,       gradient: "from-[#10b981] to-[#059669]", glow: "shadow-emerald-200", textAccent: "text-emerald-600", bg: "bg-emerald-50", ring: "ring-emerald-400" },
  { key: "inProgress",label: "In Progress",  icon: faSpinner,           gradient: "from-[#3b82f6] to-[#2563eb]", glow: "shadow-blue-200",    textAccent: "text-blue-600",    bg: "bg-blue-50",    ring: "ring-blue-400"    },
  { key: "pending",   label: "Pending",      icon: faClock,             gradient: "from-[#f59e0b] to-[#d97706]", glow: "shadow-amber-200",   textAccent: "text-amber-600",   bg: "bg-amber-50",   ring: "ring-amber-400"   },
  { key: "delayed",   label: "Delayed",      icon: faExclamationTriangle,gradient: "from-[#ef4444] to-[#dc2626]",glow: "shadow-red-200",     textAccent: "text-red-600",     bg: "bg-red-50",     ring: "ring-red-400"     },
  { key: "reopened",  label: "Reopened",     icon: faRedoAlt,           gradient: "from-[#8b5cf6] to-[#7c3aed]", glow: "shadow-violet-200",  textAccent: "text-violet-600",  bg: "bg-violet-50",  ring: "ring-violet-400"  },
];

// ── Animated counter ─────────────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: number | string }) {
  const [display, setDisplay] = useState(0);
  const numVal = parseFloat(String(value));
  const isPercent = String(value).includes("%");
  useEffect(() => {
    if (isNaN(numVal)) return;
    const duration = 800;
    const step = (timestamp: number, startTime: number) => {
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * numVal));
      if (progress < 1) requestAnimationFrame((t) => step(t, startTime));
    };
    requestAnimationFrame((t) => step(t, t));
  }, [numVal]);
  return <span>{isPercent ? `${display}%` : display}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { permissions } = usePermissions();
  const { employeeId } = useEmployeeContext();
  const taskHistoryRef = useRef<HTMLDivElement>(null);

  const isAdmin = useMemo(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("role") === "ADMIN";
  }, []);

  const [activeTab, setActiveTab] = useState<Tab>("revenue");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStatFilter, setActiveStatFilter] = useState<string | null>(null);
  const [role, setRole] = useState("");

useEffect(() => {
  const userRole = localStorage.getItem("role");
  setRole(userRole || "");
}, []);

  // Revenue
  const [invoices, setInvoices] = useState<any[]>([]);
  useEffect(() => {
    if (activeTab !== "revenue") return;
    const fetchInvoices = async () => {
      setLoading(true); setError(null);
      try {
        const res = await axios.get("/api/invoice?pagination=manual");
        setInvoices(res.data?.invoices || []);
      } catch { setError("Failed to load invoices."); }
      finally { setLoading(false); }
    };
    fetchInvoices();
  }, [activeTab]);

  // Employee progress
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

  useEffect(() => { setIsMounted(true); }, []);

  useEffect(() => {
    if (!isMounted || isAdmin || !employeeId) return;
    if (selectedEmployee !== employeeId) { setSelectedEmployee(employeeId); changePage(1); }
  }, [isMounted, isAdmin, employeeId, selectedEmployee, setSelectedEmployee, changePage]);

  useEffect(() => {
    if (!isAdmin) return;
    apiClient.get("/api/employees").then((resp) => {
      setEmployees((resp.data || []).map((e: any) => ({
        label: e.basicField?.name || e.basicField?.email || "Unknown",
        value: e._id,
      })).filter(Boolean));
    }).catch(() => setEmployees([]));
  }, [isAdmin]);

  useEffect(() => {
    if (!isMounted || activeTab !== "employee-progress") return;
    const timer = setTimeout(() => {
      if (isAdmin || selectedEmployee) {
        fetchTasks(currentPage, searchQuery, selectedEmployee || undefined, startDate, endDate, activeStatFilter);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [isMounted, activeTab, currentPage, pageLimit, searchQuery, selectedEmployee, startDate, endDate, activeStatFilter]);

  async function fetchTasks(page = currentPage, search = "", empId?: string, start?: string, end?: string, statFilter?: string | null) {
    setLoading(true); setError(null);
    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (empId)  url += `&employeeId=${empId}`;
    if (start)  url += `&startDate=${start}`;
    if (end)    url += `&endDate=${end}`;
    if (statFilter === "completed")  url += `&status=DONE`;
    else if (statFilter === "inProgress") url += `&status=PROGRESS`;
    else if (statFilter === "pending")    url += `&status=PENDING`;
    else if (statFilter === "overdue")    url += `&status=OVERDUE`;
    else if (statFilter === "delayed")    url += `&status=BLOCKED`;
    try {
      const resp = await apiClient.get(url);
      let fetchedTasks = resp.data?.tasks || [];
      if (statFilter === "reopened") fetchedTasks = fetchedTasks.filter((t: any) => !!t.reopenedAt);
      setTasks(fetchedTasks);
      setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0);
      setServerStats(resp.data?.stats || null);
    } catch { setError("Failed to load tasks."); }
    finally { setLoading(false); }
  }

  const stats = useMemo(() => {
    if (serverStats) return {
      total: serverStats.total ?? 0,
      completed: serverStats.done ?? 0,
      pending: serverStats.pending ?? 0,
      inProgress: (serverStats.progress ?? 0) + (serverStats.review ?? 0),
      overdue: serverStats.overdue ?? 0,
      delayedTasks: serverStats.delayedTasks ?? 0,
      delayedPercentage: serverStats.delayedPercentage ?? "0.0",
      reopenedCount: serverStats.reopenedCount ?? 0,
      monthlyCompleted: serverStats.monthlyCompleted ?? {},
      avgCompletionTime: serverStats.avgCompletionTime ?? "0",
    };
    return { total: totalTasks, completed: 0, pending: 0, inProgress: 0, overdue: 0, delayedTasks: 0, delayedPercentage: "0.0", reopenedCount: 0, monthlyCompleted: {}, avgCompletionTime: "0" };
  }, [serverStats, totalTasks]);

  const statValues: Record<string, number | string> = {
    total: stats.total, completed: stats.completed, inProgress: stats.inProgress,
    pending: stats.pending, delayed: `${stats.delayedPercentage}%`, reopened: stats.reopenedCount,
  };

  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  const barChartData = useMemo(() => {
    const entries = Object.entries(stats.monthlyCompleted || {}).sort((a, b) => a[0].localeCompare(b[0]));
    return {
      labels: entries.map(([key]) => {
        const [year, month] = key.split("-");
        return new Date(Number(year), Number(month) - 1, 1).toLocaleString("default", { month: "short", year: "2-digit" });
      }),
      datasets: [{
        label: "Completed Tasks",
        data: entries.map(([, v]) => v),
        backgroundColor: "rgba(99,102,241,0.75)",
        borderColor: "rgba(99,102,241,1)",
        borderWidth: 0,
        borderRadius: 8,
        borderSkipped: false,
      }],
    };
  }, [stats.monthlyCompleted]);

  const pieChartData = {
    labels: ["Completed", "Pending", "In Progress", "Overdue"],
    datasets: [{
      data: [stats.completed, stats.pending, stats.inProgress, stats.overdue],
      backgroundColor: ["#10b981", "#f59e0b", "#6366f1", "#ef4444"],
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  const columns = [
    { header: "Task Name",      accessor: "name",                  type: "text"          },
    { header: "Status",         accessor: "status",                type: "status"        },
    { header: "Priority",       accessor: "priority",              type: "priority"      },
    { header: "Assigned Date",  accessor: "employee.assignedAt",   type: "date"          },
    { header: "Completed Date", accessor: "statusUpdatedAt",       type: "date"          },
    { header: "Due Date",       accessor: "dueDate",               type: "date"          },
    { header: "Reopen Reason",  accessor: "reopenReason",          type: "change-reason" },
  ];

  const exportToExcel = () => {
    if (!selectedEmployee) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tasks), "Tasks");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ["Metric", "Value"],
      ["Total Tasks", stats.total], ["Completed", stats.completed],
      ["Pending", stats.pending], ["In Progress", stats.inProgress],
      ["Overdue", stats.overdue], ["Delayed %", `${stats.delayedPercentage}%`],
      ["Reopened", stats.reopenedCount], ["Avg Completion (days)", stats.avgCompletionTime],
    ]), "Summary");
    XLSX.writeFile(wb, `Progress_${selectedEmployee}_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const clearFilters = () => {
    setSearchQuery(""); if (isAdmin) setSelectedEmployee(""); setStartDate(""); setEndDate(""); setActiveStatFilter(null); changePage(1);
  };

  const handleStatCardClick = (key: string) => {
    setActiveStatFilter(activeStatFilter === key ? null : key);
    changePage(1);
    setTimeout(() => taskHistoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  if (!isMounted) return <Loader />;

  const showEmployeeFilter  = isAdmin;
  const showProgressContent = isAdmin || !!selectedEmployee;

  return (
    <RouteGuard requiredPermission="dashboard">
      <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-[#f0f4ff] -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">

        {/* ── PAGE HEADER ── */}
        <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm shadow-indigo-50 sticky top-0 z-20 ">
          <div className="px-6 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
            {/* Title */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-200">
                <FontAwesomeIcon icon={faBolt} className="text-white text-sm" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-800 leading-none">Dashboard</h1>
                <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">Analytics & Progress</p>
              </div>
            </div>

            {/* Tab switcher */}
            <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-1">
              {isAdmin && (
  <TabBtn 
    active={activeTab === "revenue"}           
    onClick={() => setActiveTab("revenue")}           
    icon={faMoneyBillWave} 
    label="Revenue"           
  />
)}
              <TabBtn active={activeTab === "employee-progress"} onClick={() => setActiveTab("employee-progress")} icon={faTasks}         label="Employee Progress" />
            </div>
          </div>
        </div>

        {/* ── PAGE BODY ── */}
        <main className="px-6 sm:px-8 lg:px-10 py-6 pb-16">

          {/* Error banner */}
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mb-6 flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm">
                <FontAwesomeIcon icon={faExclamationTriangle} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ════════════ REVENUE TAB ════════════ */}
          <AnimatePresence mode="wait">
            {isAdmin && activeTab === "revenue" && (
              <motion.div key="revenue"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
                <SectionHeader
                  icon={faMoneyBillWave} iconColor="text-emerald-500" iconBg="bg-emerald-50"
                  title="Revenue Overview" subtitle="Invoice payments and financial summary"
                />
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-100 border border-white p-8 mt-5">
                  {loading
                    ? <SkeletonChart />
                    : invoices.length === 0
                      ? <EmptyState message="No invoice data found" />
                      : <PaidAmountChart invoices={invoices} />
                  }
                </div>
              </motion.div>
            )}

            {/* ════════════ EMPLOYEE PROGRESS TAB ════════════ */}
            {activeTab === "employee-progress" && (
              <motion.div key="progress"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}
                className="space-y-7">

                {/* ── Filter Bar ── */}
                <div className="bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white p-4">
                  <div className="flex flex-wrap items-center gap-3">

                    {/* Search */}
                    <div className="relative h-11 flex-1 min-w-[180px]">
                      <FontAwesomeIcon icon={faSearch} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                      <input
                        type="text" value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); changePage(1); }}
                        placeholder="Search tasks..."
                        className="h-full w-full pl-10 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition"
                      />
                      {searchQuery && (
                        <button onClick={() => { setSearchQuery(""); changePage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                          <FontAwesomeIcon icon={faTimes} className="text-xs" />
                        </button>
                      )}
                    </div>

                    {/* Employee Select */}
                    {showEmployeeFilter && (
                      <div className="h-11 w-56 flex-shrink-0">
                        {employees.length > 0 ? (
                          <div className="h-full [&>*]:h-full [&>*]:min-h-0">
                            <SearchableSelect
                              options={employees} value={selectedEmployee}
                              onChange={(val: string) => { setSelectedEmployee(val || ""); changePage(1); }}
                              placeholder="Select Employee"
                              //@ts-ignore
                              isClearable
                            />
                          </div>
                        ) : (
                          <div className="h-full flex items-center px-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 text-sm">
                            Loading...
                          </div>
                        )}
                      </div>
                    )}

                    {/* Date range */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <DateInput value={startDate} onChange={(v) => { setStartDate(v); changePage(1); }} />
                      <span className="text-slate-300 text-sm font-light">→</span>
                      <DateInput value={endDate}   onChange={(v) => { setEndDate(v);   changePage(1); }} />
                    </div>

                    {/* Clear all */}
                    {(searchQuery || startDate || endDate || (isAdmin && selectedEmployee) || activeStatFilter) && (
                      <motion.button whileTap={{ scale: 0.95 }} onClick={clearFilters}
                        className="h-11 px-4 text-sm font-medium text-red-500 hover:text-red-700 border border-red-200 hover:border-red-300 bg-red-50 hover:bg-red-100 rounded-xl flex items-center gap-2 flex-shrink-0 transition">
                        <FontAwesomeIcon icon={faTimes} className="text-xs" /> Clear
                      </motion.button>
                    )}

                    {/* Export */}
                    {showProgressContent && selectedEmployee && (
                      <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={exportToExcel}
                        className="h-11 ml-auto bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-5 rounded-xl font-semibold flex items-center gap-2 shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition text-sm flex-shrink-0">
                        <FontAwesomeIcon icon={faDownload} /> Export
                      </motion.button>
                    )}
                  </div>
                </div>

                {showProgressContent ? (
                  <>
                    {/* ── Hero: Completion rate + Stat cards ── */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">

                      {/* Completion rate card */}
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }}
                        className="bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 rounded-3xl p-6 text-white shadow-2xl shadow-indigo-300 flex flex-col justify-between relative overflow-hidden">
                        <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/10" />
                        <div className="absolute -bottom-10 -left-6 w-28 h-28 rounded-full bg-white/5" />
                        <div className="relative z-10">
                          <div className="flex items-center gap-2 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                              <FontAwesomeIcon icon={faArrowTrendUp} className="text-sm" />
                            </div>
                            <span className="text-indigo-100 text-sm font-medium">Completion Rate</span>
                          </div>
                          <div className="text-6xl font-black tracking-tight">
                            {completionRate}<span className="text-3xl text-indigo-200">%</span>
                          </div>
                          <div className="mt-3 w-full bg-white/20 rounded-full h-2">
                            <motion.div
                              initial={{ width: 0 }} animate={{ width: `${completionRate}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                              className="h-2 rounded-full bg-white" />
                          </div>
                          <p className="text-indigo-200 text-xs mt-2">{stats.completed} of {stats.total} tasks done</p>
                        </div>
                        <div className="relative z-10 mt-4">
                          <p className="text-white/70 text-xs">Avg. completion: <span className="text-white font-semibold">{stats.avgCompletionTime} days</span></p>
                        </div>
                      </motion.div>

                      {/* 6 stat cards in a 2×3 or 3×2 grid */}
                      <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {STAT_CONFIG.map((cfg, i) => (
                          <StatCard
                            key={cfg.key}
                            config={cfg}
                            value={statValues[cfg.key]}
                            activeFilter={activeStatFilter}
                            onClick={handleStatCardClick}
                            delay={i * 0.06}
                          />
                        ))}
                      </div>
                    </div>

                    {/* ── Charts ── */}
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                      {/* Bar chart */}
                      <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                        className="lg:col-span-3 bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white p-6">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h3 className="font-bold text-slate-800 text-base">Monthly Completions</h3>
                            <p className="text-slate-400 text-xs mt-0.5">Tasks completed per month</p>
                          </div>
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center">
                            <FontAwesomeIcon icon={faChartBar} className="text-indigo-500 text-sm" />
                          </div>
                        </div>
                        <div className="h-64">
                          <Bar data={barChartData} options={{
                            responsive: true, maintainAspectRatio: false,
                            plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1e1b4b", padding: 10, cornerRadius: 8 } },
                            scales: {
                              x: { grid: { display: false }, border: { display: false }, ticks: { color: "#94a3b8", font: { size: 11 } } },
                              y: { grid: { color: "#f1f5f9" }, border: { display: false }, ticks: { color: "#94a3b8", font: { size: 11 } } },
                            },
                          }} />
                        </div>
                      </motion.div>

                      {/* Pie chart */}
                      <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}
                        className="lg:col-span-2 bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white p-6">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h3 className="font-bold text-slate-800 text-base">Status Split</h3>
                            <p className="text-slate-400 text-xs mt-0.5">Current task distribution</p>
                          </div>
                          <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center">
                            <FontAwesomeIcon icon={faChartPie} className="text-violet-500 text-sm" />
                          </div>
                        </div>
                        <div className="h-44">
                          <Pie data={pieChartData} options={{
                            responsive: true, maintainAspectRatio: false,
                            plugins: {
                              legend: { position: "bottom", labels: { padding: 12, font: { size: 11 }, color: "#475569", boxWidth: 10, boxHeight: 10 } },
                              tooltip: { backgroundColor: "#1e1b4b", padding: 10, cornerRadius: 8 },
                            },
                          }} />
                        </div>
                      </motion.div>
                    </div>

                    {/* ── Task History Table ── */}
                    <motion.div
                      ref={taskHistoryRef}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
                      className="bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white overflow-hidden scroll-mt-4">

                      {/* Table header bar */}
                      <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-100">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                          <FontAwesomeIcon icon={faTasks} className="text-indigo-500 text-sm" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-base leading-none">
                            {activeStatFilter ? STAT_LABEL_MAP[activeStatFilter] : "Task History"}
                          </h3>
                          <p className="text-slate-400 text-xs mt-0.5">
                            {totalTasks} task{totalTasks !== 1 ? "s" : ""} total
                          </p>
                        </div>
                        <AnimatePresence>
                          {activeStatFilter && (
                            <motion.span key="badge"
                              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                              className="ml-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                              {STAT_LABEL_MAP[activeStatFilter]}
                              <button onClick={() => { setActiveStatFilter(null); changePage(1); }} className="hover:text-indigo-800 ml-1">
                                <FontAwesomeIcon icon={faTimes} className="text-xs" />
                              </button>
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>

                      {loading ? (
                        <div className="p-20 flex flex-col items-center gap-4">
                          <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" />
                          <p className="text-slate-400 text-sm">Loading tasks...</p>
                        </div>
                      ) : tasks.length === 0 ? (
                        <EmptyState message={activeStatFilter ? `No ${STAT_LABEL_MAP[activeStatFilter]?.toLowerCase()} found` : "No tasks found"} />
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
                          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                            <Pagination
                              currentPage={currentPage} totalPages={totalPages} onPageChange={changePage}
                              onPageLimitChange={(limit) => { setPageLimit(limit); changePage(1); }} pageLimit={pageLimit}
                            />
                          </div>
                        </>
                      )}
                    </motion.div>
                  </>
                ) : isAdmin ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="bg-white rounded-3xl shadow-lg border border-white p-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto mb-4">
                      <FontAwesomeIcon icon={faFilter} className="text-indigo-400 text-2xl" />
                    </div>
                    <p className="text-slate-500 font-medium">Select an employee to view their progress</p>
                    <p className="text-slate-400 text-sm mt-1">Use the filter above to choose an employee</p>
                  </motion.div>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="bg-white rounded-3xl shadow-lg border border-white p-20 text-center">
                    <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin mx-auto mb-4" />
                    <p className="text-slate-400 text-sm">Loading your progress...</p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </RouteGuard>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────

function TabBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
        active ? "bg-white text-indigo-600 shadow-md shadow-slate-200" : "text-slate-500 hover:text-slate-700"
      }`}>
      <FontAwesomeIcon icon={icon} className={`text-xs ${active ? "text-indigo-500" : "text-slate-400"}`} />
      {label}
    </button>
  );
}

function SectionHeader({ icon, iconColor, iconBg, title, subtitle }: {
  icon: any; iconColor: string; iconBg: string; title: string; subtitle: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className={`w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center shadow-sm`}>
        <FontAwesomeIcon icon={icon} className={`${iconColor} text-lg`} />
      </div>
      <div>
        <h2 className="text-xl font-bold text-slate-800">{title}</h2>
        <p className="text-slate-400 text-sm">{subtitle}</p>
      </div>
    </div>
  );
}

function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative h-11 w-40">
      <FontAwesomeIcon icon={faCalendarAlt} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none" />
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)}
        className="h-full w-full pl-9 pr-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition" />
    </div>
  );
}

function StatCard({ config, value, activeFilter, onClick, delay }: {
  config: typeof STAT_CONFIG[0]; value: string | number; activeFilter: string | null;
  onClick: (k: string) => void; delay: number;
}) {
  const isActive = activeFilter === config.key;
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }}
      whileHover={{ y: -3, scale: 1.02 }} whileTap={{ scale: 0.97 }}
      onClick={() => onClick(config.key)}
      className={`relative overflow-hidden w-full p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer group ${
        isActive
          ? `${config.bg} border-transparent ring-2 ${config.ring} shadow-lg`
          : "bg-white border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-md"
      }`}
    >
      <div className={`absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${isActive ? "!opacity-100" : ""}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-xs font-semibold uppercase tracking-wider mb-1.5 ${isActive ? config.textAccent : "text-slate-400"}`}>{config.label}</p>
          <p className={`text-2xl font-black ${isActive ? config.textAccent : "text-slate-800"}`}>
            <AnimatedNumber value={value} />
          </p>
        </div>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
          isActive ? `bg-gradient-to-br ${config.gradient} shadow-md` : "bg-slate-100 group-hover:bg-slate-200"
        }`}>
          <FontAwesomeIcon icon={config.icon} className={`text-sm ${isActive ? "text-white" : "text-slate-500"}`} />
        </div>
      </div>
      {isActive && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className={`mt-2 text-[10px] font-semibold uppercase tracking-widest ${config.textAccent} flex items-center gap-1`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> Filtering active
        </motion.div>
      )}
    </motion.button>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-20 flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
        <FontAwesomeIcon icon={faTasks} className="text-slate-300 text-xl" />
      </div>
      <p className="text-slate-400 text-sm font-medium">{message}</p>
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="h-64 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-32 bg-slate-100 rounded-full" />
      <div className="flex-1 bg-slate-50 rounded-2xl" />
    </div>
  );
}

const DashboardPage = () => (
  <Suspense fallback={<Loader />}>
    <Dashboard />
  </Suspense>
);

export default DashboardPage;