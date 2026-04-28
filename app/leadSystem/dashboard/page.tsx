"use client";
import React, {
  useEffect, useMemo, useState, Suspense, useRef, useCallback,
} from "react";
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
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler,
} from "chart.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartBar, faChartPie, faDownload, faFilter, faSearch, faTimes,
  faCalendarAlt, faRedoAlt, faExclamationTriangle, faMoneyBillWave,
  faTasks, faCheckCircle, faSpinner, faClock, faLayerGroup,
  faArrowTrendUp, faUsers, faCalendarCheck, faChartLine,
  faArrowRight, faStar, faShieldAlt, faHeadset, faIdCard,
  faLeaf, faPlus, faTrash, faCheck, faListCheck, faPhone,
  faHandshake, faClockRotateLeft, faEye, faXmark,
  faCircleExclamation, faDatabase, faMoneyBill,
  faThumbsUp, faThumbsDown, faExternalLinkAlt, faUmbrellaBeach,
  faDollarSign, faReceipt, faWallet,
} from "@fortawesome/free-solid-svg-icons";

ChartJS.register(
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
  ArcElement, PointElement, LineElement, Filler
);

// ─── Types ────────────────────────────────────────────────────────────────────
type Role = "ADMIN" | "HR" | "EMPLOYEE" | "";
type AdminTab = "overview" | "revenue" | "employee-progress" | "leave-requests";
type HRTab = "overview" | "leave-requests" | "employee-progress" | "salary";
type EmployeeTab = "overview" | "my-tasks" | "leave" | "quick-calls";

interface TodoItem {
  _id?: string;
  text: string;
  done: boolean;
  createdAt: string;
  priority?: "low" | "medium" | "high";
}

interface LeaveRecord {
  _id: string;
  employee: { id: string; name: string };
  month: { year: string; month: string };
  leaves: {
    date: string;
    type: string;
    leave_days?: number;
    category?: "CL" | "SL" | "UNPAID";
  }[];
  remark?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  adminRemark?: string;
  appliedAt?: string;
  reviewedAt?: string;
  leaveCategory?: "CL" | "SL" | "UNPAID";
}

interface QuickCallContact {
  _id: string;
  name: string;
  phoneNumbers?: { number: string }[];
  phoneNumber?: string;
  status?: string;
  course?: string;
  databaseName?: string;
  databaseId?: string;
  calledAt?: string[];
  callHistory?: { number: string; timestamp: string }[];
}

// ─── Constants ────────────────────────────────────────────────────────────────
const STAT_CONFIG = [
  { key: "total",      label: "Total Tasks",   icon: faLayerGroup,          gradient: "from-[#6366f1] to-[#8b5cf6]", glow: "shadow-indigo-200",  textAccent: "text-indigo-600",  bg: "bg-indigo-50",  ring: "ring-indigo-400"  },
  { key: "completed",  label: "Completed",     icon: faCheckCircle,         gradient: "from-[#10b981] to-[#059669]", glow: "shadow-emerald-200", textAccent: "text-emerald-600", bg: "bg-emerald-50", ring: "ring-emerald-400" },
  { key: "inProgress", label: "In Progress",   icon: faSpinner,             gradient: "from-[#3b82f6] to-[#2563eb]", glow: "shadow-blue-200",    textAccent: "text-blue-600",    bg: "bg-blue-50",    ring: "ring-blue-400"    },
  { key: "pending",    label: "Pending",       icon: faClock,               gradient: "from-[#f59e0b] to-[#d97706]", glow: "shadow-amber-200",   textAccent: "text-amber-600",   bg: "bg-amber-50",   ring: "ring-amber-400"   },
  { key: "delayed",    label: "Delayed",       icon: faExclamationTriangle, gradient: "from-[#ef4444] to-[#dc2626]", glow: "shadow-red-200",     textAccent: "text-red-600",     bg: "bg-red-50",     ring: "ring-red-400"     },
  { key: "reopened",   label: "Reopened",      icon: faRedoAlt,             gradient: "from-[#8b5cf6] to-[#7c3aed]", glow: "shadow-violet-200",  textAccent: "text-violet-600",  bg: "bg-violet-50",  ring: "ring-violet-400"  },
];

const STAT_LABEL_MAP: Record<string, string> = {
  total: "All Tasks", completed: "Completed Tasks", inProgress: "In Progress Tasks",
  pending: "Pending Tasks", overdue: "Overdue Tasks", delayed: "Delayed / Blocked Tasks", reopened: "Reopened Tasks",
};

const QUICK_CALL_STATUSES = ["INTERESTED", "CONVERTED", "FOLLOW UP", "NEXT YEAR", "DNP"];

// ─── Utilities ────────────────────────────────────────────────────────────────
function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return iso; }
}
function totalLeaveDays(record: LeaveRecord) {
  let total = 0;
  record.leaves?.forEach((l) => {
    if (typeof l.leave_days === "number") total += l.leave_days;
    else if (l.type === "Half Day") total += 0.5;
    else total += 1;
  });
  return total;
}
function extractPhone(c: QuickCallContact): string {
  if (c.phoneNumbers?.length) return c.phoneNumbers[0].number;
  if (c.phoneNumber) return String(c.phoneNumber);
  return "";
}

// ─── Shared UI ────────────────────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: number | string }) {
  const [display, setDisplay] = useState(0);
  const numVal = parseFloat(String(value));
  const isPercent = String(value).includes("%");
  useEffect(() => {
    if (isNaN(numVal)) return;
    const step = (ts: number, start: number) => {
      const p = Math.min((ts - start) / 800, 1);
      setDisplay(Math.round((1 - Math.pow(1 - p, 3)) * numVal));
      if (p < 1) requestAnimationFrame((t) => step(t, start));
    };
    requestAnimationFrame((t) => step(t, t));
  }, [numVal]);
  return <span>{isPercent ? `${display}%` : display}</span>;
}

function SectionHeader({ icon, iconColor, iconBg, title, subtitle }: {
  icon: any; iconColor: string; iconBg: string; title: string; subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-10 h-10 rounded-2xl ${iconBg} flex items-center justify-center shadow-sm flex-shrink-0`}>
        <FontAwesomeIcon icon={icon} className={`${iconColor} text-base`} />
      </div>
      <div>
        <h2 className="text-base sm:text-lg font-bold text-slate-800">{title}</h2>
        <p className="text-slate-400 text-xs">{subtitle}</p>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-10 flex flex-col items-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
        <FontAwesomeIcon icon={faTasks} className="text-slate-300 text-lg" />
      </div>
      <p className="text-slate-400 text-sm font-medium text-center px-4">{message}</p>
    </div>
  );
}

function SkeletonChart() {
  return (
    <div className="h-56 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-32 bg-slate-100 rounded-full" />
      <div className="flex-1 bg-slate-50 rounded-2xl" />
    </div>
  );
}

function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative h-10 flex-1 min-w-[120px]">
      <FontAwesomeIcon icon={faCalendarAlt} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)}
        className="h-full w-full pl-8 pr-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
    </div>
  );
}

function StatCard({ config, value, activeFilter, onClick, delay }: {
  config: typeof STAT_CONFIG[0]; value: string | number;
  activeFilter: string | null; onClick: (k: string) => void; delay: number;
}) {
  const isActive = activeFilter === config.key;
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.35 }}
      whileHover={{ y: -2, scale: 1.01 }} whileTap={{ scale: 0.97 }}
      onClick={() => onClick(config.key)}
      className={`relative overflow-hidden w-full p-3 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer group ${
        isActive ? `${config.bg} border-transparent ring-2 ${config.ring} shadow-lg` : "bg-white border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-md"
      }`}>
      <div className={`absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity ${isActive ? "!opacity-100" : ""}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${isActive ? config.textAccent : "text-slate-400"}`}>{config.label}</p>
          <p className={`text-xl sm:text-2xl font-black ${isActive ? config.textAccent : "text-slate-800"}`}><AnimatedNumber value={value} /></p>
        </div>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
          isActive ? `bg-gradient-to-br ${config.gradient} shadow-md` : "bg-slate-100 group-hover:bg-slate-200"
        }`}>
          <FontAwesomeIcon icon={config.icon} className={`text-xs ${isActive ? "text-white" : "text-slate-500"}`} />
        </div>
      </div>
      {isActive && (
        <div className={`mt-1 text-[10px] font-semibold uppercase ${config.textAccent} flex items-center gap-1`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" /> Filtering
        </div>
      )}
    </motion.button>
  );
}

function LeaveBadge({ status }: { status?: string }) {
  const map: Record<string, string> = {
    PENDING:  "bg-amber-50 text-amber-700 border-amber-200",
    APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    REJECTED: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${map[(status || "PENDING").toUpperCase()] || "bg-slate-50 text-slate-500 border-slate-200"}`}>
      {(status || "pending").toLowerCase()}
    </span>
  );
}

// ─── Leave Status Mini (for employee overview) ────────────────────────────────
function MyLeaveStatusMini({
  leaves, router,
}: { leaves: LeaveRecord[]; router: ReturnType<typeof useRouter> }) {
  const pending  = leaves.filter(l => (l.status || "PENDING") === "PENDING").length;
  const approved = leaves.filter(l => l.status === "APPROVED").length;
  const total    = leaves.length;
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-slate-800 text-sm">My Leave Status</h3>
        <button onClick={() => router.push("/hrSystem/leave")}
          className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1 hover:text-emerald-700 transition">
          View All <FontAwesomeIcon icon={faArrowRight} className="text-[9px]" />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { label: "Total",    value: total,    color: "bg-indigo-50 text-indigo-700"   },
          { label: "Approved", value: approved, color: "bg-emerald-50 text-emerald-700" },
          { label: "Pending",  value: pending,  color: "bg-amber-50 text-amber-700"     },
        ].map(s => (
          <div key={s.label} className={`${s.color} rounded-xl p-2.5 text-center`}>
            <p className="text-lg font-black">{s.value}</p>
            <p className="text-[10px] font-semibold opacity-70">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave/add")}
          className="flex-1 h-8 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-200 transition">
          <FontAwesomeIcon icon={faPlus} className="text-[9px]" /> Apply Leave
        </motion.button>
        <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave")}
          className="flex-1 h-8 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition">
          <FontAwesomeIcon icon={faEye} className="text-[9px]" /> My History
        </motion.button>
      </div>
    </div>
  );
}

// ─── Leave Requests Panel (Admin / HR) ────────────────────────────────────────
// Shows pending leave requests inline with one-click redirect to leave page
function LeaveRequestsPanel({
  router, role,
}: { router: ReturnType<typeof useRouter>; role: string }) {
  const [leaves,  setLeaves]  = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const year = new Date().getFullYear();
    apiClient.get(`/api/leaves?year=${year}`)
      .then(res => setLeaves(Array.isArray(res.data) ? res.data : []))
      .catch(() => setLeaves([]))
      .finally(() => setLoading(false));
  }, []);

  const pending  = leaves.filter(l => (l.status || "PENDING") === "PENDING");
  const approved = leaves.filter(l => l.status === "APPROVED").length;
  const rejected = leaves.filter(l => l.status === "REJECTED").length;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
            <FontAwesomeIcon icon={faLeaf} className="text-amber-500 text-xs" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-none">Leave Requests</h3>
            {pending.length > 0 && (
              <span className="text-[10px] text-amber-600 font-semibold">{pending.length} pending approval</span>
            )}
          </div>
        </div>
        <motion.button whileTap={{ scale: 0.95 }}
          onClick={() => router.push("/hrSystem/leave")}
          className="flex items-center gap-1.5 h-7 px-3 bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-bold rounded-lg transition">
          Manage All <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
        </motion.button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-0 border-b border-slate-100">
        {[
          { label: "Pending",  value: pending.length,   color: "bg-amber-50  text-amber-700"   },
          { label: "Approved", value: approved,          color: "bg-emerald-50 text-emerald-700" },
          { label: "Rejected", value: rejected,          color: "bg-red-50    text-red-700"      },
        ].map((s, i) => (
          <div key={s.label} className={`${s.color} p-3 text-center ${i < 2 ? "border-r border-white/60" : ""}`}>
            <p className="text-xl font-black">{s.value}</p>
            <p className="text-[10px] font-semibold opacity-70">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Pending list — click row → go to leave page */}
      <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
        {loading ? (
          <div className="py-8 flex justify-center">
            <div className="w-6 h-6 rounded-full border-4 border-amber-200 border-t-amber-500 animate-spin" />
          </div>
        ) : pending.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">No pending leave requests 🎉</div>
        ) : pending.map((l, i) => (
          <div key={l._id}
            className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer group"
            onClick={() => router.push("/hrSystem/leave")}>
            {/* Avatar */}
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="text-white text-[10px] font-bold">
                {l.employee?.name?.[0]?.toUpperCase() || "?"}
              </span>
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">{l.employee?.name}</p>
              <p className="text-[10px] text-slate-400">
                {l.month?.month} {l.month?.year} · {totalLeaveDays(l)} day(s)
                {l.remark ? ` · "${l.remark}"` : ""}
              </p>
            </div>
            {/* Badge + arrow */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <LeaveBadge status={l.status} />
              <FontAwesomeIcon icon={faArrowRight}
                className="text-slate-300 text-[10px] group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
        ))}
      </div>

      {/* Footer CTA */}
      <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
        <button onClick={() => router.push("/hrSystem/leave")}
          className="w-full text-center text-[11px] text-indigo-500 font-semibold hover:text-indigo-700 transition flex items-center justify-center gap-1.5">
          Open Full Leave Management Page <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
        </button>
      </div>
    </div>
  );
}

// ─── TODO WIDGET ──────────────────────────────────────────────────────────────
function TodoWidget({ employeeId }: { employeeId: string }) {
  const [todos,    setTodos]    = useState<TodoItem[]>([]);
  const [input,    setInput]    = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [loading,  setLoading]  = useState(false);

  useEffect(() => { if (employeeId) fetchTodos(); }, [employeeId]);

  const fetchTodos = async () => {
    try { const res = await apiClient.get(`/api/todos?employeeId=${employeeId}`); setTodos(res.data || []); } catch {}
  };
  const addTodo = async () => {
    if (!input.trim()) return; setLoading(true);
    try {
      const res = await apiClient.post("/api/todos", { employeeId, text: input.trim(), priority, done: false, createdAt: new Date().toISOString() });
      setTodos(prev => [res.data, ...prev]); setInput("");
    } catch {} finally { setLoading(false); }
  };
  const toggleTodo = async (todo: TodoItem) => {
    try { await apiClient.put(`/api/todos?id=${todo._id}`, { ...todo, done: !todo.done }); setTodos(prev => prev.map(t => t._id === todo._id ? { ...t, done: !t.done } : t)); } catch {}
  };
  const deleteTodo = async (id?: string) => {
    if (!id) return;
    try { await apiClient.delete(`/api/todos?id=${id}`); setTodos(prev => prev.filter(t => t._id !== id)); } catch {}
  };

  const prioColor: Record<string, string> = {
    high:   "text-red-500 bg-red-50 border-red-200",
    medium: "text-amber-500 bg-amber-50 border-amber-200",
    low:    "text-emerald-500 bg-emerald-50 border-emerald-200",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
          <FontAwesomeIcon icon={faListCheck} className="text-indigo-500 text-xs" />
        </div>
        <h3 className="font-bold text-slate-800 text-sm">My To-Do</h3>
        <span className="ml-auto text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
          {todos.filter(t => !t.done).length} pending
        </span>
      </div>

      {/* Add input */}
      <div className="px-3 py-2 border-b border-slate-50 space-y-1.5">
        <div className="flex gap-1.5">
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addTodo()}
            placeholder="Add a task..." className="flex-1 text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
          <motion.button whileTap={{ scale: 0.95 }} onClick={addTodo} disabled={loading || !input.trim()}
            className="w-8 h-8 bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-200 text-white rounded-lg flex items-center justify-center transition shrink-0">
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
          </motion.button>
        </div>
        <div className="flex gap-1">
          {(["low","medium","high"] as const).map(p => (
            <button key={p} onClick={() => setPriority(p)}
              className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold capitalize transition ${priority === p ? prioColor[p] : "text-slate-400 bg-slate-50 border-slate-200"}`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
        {todos.length === 0 ? (
          <p className="text-center text-slate-400 text-xs py-6">No tasks yet. Add one!</p>
        ) : todos.map(todo => (
          <div key={todo._id} className={`flex items-start gap-2 px-3 py-2 group transition-colors ${todo.done ? "opacity-50" : ""}`}>
            <button onClick={() => toggleTodo(todo)}
              className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${todo.done ? "bg-emerald-500 border-emerald-500" : "border-slate-300 hover:border-indigo-400"}`}>
              {todo.done && <FontAwesomeIcon icon={faCheck} className="text-white text-[8px]" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={`text-xs text-slate-700 leading-snug ${todo.done ? "line-through text-slate-400" : ""}`}>{todo.text}</p>
              <div className="flex items-center gap-1 mt-0.5">
                {todo.priority && <span className={`text-[9px] px-1.5 py-0 rounded-full border font-semibold capitalize ${prioColor[todo.priority]}`}>{todo.priority}</span>}
                <span className="text-[9px] text-slate-300">{fmtDate(todo.createdAt)}</span>
              </div>
            </div>
            <button onClick={() => deleteTodo(todo._id)}
              className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-lg bg-red-50 text-red-400 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
              <FontAwesomeIcon icon={faTrash} className="text-[8px]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── REMINDERS WIDGET ────────────────────────────────────────────────────────
function RemindersWidget({ employeeId }: { employeeId: string }) {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (employeeId) fetchReminders(); }, [employeeId]);

  const fetchReminders = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/reminders/get?employeeId=${employeeId}`);
      setReminders(res.data?.reminders || []);
    } catch {} finally { setLoading(false); }
  };

  const deleteReminder = async (id: string) => {
    try { await apiClient.delete(`/api/reminders?id=${id}`); setReminders(prev => prev.filter(r => r._id !== id)); } catch {}
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-rose-50 flex items-center justify-center">
          <FontAwesomeIcon icon={faClock} className="text-rose-500 text-xs" />
        </div>
        <h3 className="font-bold text-slate-800 text-sm">Call Reminders</h3>
        <span className="ml-auto text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
          {reminders.length} scheduled
        </span>
      </div>

      <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
        {loading ? (
           <div className="py-8 flex justify-center"><div className="w-6 h-6 rounded-full border-4 border-rose-200 border-t-rose-500 animate-spin" /></div>
        ) : reminders.length === 0 ? (
          <p className="text-center text-slate-400 text-xs py-6">No active reminders.</p>
        ) : reminders.map(rem => (
          <div key={rem._id} className="flex items-start justify-between px-3 py-2.5 group hover:bg-slate-50 transition-colors">
            <div className="flex-1 min-w-0 pr-2">
              <p className="text-xs font-semibold text-slate-700 truncate">{rem.message}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] text-slate-400 font-medium">
                  {new Date(rem.time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold border ${rem.notified ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>
                  {rem.notified ? 'Notified' : 'Pending'}
                </span>
              </div>
            </div>
            <button onClick={() => deleteReminder(rem._id)}
              className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg bg-red-50 text-red-400 hover:bg-red-500 hover:text-white flex items-center justify-center transition">
              <FontAwesomeIcon icon={faTrash} className="text-[10px]" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── QUICK CALL WIDGET ────────────────────────────────────────────────────────
function QuickCallWidget({ employeeId }: { employeeId: string }) {
  const [contacts,      setContacts]      = useState<QuickCallContact[]>([]);
  const [loading,       setLoading]       = useState(false);
  const [statusFilter,  setStatusFilter]  = useState("INTERESTED");
  const [searchQ,       setSearchQ]       = useState("");
  const [hasDbs,        setHasDbs]        = useState<boolean | null>(null); // null = checking

  useEffect(() => { if (employeeId) checkDbs(); }, [employeeId]);
  useEffect(() => { if (hasDbs && employeeId) fetchQuickContacts(); }, [statusFilter, employeeId, hasDbs]);

  const checkDbs = async () => {
    try {
      // Try fetching leads — if any exist for this employee, show the widget
      const res = await apiClient.get(`/api/database/student-database?employeeId=${employeeId}&status=INTERESTED&limit=1`);
      const count = res.data?.totalCount ?? res.data?.students?.length ?? 0;
      setHasDbs(count > 0);
    } catch { setHasDbs(false); }
  };

  const fetchQuickContacts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(
        `/api/database/student-database?employeeId=${employeeId}&status=${statusFilter}&limit=50`
      );
      setContacts(res.data?.students || []);
    } catch { setContacts([]); }
    finally { setLoading(false); }
  };

  const handleCall = async (contact: QuickCallContact, num: string) => {
    window.open(`tel:${num}`);
    const ist = new Date(Date.now() + 5.5 * 3600000);
    try {
      await apiClient.put(`/api/database/student-database?id=${contact._id}`, {
        callHistory: [{ number: num, timestamp: ist.toISOString() }, ...(contact.callHistory || [])],
        calledAt:    [ist.toISOString(), ...(contact.calledAt || [])],
      });
    } catch {}
  };

  // Still checking
  if (hasDbs === null) return (
    <div className="py-6 flex justify-center">
      <div className="w-6 h-6 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" />
    </div>
  );

  // No DB assigned — hide widget
  if (!hasDbs) return null;

  const statusColors: Record<string, string> = {
    "INTERESTED": "text-emerald-600 bg-emerald-50 border-emerald-200",
    "CONVERTED":  "text-teal-600 bg-teal-50 border-teal-200",
    "FOLLOW UP":  "text-amber-600 bg-amber-50 border-amber-200",
    "NEXT YEAR":  "text-purple-600 bg-purple-50 border-purple-200",
    "DNP":        "text-red-600 bg-red-50 border-red-200",
  };
  const filtered = contacts.filter(c =>
    !searchQ || c.name?.toLowerCase().includes(searchQ.toLowerCase()) || extractPhone(c).includes(searchQ)
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-green-50 flex items-center justify-center">
          <FontAwesomeIcon icon={faPhone} className="text-green-500 text-xs" />
        </div>
        <div>
          <h3 className="font-bold text-slate-800 text-sm">Quick Call Centre</h3>
          <p className="text-[10px] text-slate-400">Leads from your assigned databases</p>
        </div>
        <span className="ml-auto text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">{filtered.length} leads</span>
      </div>

      {/* Status pills */}
      <div className="px-3 pt-2 pb-1.5 flex gap-1 overflow-x-auto scrollbar-none border-b border-slate-50">
        {QUICK_CALL_STATUSES.map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`text-[10px] px-2.5 py-1 rounded-full border font-bold whitespace-nowrap transition ${statusFilter === s ? statusColors[s] : "text-slate-400 bg-slate-50 border-slate-200"}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="px-3 py-2 border-b border-slate-50">
        <div className="relative">
          <FontAwesomeIcon icon={faSearch} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[10px]" />
          <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search name or number…"
            className="w-full pl-7 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-300 transition" />
        </div>
      </div>

      {/* Contacts */}
      <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
        {loading ? (
          <div className="py-8 flex justify-center"><div className="w-6 h-6 rounded-full border-4 border-green-200 border-t-green-500 animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState message={`No ${statusFilter} leads found`} />
        ) : filtered.map(c => {
          const phones: string[] = [];
          if (c.phoneNumbers?.length) c.phoneNumbers.forEach(p => phones.push(p.number));
          if (c.phoneNumber && !phones.length) phones.push(String(c.phoneNumber));
          return (
            <div key={c._id} className="px-3 py-2.5 flex items-center gap-2 hover:bg-slate-50 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shrink-0 shadow-sm">
                <span className="text-white text-[10px] font-bold">{c.name?.[0]?.toUpperCase() || "?"}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{c.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{c.course || c.databaseName || "—"}</p>
              </div>
              <div className="flex flex-col gap-1 items-end shrink-0">
                {phones.slice(0, 2).map((num, pi) => (
                  <button key={pi} onClick={() => handleCall(c, num)}
                    className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-green-700 hover:bg-green-600 hover:text-white transition font-semibold">
                    <FontAwesomeIcon icon={faPhone} className="text-[8px]" />
                    {num}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── LEAD OVERVIEW WIDGET ─────────────────────────────────────────────────────
// isAdmin=true → all leads; isAdmin=false → employee's own assigned leads
function LeadOverviewWidget({
  employeeId, isAdmin, router,
}: { employeeId?: string; isAdmin: boolean; router: ReturnType<typeof useRouter> }) {
  const [data,      setData]      = useState<any>(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(false);
  const [timeframe, setTimeframe] = useState<"all" | "today">("all");

  const fetchData = useCallback(async (tf: "all" | "today") => {
    setLoading(true);
    setError(false);
    try {
      // Use the fast aggregation endpoint — returns totalStatusCount without loading all docs
      let url = `/api/database/student-database?page=1&limit=1&status=ALL`;
      if (!isAdmin && employeeId) url += `&employeeId=${employeeId}`;
      if (tf === "today") {
        const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
        url += `&createdDate=${today}`;
      }
      const res = await apiClient.get(url);
      setData(res.data);
    } catch (e) {
      console.error("LeadOverviewWidget fetch failed:", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, employeeId]);

  useEffect(() => { fetchData(timeframe); }, [fetchData, timeframe]);

  const total       = data?.totalCount        ?? 0;
  const statuses    = data?.totalStatusCount  ?? {};
  const converted     = statuses["CONVERTED"]     ?? 0;
  const interested    = statuses["INTERESTED"]    ?? 0;
  const followUp      = statuses["FOLLOW UP"]     ?? 0;
  const notInterested = statuses["NOT INTERESTED"]?? 0;
  const dnp           = statuses["DNP"]           ?? 0;
  const nextYear      = statuses["NEXT YEAR"]     ?? 0;
  const calledCount   = statuses["TOTAL CALLS"]   ?? 0;
  const switchOff     = statuses["SWITCH OFF"]    ?? 0;
  const paymentMode   = statuses["PAYMENT MODE"]  ?? 0;

  const kpis = [
    { label: isAdmin ? "Total Leads" : "My Leads", value: total,       icon: faDatabase,          grad: "from-indigo-500 to-violet-600",  text: "text-indigo-600"  },
    { label: "Converted",   value: converted,    icon: faCheckCircle,    grad: "from-emerald-400 to-green-600",  text: "text-emerald-600" },
    { label: "Total Calls", value: calledCount,  icon: faPhone,          grad: "from-blue-500 to-cyan-600",      text: "text-blue-600"    },
    { label: "Interested",  value: interested,   icon: faHandshake,      grad: "from-teal-400 to-emerald-500",   text: "text-teal-600"    },
    { label: "Follow Up",   value: followUp,     icon: faClockRotateLeft,grad: "from-amber-500 to-orange-500",   text: "text-amber-600"   },
    { label: "DNP",         value: dnp,          icon: faCircleExclamation, grad: "from-rose-500 to-red-600",   text: "text-rose-600"    },
  ];

  const statusRows = [
    { label: "Converted",      value: converted,    color: "bg-emerald-500" },
    { label: "Payment Mode",   value: paymentMode,  color: "bg-teal-500"    },
    { label: "Interested",     value: interested,   color: "bg-blue-500"    },
    { label: "Follow Up",      value: followUp,     color: "bg-amber-500"   },
    { label: "Not Interested", value: notInterested,color: "bg-red-400"     },
    { label: "DNP",            value: dnp,          color: "bg-rose-600"    },
    { label: "Next Year",      value: nextYear,     color: "bg-purple-500"  },
    { label: "Switch Off",     value: switchOff,    color: "bg-blue-300"    },
  ].filter(s => s.value > 0);

  const convRate = total > 0 ? Math.round(((converted + paymentMode) / total) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
            <FontAwesomeIcon icon={faDatabase} className="text-indigo-500 text-xs" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-none">
              {isAdmin ? "All Leads Overview" : "My Leads Overview"}
            </h3>
            <p className="text-[10px] text-slate-400">
              {isAdmin ? "Across all employees · live stats" : "Your assigned leads · live stats"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Today / All toggle */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
            {(["all", "today"] as const).map(tf => (
              <button key={tf} onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all ${
                  timeframe === tf
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}>
                {tf === "all" ? "All Leads" : "Today"}
              </button>
            ))}
          </div>

          <button
            onClick={() => router.push("/leadSystem/database")}
            className="flex items-center gap-1.5 h-7 px-3 bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-bold rounded-lg transition"
          >
            View DB <FontAwesomeIcon icon={faArrowRight} className="text-[9px]" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 flex flex-col items-center gap-2">
          <div className="w-7 h-7 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" />
          <p className="text-[10px] text-slate-400">Loading stats…</p>
        </div>
      ) : error ? (
        <div className="py-8 flex flex-col items-center gap-2 text-center px-4">
          <FontAwesomeIcon icon={faCircleExclamation} className="text-red-400 text-lg" />
          <p className="text-xs text-slate-500">Failed to load data.</p>
          <button onClick={() => fetchData(timeframe)}
            className="text-[11px] text-indigo-500 font-semibold hover:underline">
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI grid */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-0 border-b border-slate-100">
            {kpis.map((k, i) => (
              <div key={k.label} className={`p-3 text-center ${i < kpis.length - 1 ? "border-r border-slate-100" : ""}`}>
                <div className={`w-7 h-7 mx-auto mb-1.5 rounded-xl bg-gradient-to-br ${k.grad} flex items-center justify-center shadow-sm`}>
                  <FontAwesomeIcon icon={k.icon} className="text-white text-[10px]" />
                </div>
                <p className="text-base sm:text-lg font-black text-slate-800">{k.value.toLocaleString()}</p>
                <p className={`text-[9px] font-semibold uppercase tracking-wide ${k.text}`}>{k.label}</p>
              </div>
            ))}
          </div>

          {/* Status breakdown */}
          {statusRows.length > 0 ? (
            <div className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Status Breakdown</p>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                  {convRate}% conversion
                </span>
              </div>
              {statusRows.map(s => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${s.color} flex-shrink-0`} />
                  <span className="text-[11px] text-slate-500 flex-1">{s.label}</span>
                  <span className="text-[11px] font-bold text-slate-800">{s.value.toLocaleString()}</span>
                  <div className="w-24 bg-slate-100 rounded-full h-1 overflow-hidden">
                    <div className={`h-1 rounded-full ${s.color}`}
                      style={{ width: total > 0 ? `${Math.round((s.value / total) * 100)}%` : "0%" }} />
                  </div>
                  <span className="text-[9px] text-slate-400 w-7 text-right">
                    {total > 0 ? Math.round((s.value / total) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-slate-400 text-xs">
              No leads found{timeframe === "today" ? " for today" : ""}.
            </div>
          )}
        </>
      )}
    </div>
  );
}
// ═════════════════════════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ═════════════════════════════════════════════════════════════════════════════
function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  // Revenue
  const [invoices, setInvoices] = useState<any[]>([]);

  // Progress — all employees shown by default, filter optional
  const [employees,        setEmployees]        = useState<{ label: string; value: string }[]>([]);
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("admin-progress-emp", "");
  const [tasks,            setTasks]            = useState<any[]>([]);
  const [serverStats,      setServerStats]      = useState<any>(null);
  const [searchQuery,      setSearchQuery]      = usePersistentState("admin-progress-search", "");
  const [startDate,        setStartDate]        = usePersistentState("admin-progress-start", "");
  const [endDate,          setEndDate]          = usePersistentState("admin-progress-end", "");
  const { currentPage, changePage }             = usePersistentPage(1);
  const [pageLimit,        setPageLimit]        = useState(10);
  const [totalPages,       setTotalPages]       = useState(1);
  const [totalTasks,       setTotalTasks]       = useState(0);
  const [activeStatFilter, setActiveStatFilter] = useState<string | null>(null);
  const taskHistoryRef = useRef<HTMLDivElement>(null);
  const overallStatsRef = useRef<any>(null);
  // Pending leave count for badge
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);

  useEffect(() => {
  if (activeTab !== "overview" && activeTab !== "employee-progress") return;

  const t = setTimeout(() => {
    fetchTasks(
      activeTab === "employee-progress" ? currentPage : 1, 
      searchQuery, 
      selectedEmployee || undefined, 
      startDate, 
      endDate, 
      activeStatFilter
    );
  }, 150); // small delay to avoid race with tab switch

  return () => clearTimeout(t);
}, [
  activeTab, 
  currentPage, 
  pageLimit, 
  searchQuery, 
  selectedEmployee, 
  startDate, 
  endDate, 
  activeStatFilter
]);

  useEffect(() => {
    apiClient.get("/api/employees").then(res => {
      setEmployees((res.data || []).map((e: any) => ({
        label: e.basicField?.name || e.basicField?.email || "Unknown",
        value: e._id,
      })).filter(Boolean));
    }).catch(() => {});

    // Fetch pending leave count for badge
    const year = new Date().getFullYear();
    apiClient.get(`/api/leaves?year=${year}`)
      .then(res => {
        const all = Array.isArray(res.data) ? res.data : [];
        setPendingLeaveCount(all.filter((l: any) => (l.status || "PENDING") === "PENDING").length);
      }).catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === "revenue") {
      setLoading(true);
      axios.get("/api/invoice?pagination=manual")
        .then(res => setInvoices(res.data?.invoices || []))
        .catch(() => setError("Failed to load invoices."))
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  // Progress tab: fetch all tasks by default (no employee filter required)
  useEffect(() => {
    if (activeTab !== "employee-progress") return;
    const t = setTimeout(() => {
      fetchTasks(currentPage, searchQuery, selectedEmployee || undefined, startDate, endDate, activeStatFilter);
    }, 300);
    return () => clearTimeout(t);
  }, [activeTab, currentPage, pageLimit, searchQuery, selectedEmployee, startDate, endDate, activeStatFilter]);

  async function fetchTasks(
    page = 1, search = "", empId?: string,
    start?: string, end?: string, statFilter?: string | null,
  ) {
    setLoading(true); setError(null);
    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search)  url += `&search=${encodeURIComponent(search)}`;
    if (empId)   url += `&employeeId=${empId}`;
    if (start)   url += `&startDate=${start}`;
    if (end)     url += `&endDate=${end}`;
    if (statFilter === "completed")  url += `&status=DONE`;
    else if (statFilter === "inProgress") url += `&status=PROGRESS`;
    else if (statFilter === "pending")    url += `&status=PENDING`;
    else if (statFilter === "overdue")    url += `&status=OVERDUE`;
    else if (statFilter === "delayed")    url += `&status=BLOCKED`;
    try {
      const resp = await apiClient.get(url);
      let ft = resp.data?.tasks || [];
      if (statFilter === "reopened") ft = ft.filter((t: any) => !!t.reopenedAt);
      setTasks(ft);
      setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0);
      setServerStats(resp.data?.stats || null);
    } catch { setError("Failed to load tasks."); }
    finally { setLoading(false); }
  }

// ─── STATS (Always shows original full counts) ─────────────────────────────
const stats = useMemo(() => {
  if (serverStats && !activeStatFilter) {
    return {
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
  }

  // When filter is active → use last saved overall stats
  return overallStatsRef.current || {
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
}, [serverStats, activeStatFilter, totalTasks]);

// Save the full (unfiltered) stats for later use when filter is applied
useEffect(() => {
  if (serverStats && !activeStatFilter) {
    overallStatsRef.current = {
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
  }
}, [serverStats, activeStatFilter]);

  const statValues: Record<string, number | string> = {
    total: stats.total, completed: stats.completed, inProgress: stats.inProgress,
    pending: stats.pending, delayed: `${stats.delayedPercentage}%`, reopened: stats.reopenedCount,
  };
  const completionRate = overallStatsRef.current?.total > 0 
  ? Math.round((overallStatsRef.current.completed / overallStatsRef.current.total) * 100) 
  : (stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0);

  const barChartData = useMemo(() => {
    const entries = Object.entries(stats.monthlyCompleted || {}).sort((a, b) => a[0].localeCompare(b[0]));
    return {
      labels: entries.map(([key]) => {
        const [y, m] = key.split("-");
        return new Date(Number(y), Number(m) - 1, 1).toLocaleString("default", { month: "short", year: "2-digit" });
      }),
      datasets: [{
        label: "Completed", data: entries.map(([, v]) => v),
        backgroundColor: "rgba(99,102,241,0.75)", borderColor: "rgba(99,102,241,1)",
        borderWidth: 0, borderRadius: 8, borderSkipped: false,
      }],
    };
  }, [stats.monthlyCompleted]);

  const pieChartData = {
    labels: ["Completed", "Pending", "In Progress", "Overdue"],
    datasets: [{ data: [stats.completed, stats.pending, stats.inProgress, stats.overdue], backgroundColor: ["#10b981","#f59e0b","#6366f1","#ef4444"], borderWidth: 0, hoverOffset: 8 }],
  };

  const taskColumns = [
    { header: "Task Name",      accessor: "name",               type: "text"          },
    { header: "Status",         accessor: "status",             type: "status"        },
    { header: "Priority",       accessor: "priority",           type: "priority"      },
    { header: "Assigned Date",  accessor: "employee.assignedAt",type: "date"          },
    { header: "Completed Date", accessor: "statusUpdatedAt",    type: "date"          },
    { header: "Due Date",       accessor: "dueDate",            type: "date"          },
    { header: "Reopen Reason",  accessor: "reopenReason",       type: "change-reason" },
  ];

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tasks), "Tasks");
    XLSX.writeFile(wb, `Progress_${selectedEmployee || "all"}_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const tabs: { key: AdminTab; label: string; icon: any; badge?: number }[] = [
    { key: "overview",          label: "Overview",     icon: faChartLine     },
    { key: "revenue",           label: "Revenue",      icon: faMoneyBillWave },
    { key: "employee-progress", label: "Progress",     icon: faTasks         },
    { key: "leave-requests",    label: "Leave",        icon: faLeaf,         badge: pendingLeaveCount },
  ];

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">
      {/* ── Header ── */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm sticky top-0 z-20">
        <div className="px-3 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-200">
              <FontAwesomeIcon icon={faShieldAlt} className="text-white text-xs sm:text-sm" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold text-slate-800 leading-none">Admin Dashboard</h1>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">Full Access · Analytics Hub</p>
            </div>
          </div>
          <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-0.5 overflow-x-auto max-w-[calc(100vw-120px)] sm:max-w-none scrollbar-none">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === t.key ? "bg-white text-indigo-600 shadow-md shadow-slate-200" : "text-slate-500 hover:text-slate-700"}`}>
                <FontAwesomeIcon icon={t.icon} className={`text-[10px] ${activeTab === t.key ? "text-indigo-500" : "text-slate-400"}`} />
                <span className="hidden sm:inline">{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[8px] font-bold flex items-center justify-center">{t.badge}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="px-3 sm:px-6 lg:px-10 py-4 sm:py-6 pb-16">
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 flex items-center gap-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs sm:text-sm">
              <FontAwesomeIcon icon={faExclamationTriangle} /> {error}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">

          {/* ══ OVERVIEW ══ */}
          {activeTab === "overview" && (
            <motion.div key="admin-overview" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4 sm:space-y-5">
              {/* Welcome banner */}
              <div className="bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
                <div className="absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-white/5" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-indigo-200 text-xs sm:text-sm font-medium mb-1">Welcome back 👋</p>
                    <h2 className="text-xl sm:text-3xl font-black mb-1">Admin Overview</h2>
                    <p className="text-indigo-200 text-xs sm:text-sm">{new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
                  </div>
                  {pendingLeaveCount > 0 && (
                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave")}
                      className="flex items-center gap-2 bg-white/15 hover:bg-white/25 px-4 py-2.5 rounded-2xl text-sm font-semibold border border-white/20 transition self-start sm:self-auto">
                      <FontAwesomeIcon icon={faLeaf} className="text-emerald-300 text-xs" />
                      {pendingLeaveCount} leave{pendingLeaveCount !== 1 ? "s" : ""} pending
                      <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                    </motion.button>
                  )}
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
                {[
                  { label: "Employees",    value: employees.length,           icon: faUsers,              gradient: "from-indigo-500 to-violet-600", text: "text-indigo-600"  },
                  { label: "Open Tasks",   value: stats.pending+stats.inProgress, icon: faTasks,          gradient: "from-blue-500 to-cyan-600",     text: "text-blue-600"    },
                  { label: "Completed",    value: stats.completed,            icon: faCheckCircle,        gradient: "from-emerald-400 to-green-600", text: "text-emerald-600" },
                  { label: "Delayed",      value: stats.delayedTasks,         icon: faExclamationTriangle,gradient: "from-red-500 to-rose-600",      text: "text-red-600"     },
                  { label: "Pending Leave",value: pendingLeaveCount,          icon: faLeaf,               gradient: "from-amber-500 to-orange-500",  text: "text-amber-600"   },
                  { label: "Completion",   value: `${completionRate}%`,       icon: faArrowTrendUp,       gradient: "from-violet-500 to-purple-600", text: "text-violet-600"  },
                ].map((k, i) => (
                  <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 flex flex-col gap-1.5 sm:gap-2">
                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${k.gradient} flex items-center justify-center shadow-md`}>
                      <FontAwesomeIcon icon={k.icon} className="text-white text-xs" />
                    </div>
                    <p className="text-xl sm:text-2xl font-black text-slate-800">
                      {typeof k.value === "string" ? k.value : <AnimatedNumber value={k.value} />}
                    </p>
                    <p className={`text-[10px] font-semibold uppercase tracking-wide ${k.text}`}>{k.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Lead Overview – all leads for admin */}
              <LeadOverviewWidget isAdmin={true} router={router} />

              {/* Leave quick panel (redirect on click) */}
              <LeaveRequestsPanel router={router} role="ADMIN" />

              {/* Quick progress link */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                  <FontAwesomeIcon icon={faTasks} className="text-indigo-500 text-sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-800 text-sm">Employee Progress</h3>
                  <p className="text-[11px] text-slate-400">View all task completions and statuses</p>
                </div>
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => setActiveTab("employee-progress")}
                  className="px-4 py-2 bg-indigo-500 text-white text-xs font-bold rounded-xl shrink-0 transition hover:bg-indigo-600 flex items-center gap-1.5">
                  View <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ══ REVENUE ══ */}
          {activeTab === "revenue" && (
            <motion.div key="admin-revenue" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <SectionHeader icon={faMoneyBillWave} iconColor="text-emerald-500" iconBg="bg-emerald-50" title="Revenue Overview" subtitle="Invoice payments and financial summary" />
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-100 border border-white p-4 sm:p-8">
                {loading ? <SkeletonChart /> : invoices.length === 0 ? <EmptyState message="No invoice data found" /> : <PaidAmountChart invoices={invoices} />}
              </div>
            </motion.div>
          )}

          {/* ══ EMPLOYEE PROGRESS ══ */}
          {activeTab === "employee-progress" && (
            <motion.div key="admin-progress" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <SectionHeader icon={faTasks} iconColor="text-indigo-500" iconBg="bg-indigo-50" title="Employee Progress" subtitle="All employees — filter by name, date, or status" />

              {/* Filter bar */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="relative h-10 flex-1 min-w-[120px]">
                    <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                    <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
                      placeholder="Search tasks…" className="h-full w-full pl-9 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                    {searchQuery && <button onClick={() => { setSearchQuery(""); changePage(1); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"><FontAwesomeIcon icon={faTimes} className="text-[10px]" /></button>}
                  </div>

                  {/* Employee filter — optional */}
                  <div className="h-10 w-40 sm:w-48 flex-shrink-0">
                    {employees.length > 0 ? (
                      <div className="h-full [&>*]:h-full [&>*]:min-h-0">
                        <SearchableSelect options={employees} value={selectedEmployee}
                          onChange={(val: string) => { setSelectedEmployee(val || ""); changePage(1); }}
                          placeholder="All Employees"
                          //@ts-ignore
                          isClearable />
                      </div>
                    ) : (
                      <div className="h-full flex items-center px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 text-xs">Loading…</div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <DateInput value={startDate} onChange={v => { setStartDate(v); changePage(1); }} />
                    <span className="text-slate-300 text-xs">→</span>
                    <DateInput value={endDate}   onChange={v => { setEndDate(v);   changePage(1); }} />
                  </div>

                  {(searchQuery || startDate || endDate || selectedEmployee || activeStatFilter) && (
                    <motion.button whileTap={{ scale: 0.95 }}
                      onClick={() => { setSearchQuery(""); setSelectedEmployee(""); setStartDate(""); setEndDate(""); setActiveStatFilter(null); changePage(1); }}
                      className="h-10 px-3 text-xs font-medium text-red-500 border border-red-200 bg-red-50 rounded-xl flex items-center gap-1.5 flex-shrink-0">
                      <FontAwesomeIcon icon={faTimes} className="text-[10px]" /> Clear
                    </motion.button>
                  )}

                  <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={exportToExcel}
                    className="h-10 ml-auto bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-4 rounded-xl font-semibold flex items-center gap-1.5 shadow-lg shadow-indigo-200 text-xs flex-shrink-0">
                    <FontAwesomeIcon icon={faDownload} /> Export
                  </motion.button>
                </div>
              </div>

              {/* Stat cards + charts — always visible, not gated */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 rounded-2xl sm:rounded-3xl p-5 text-white shadow-xl shadow-indigo-300 flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10" />
                  <div className="relative z-10">
                    <p className="text-indigo-100 text-xs mb-2">
                      Completion Rate {selectedEmployee ? "· Selected Employee" : "· All Employees"}
                    </p>
                    <div className="text-5xl font-black">{completionRate}<span className="text-2xl text-indigo-200">%</span></div>
                    <div className="mt-2 w-full bg-white/20 rounded-full h-1.5">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${completionRate}%` }} transition={{ duration: 1 }} className="h-1.5 rounded-full bg-white" />
                    </div>
                    <p className="text-indigo-200 text-[10px] mt-1.5">{stats.completed} of {stats.total} done</p>
                  </div>
                  <p className="text-white/60 text-[10px] mt-3 relative z-10">Avg: <span className="text-white font-semibold">{stats.avgCompletionTime} days</span></p>
                </motion.div>
                <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {STAT_CONFIG.map((cfg, i) => (
                    <StatCard key={cfg.key} config={cfg} value={statValues[cfg.key]} activeFilter={activeStatFilter}
                      onClick={k => { setActiveStatFilter(activeStatFilter === k ? null : k); changePage(1); setTimeout(() => taskHistoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); }}
                      delay={i * 0.06} />
                  ))}
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-5">
                  <h3 className="font-bold text-slate-800 text-sm mb-4">Monthly Completions</h3>
                  <div className="h-52">
                    <Bar data={barChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#94a3b8", font: { size: 10 } } }, y: { grid: { color: "#f1f5f9" }, border: { display: false }, ticks: { color: "#94a3b8", font: { size: 10 } } } } }} />
                  </div>
                </div>
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sm:p-5">
                  <h3 className="font-bold text-slate-800 text-sm mb-4">Status Split</h3>
                  <div className="h-40">
                    <Pie data={pieChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { padding: 10, font: { size: 10 }, color: "#475569", boxWidth: 8, boxHeight: 8 } } } }} />
                  </div>
                </div>
              </div>

              {/* Task table */}
              <div ref={taskHistoryRef} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden scroll-mt-4">
                <div className="px-4 py-3 flex items-center gap-2 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-sm">
                    {activeStatFilter ? STAT_LABEL_MAP[activeStatFilter] : "All Tasks"}
                    {selectedEmployee ? " · Filtered" : ""}
                  </h3>
                  <span className="ml-auto text-[10px] text-slate-400">{totalTasks} tasks</span>
                </div>
                {loading ? (
                  <div className="p-12 flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" /></div>
                ) : tasks.length === 0 ? (
                  <EmptyState message="No tasks found" />
                ) : (
                  <>
                    <Table data={tasks} //@ts-ignore
                      columns={taskColumns} itemsPerPage={pageLimit} pagination="manual" db={currentPage - 1} />
                    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={changePage}
                        onPageLimitChange={limit => { setPageLimit(limit); changePage(1); }} pageLimit={pageLimit} />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* ══ LEAVE REQUESTS TAB — redirect to leave page ══ */}
          {activeTab === "leave-requests" && (
            <motion.div key="admin-leave" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <SectionHeader icon={faLeaf} iconColor="text-amber-500" iconBg="bg-amber-50" title="Leave Requests" subtitle="Review all employee leave applications" />
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => router.push("/hrSystem/leave")}
                  className="h-9 px-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-emerald-200 transition">
                  <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px]" /> Open Leave Management
                </motion.button>
              </div>

              {/* The inline panel with pending list + redirect */}
              <LeaveRequestsPanel router={router} role="ADMIN" />

              {/* Additional redirect CTA */}
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center flex-shrink-0">
                    <FontAwesomeIcon icon={faLeaf} className="text-emerald-500 text-lg" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Full Leave Management</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Approve, reject, filter by employee/month/status, view history and manage all leave records from the dedicated page.</p>
                  </div>
                </div>
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => router.push("/hrSystem/leave")}
                  className="ml-auto flex-shrink-0 h-10 px-6 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold rounded-xl transition flex items-center gap-2">
                  Go to Leave Page <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                </motion.button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// HR DASHBOARD
// ═════════════════════════════════════════════════════════════════════════════
function HRDashboard() {
  const { employeeId } = useEmployeeContext();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<HRTab>("overview");
  const [loading,   setLoading]   = useState(false);

  const [employees,        setEmployees]        = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [tasks,            setTasks]            = useState<any[]>([]);
  const [serverStats,      setServerStats]      = useState<any>(null);
  const [searchQuery,      setSearchQuery]      = useState("");
  const { currentPage, changePage }             = usePersistentPage(1);
  const [pageLimit]                             = useState(10);
  const [totalPages,       setTotalPages]       = useState(1);
  const [totalTasks,       setTotalTasks]       = useState(0);
  const [activeStatFilter, setActiveStatFilter] = useState<string | null>(null);
  const taskHistoryRef = useRef<HTMLDivElement>(null);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const overallStatsRef = useRef<any>(null);

  useEffect(() => {
    apiClient.get("/api/employees?status=ACTIVE").then(res => setEmployees(res.data || [])).catch(() => {});
    // Fetch pending leave count
    const year = new Date().getFullYear();
    apiClient.get(`/api/leaves?year=${year}`)
      .then(res => {
        const all = Array.isArray(res.data) ? res.data : [];
        setPendingLeaveCount(all.filter((l: any) => (l.status || "PENDING") === "PENDING").length);
      }).catch(() => {});
  }, []);

  // Progress: fetch all by default
  useEffect(() => {
    if (activeTab !== "employee-progress") return;
    const t = setTimeout(() => {
      fetchTasks(currentPage, searchQuery, selectedEmployee || undefined, activeStatFilter);
    }, 300);
    return () => clearTimeout(t);
  }, [activeTab, currentPage, searchQuery, selectedEmployee, activeStatFilter]);

  async function fetchTasks(page = 1, search = "", empId?: string, statFilter?: string | null) {
    setLoading(true);
    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (empId)  url += `&employeeId=${empId}`;
    if (statFilter === "completed")  url += `&status=DONE`;
    else if (statFilter === "inProgress") url += `&status=PROGRESS`;
    else if (statFilter === "pending")    url += `&status=PENDING`;
    else if (statFilter === "delayed")    url += `&status=BLOCKED`;
    try {
      const resp = await apiClient.get(url);
      let ft = resp.data?.tasks || [];
      if (statFilter === "reopened") ft = ft.filter((t: any) => !!t.reopenedAt);
      setTasks(ft); setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0); setServerStats(resp.data?.stats || null);
    } catch {} finally { setLoading(false); }
  }

// ─── STATS (Always shows original full counts) ─────────────────────────────
const stats = useMemo(() => {
  if (serverStats && !activeStatFilter) {
    return {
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
  }

  // When filter is active → use last saved overall stats
  return overallStatsRef.current || {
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
}, [serverStats, activeStatFilter, totalTasks]);

// Save the full (unfiltered) stats for later use when filter is applied
useEffect(() => {
  if (serverStats && !activeStatFilter) {
    overallStatsRef.current = {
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
  }
}, [serverStats, activeStatFilter]);

  const statValues: Record<string, number | string> = { total: stats.total, completed: stats.completed, inProgress: stats.inProgress, pending: stats.pending, delayed: `${stats.delayedPercentage}%`, reopened: stats.reopenedCount };
  const employeeOptions = employees.map(e => ({ label: e.basicField?.name || "Unknown", value: e._id }));
  const taskColumns = [
    { header: "Task Name", accessor: "name",     type: "text"     },
    { header: "Status",    accessor: "status",   type: "status"   },
    { header: "Priority",  accessor: "priority", type: "priority" },
    { header: "Due Date",  accessor: "dueDate",  type: "date"     },
  ];

  const tabs: { key: HRTab; label: string; icon: any; badge?: number }[] = [
    { key: "overview",          label: "Overview",  icon: faChartLine  },
    { key: "leave-requests",    label: "Leave",     icon: faLeaf,      badge: pendingLeaveCount },
    { key: "employee-progress", label: "Progress",  icon: faTasks      },
    { key: "salary",            label: "Salary",    icon: faMoneyBill  },
  ];

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-gradient-to-br from-teal-50/40 via-slate-50 to-indigo-50/30 -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">
      {/* ── Header ── */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm sticky top-0 z-20">
        <div className="px-3 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-200">
              <FontAwesomeIcon icon={faHeadset} className="text-white text-xs sm:text-sm" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold text-slate-800 leading-none">HR Dashboard</h1>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">People Operations</p>
            </div>
          </div>
          <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-0.5 overflow-x-auto max-w-[calc(100vw-120px)] sm:max-w-none scrollbar-none">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === t.key ? "bg-white text-teal-600 shadow-md shadow-slate-200" : "text-slate-500 hover:text-slate-700"}`}>
                <FontAwesomeIcon icon={t.icon} className={`text-[10px] ${activeTab === t.key ? "text-teal-500" : "text-slate-400"}`} />
                <span className="hidden sm:inline">{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[8px] font-bold flex items-center justify-center">{t.badge}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="px-3 sm:px-6 lg:px-10 py-4 sm:py-6 pb-16">
        <AnimatePresence mode="wait">

          {/* ── HR Overview ── */}
          {activeTab === "overview" && (
            <motion.div key="hr-overview" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white relative overflow-hidden shadow-xl shadow-teal-200">
                <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-teal-100 text-xs mb-1">Welcome back 👋</p>
                    <h2 className="text-xl sm:text-2xl font-black mb-1">HR Dashboard</h2>
                    <p className="text-teal-200 text-xs">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                  {pendingLeaveCount > 0 && (
                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave")}
                      className="flex items-center gap-2 bg-white/15 hover:bg-white/25 px-4 py-2.5 rounded-2xl text-sm font-semibold border border-white/20 transition self-start sm:self-auto">
                      <FontAwesomeIcon icon={faLeaf} className="text-emerald-300 text-xs" />
                      {pendingLeaveCount} leave{pendingLeaveCount !== 1 ? "s" : ""} pending
                      <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                    </motion.button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: "Total Employees", value: employees.length,   icon: faUsers,              color: "from-indigo-500 to-violet-600", text: "text-indigo-600"  },
                  { label: "Pending Leave",   value: pendingLeaveCount,  icon: faLeaf,               color: "from-amber-500 to-orange-500",  text: "text-amber-600"   },
                  { label: "Open Tasks",      value: stats.pending+stats.inProgress, icon: faTasks,  color: "from-blue-500 to-cyan-600",     text: "text-blue-600"    },
                  { label: "Delayed Tasks",   value: stats.delayedTasks, icon: faExclamationTriangle,color: "from-red-500 to-rose-600",      text: "text-red-600"     },
                ].map((k, i) => (
                  <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 flex items-start justify-between">
                    <div>
                      <p className={`text-[10px] font-semibold uppercase tracking-wide mb-1 ${k.text}`}>{k.label}</p>
                      <p className="text-2xl sm:text-3xl font-black text-slate-800"><AnimatedNumber value={k.value} /></p>
                    </div>
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${k.color} flex items-center justify-center shadow-md shrink-0`}>
                      <FontAwesomeIcon icon={k.icon} className="text-white text-xs" />
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Leave quick panel */}
              <LeaveRequestsPanel router={router} role="HR" />

              {/* Salary redirect card */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                  <FontAwesomeIcon icon={faDollarSign} className="text-teal-500 text-sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-800 text-sm">Salary Management</h3>
                  <p className="text-[11px] text-slate-400">Manage payroll, generate salary slips and view records</p>
                </div>
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/salary")}
                  className="px-4 py-2 bg-teal-500 text-white text-xs font-bold rounded-xl shrink-0 transition hover:bg-teal-600 flex items-center gap-1.5">
                  Open <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ── Leave Requests Tab — redirect to leave page ── */}
          {activeTab === "leave-requests" && (
            <motion.div key="hr-leave" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <SectionHeader icon={faLeaf} iconColor="text-amber-500" iconBg="bg-amber-50" title="Leave Requests" subtitle="Review and manage employee leave applications" />
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => router.push("/hrSystem/leave")}
                  className="h-9 px-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-emerald-200 transition">
                  <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px]" /> Open Leave Management
                </motion.button>
              </div>

              <LeaveRequestsPanel router={router} role="HR" />

              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center flex-shrink-0">
                    <FontAwesomeIcon icon={faLeaf} className="text-emerald-500 text-lg" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Full Leave Management Page</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Approve, reject, filter records, view leave balance, manage all requests from the dedicated leave management page.</p>
                  </div>
                </div>
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave")}
                  className="ml-auto flex-shrink-0 h-10 px-6 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold rounded-xl transition flex items-center gap-2">
                  Go to Leave Page <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ── Employee Progress Tab (all employees by default) ── */}
          {activeTab === "employee-progress" && (
            <motion.div key="hr-progress" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <SectionHeader icon={faTasks} iconColor="text-indigo-500" iconBg="bg-indigo-50" title="Employee Progress" subtitle="All employees — filter optionally" />
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3 sm:p-4">
                <div className="flex flex-wrap gap-2 sm:gap-3">
                  <div className="relative h-10 flex-1 min-w-[120px]">
                    <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                    <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
                      placeholder="Search tasks…" className="h-full w-full pl-9 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  </div>
                  <div className="h-10 w-40">
                    <div className="h-full [&>*]:h-full [&>*]:min-h-0">
                      <SearchableSelect options={employeeOptions} value={selectedEmployee}
                        onChange={(val: string) => { setSelectedEmployee(val || ""); changePage(1); }}
                        placeholder="All Employees"
                        //@ts-ignore
                        isClearable />
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {STAT_CONFIG.map((cfg, i) => (
                  <StatCard key={cfg.key} config={cfg} value={statValues[cfg.key]} activeFilter={activeStatFilter}
                    onClick={k => { setActiveStatFilter(activeStatFilter === k ? null : k); changePage(1); setTimeout(() => taskHistoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); }}
                    delay={i * 0.06} />
                ))}
              </div>
              <div ref={taskHistoryRef} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-sm">{activeStatFilter ? STAT_LABEL_MAP[activeStatFilter] : "All Tasks"}{selectedEmployee ? " · Filtered" : ""}</h3>
                  <span className="text-[10px] text-slate-400">{totalTasks} tasks</span>
                </div>
                {loading ? <div className="p-12 flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" /></div>
                  : tasks.length === 0 ? <EmptyState message="No tasks found" />
                  : (
                    <>
                      <Table data={tasks} //@ts-ignore
                        columns={taskColumns} itemsPerPage={pageLimit} pagination="manual" db={currentPage - 1} />
                      <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                        <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={changePage} onPageLimitChange={() => {}} pageLimit={pageLimit} />
                      </div>
                    </>
                  )}
              </div>
            </motion.div>
          )}

          {/* ── Salary Tab — redirect to salary page ── */}
          {activeTab === "salary" && (
            <motion.div key="hr-salary" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <SectionHeader icon={faDollarSign} iconColor="text-teal-500" iconBg="bg-teal-50" title="Salary Management" subtitle="Process and track employee salaries" />
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={() => router.push("/hrSystem/salary")}
                  className="h-9 px-5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-teal-200 transition">
                  <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[10px]" /> Open Salary Page
                </motion.button>
              </div>

              {/* Salary quick overview with employees */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: "Total Employees",  value: employees.length, icon: faUsers,      color: "from-indigo-500 to-violet-600" },
                  { label: "Salary Records",   value: "—",              icon: faReceipt,    color: "from-teal-500 to-emerald-600"  },
                  { label: "This Month",       value: "—",              icon: faCalendarAlt,color: "from-blue-500 to-cyan-600"     },
                  { label: "Pending Slips",    value: "—",              icon: faWallet,     color: "from-amber-500 to-orange-500"  },
                ].map((k, i) => (
                  <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm p-3 sm:p-4 flex flex-col gap-1.5 sm:gap-2">
                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${k.color} flex items-center justify-center shadow-md`}>
                      <FontAwesomeIcon icon={k.icon} className="text-white text-xs" />
                    </div>
                    <p className="text-xl font-black text-slate-800">{k.value !== "—" ? <AnimatedNumber value={k.value as number} /> : k.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{k.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Employee list preview */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-sm">Employee Salary Records</h3>
                  <button onClick={() => router.push("/hrSystem/salary")}
                    className="text-[11px] text-teal-500 font-semibold flex items-center gap-1 hover:text-teal-700 transition">
                    View All <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[440px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        {["Employee","Designation","Base Salary","Action"].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {employees.slice(0, 8).map((emp, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shrink-0">
                                <span className="text-white text-[9px] font-bold">{(emp.basicField?.name || "?")[0]?.toUpperCase()}</span>
                              </div>
                              <span className="font-semibold text-slate-800 text-[11px]">{emp.basicField?.name || "Unknown"}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-[11px]">{emp.basicField?.designation || "—"}</td>
                          <td className="px-4 py-3 font-bold text-slate-800 text-[11px]">{emp.salary ? `₹${emp.salary.toLocaleString()}` : "—"}</td>
                          <td className="px-4 py-3">
                            <button onClick={() => router.push("/hrSystem/salary")}
                              className="text-[10px] px-2.5 py-1 bg-teal-50 text-teal-600 border border-teal-200 rounded-lg font-semibold hover:bg-teal-500 hover:text-white transition">
                              View Salary
                            </button>
                          </td>
                        </tr>
                      ))}
                      {employees.length === 0 && (
                        <tr><td colSpan={4} className="py-8 text-center text-slate-400 text-xs">No employee records found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {/* Big redirect CTA */}
                <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50">
                  <button onClick={() => router.push("/hrSystem/salary")}
                    className="w-full text-center text-[11px] text-teal-500 font-semibold hover:text-teal-700 transition flex items-center justify-center gap-1.5">
                    Open Full Salary Management <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// EMPLOYEE DASHBOARD
// ═════════════════════════════════════════════════════════════════════════════
function EmployeeDashboard() {
  const { employeeId } = useEmployeeContext();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EmployeeTab>("overview");
  const [loading,   setLoading]   = useState(false);
  const [tasks,     setTasks]     = useState<any[]>([]);
  const [serverStats, setServerStats] = useState<any>(null);
  const [searchQuery,    setSearchQuery]    = useState("");
  const [activeStatFilter, setActiveStatFilter] = useState<string | null>(null);
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);
  const taskHistoryRef = useRef<HTMLDivElement>(null);

  const [myLeaves,     setMyLeaves]     = useState<LeaveRecord[]>([]);
  const [employeeName, setEmployeeName] = useState("");
  const overallStatsRef = useRef<any>(null);
  useEffect(() => {
    if (!employeeId) return;
    fetchTasks(1, "", employeeId, null);
    fetchMyLeaves();
    apiClient.get(`/api/employees?id=${employeeId}`)
      .then(res => setEmployeeName(res.data?.basicField?.name || "Employee"))
      .catch(() => {});
  }, [employeeId]);

  const fetchMyLeaves = async () => {
    if (!employeeId) return;
    try {
      const res = await apiClient.get(`/api/leaves?employeeId=${employeeId}&year=${new Date().getFullYear()}`);
      const data = res.data;
      setMyLeaves(Array.isArray(data) ? data : Array.isArray(data?.records) ? data.records : []);
    } catch { setMyLeaves([]); }
  };

  useEffect(() => {
    if (activeTab !== "my-tasks" || !employeeId) return;
    const t = setTimeout(() => fetchTasks(currentPage, searchQuery, employeeId, activeStatFilter), 300);
    return () => clearTimeout(t);
  }, [activeTab, currentPage, searchQuery, activeStatFilter, employeeId]);

  async function fetchTasks(page = 1, search = "", empId?: string, statFilter?: string | null) {
    setLoading(true);
    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (empId)  url += `&employeeId=${empId}`;
    if (statFilter === "completed")  url += `&status=DONE`;
    else if (statFilter === "inProgress") url += `&status=PROGRESS`;
    else if (statFilter === "pending")    url += `&status=PENDING`;
    else if (statFilter === "delayed")    url += `&status=BLOCKED`;
    try {
      const resp = await apiClient.get(url);
      let ft = resp.data?.tasks || [];
      if (statFilter === "reopened") ft = ft.filter((t: any) => !!t.reopenedAt);
      setTasks(ft); setTotalPages(resp.data?.totalPages || 1);
      setTotalTasks(resp.data?.totalCount || 0); setServerStats(resp.data?.stats || null);
    } catch {} finally { setLoading(false); }
  }

// ─── STATS (Always shows original full counts) ─────────────────────────────
const stats = useMemo(() => {
  if (serverStats && !activeStatFilter) {
    return {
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
  }

  // When filter is active → use last saved overall stats
  return overallStatsRef.current || {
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
}, [serverStats, activeStatFilter, totalTasks]);

// Save the full (unfiltered) stats for later use when filter is applied
useEffect(() => {
  if (serverStats && !activeStatFilter) {
    overallStatsRef.current = {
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
  }
}, [serverStats, activeStatFilter]);

  const completionRate = overallStatsRef.current?.total > 0 
  ? Math.round((overallStatsRef.current.completed / overallStatsRef.current.total) * 100) 
  : (stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0);
  const statValues: Record<string, number | string> = { total: stats.total, completed: stats.completed, inProgress: stats.inProgress, pending: stats.pending, delayed: `${stats.delayedPercentage}%`, reopened: stats.reopenedCount };

  const taskColumns = [
    { header: "Task",     accessor: "name",     type: "text"     },
    { header: "Status",   accessor: "status",   type: "status"   },
    { header: "Priority", accessor: "priority", type: "priority" },
    { header: "Due",      accessor: "dueDate",  type: "date"     },
  ];

  const tabs: { key: EmployeeTab; label: string; icon: any }[] = [
    { key: "overview",    label: "Overview",    icon: faStar          },
    { key: "my-tasks",    label: "My Tasks",    icon: faTasks         },
    { key: "leave",       label: "My Leave",    icon: faLeaf          },
    { key: "quick-calls", label: "Quick Calls", icon: faPhone         },
  ];

  const pendingLeaves  = myLeaves.filter(l => (l.status || "PENDING") === "PENDING").length;
  const approvedLeaves = myLeaves.filter(l => l.status === "APPROVED").length;

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-gradient-to-br from-indigo-50/40 via-slate-50 to-purple-50/20 -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">
      {/* ── Header ── */}
      <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm sticky top-0 z-20">
        <div className="px-3 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-200">
              <FontAwesomeIcon icon={faIdCard} className="text-white text-xs sm:text-sm" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold text-slate-800 leading-none">My Dashboard</h1>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[120px]">{employeeName}</p>
            </div>
          </div>
          <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-0.5 overflow-x-auto max-w-[calc(100vw-120px)] sm:max-w-none scrollbar-none">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTab === t.key ? "bg-white text-indigo-600 shadow-md shadow-slate-200" : "text-slate-500 hover:text-slate-700"}`}>
                <FontAwesomeIcon icon={t.icon} className={`text-[9px] sm:text-[10px] ${activeTab === t.key ? "text-indigo-500" : "text-slate-400"}`} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="px-3 sm:px-6 lg:px-10 py-4 sm:py-6 pb-16">
        <AnimatePresence mode="wait">

          {/* ── Employee Overview ── */}
          {activeTab === "overview" && (
            <motion.div key="emp-overview" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Greeting hero */}
              <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-indigo-200 text-xs mb-1">Hello 👋</p>
                    <h2 className="text-xl sm:text-2xl font-black">{employeeName || "Employee"}</h2>
                    <p className="text-indigo-200 text-xs mt-1">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pendingLeaves > 0 && (
                      <button onClick={() => router.push("/hrSystem/leave")}
                        className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-xl text-xs font-semibold border border-white/20 transition">
                        <FontAwesomeIcon icon={faLeaf} className="text-emerald-300 text-[10px]" />
                        {pendingLeaves} leave pending
                      </button>
                    )}
                    {stats.pending > 0 && (
                      <button onClick={() => setActiveTab("my-tasks")}
                        className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-xl text-xs font-semibold border border-white/20 transition">
                        <FontAwesomeIcon icon={faTasks} className="text-amber-300 text-[10px]" />
                        {stats.pending} tasks due
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: "Total Tasks", value: stats.total,     color: "text-indigo-600",  bg: "bg-indigo-50",  grad: "from-indigo-500 to-violet-600", icon: faLayerGroup  },
                  { label: "Completed",   value: stats.completed, color: "text-emerald-600", bg: "bg-emerald-50", grad: "from-emerald-500 to-teal-600",  icon: faCheckCircle },
                  { label: "In Progress", value: stats.inProgress,color: "text-blue-600",    bg: "bg-blue-50",    grad: "from-blue-500 to-cyan-600",     icon: faSpinner     },
                  { label: "Pending",     value: stats.pending,   color: "text-amber-600",   bg: "bg-amber-50",   grad: "from-amber-500 to-orange-500",  icon: faClock       },
                ].map((k, i) => (
                  <motion.div key={k.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`${k.bg} rounded-xl sm:rounded-2xl border border-white shadow-sm p-3 sm:p-4`}>
                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${k.grad} flex items-center justify-center shadow-md mb-2`}>
                      <FontAwesomeIcon icon={k.icon} className="text-white text-xs" />
                    </div>
                    <p className="text-xl sm:text-2xl font-black text-slate-800"><AnimatedNumber value={k.value} /></p>
                    <p className={`text-[10px] font-semibold uppercase tracking-wide mt-0.5 ${k.color}`}>{k.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Completion + Leave status side by side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {/* Completion rate */}
                <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm p-4">
                  <h3 className="font-bold text-slate-800 text-sm mb-3">Task Completion</h3>
                  <div className="flex items-center gap-4">
                    <div className="relative w-24 h-24 flex-shrink-0">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="12" />
                        <motion.circle cx="50" cy="50" r="40" fill="none" stroke="url(#empGrad)" strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray={`${completionRate * 2.51} 251`}
                          initial={{ strokeDasharray: "0 251" }}
                          animate={{ strokeDasharray: `${completionRate * 2.51} 251` }}
                          transition={{ duration: 1.2, ease: "easeOut" }} />
                        <defs>
                          <linearGradient id="empGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#8b5cf6" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xl font-black text-slate-800">{completionRate}%</span>
                      </div>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      {[
                        { label: "Completed",   value: stats.completed,  color: "bg-emerald-500" },
                        { label: "In Progress", value: stats.inProgress, color: "bg-indigo-500"  },
                        { label: "Pending",     value: stats.pending,    color: "bg-amber-500"   },
                      ].map(s => (
                        <div key={s.label} className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${s.color} flex-shrink-0`} />
                          <span className="text-[11px] text-slate-500 flex-1">{s.label}</span>
                          <span className="text-[11px] font-bold text-slate-800">{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Leave status — redirect on all actions */}
                <MyLeaveStatusMini leaves={myLeaves} router={router} />
              </div>

              {/* Lead Overview – employee's own assigned leads */}
              {employeeId && (
                <LeadOverviewWidget isAdmin={false} employeeId={employeeId} router={router} />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-4">
                {/* To-Do widget */}
                {employeeId && <TodoWidget employeeId={employeeId} />}
                
                {/* Reminders widget */}
                {employeeId && <RemindersWidget employeeId={employeeId} />}
              </div>
            </motion.div>
          )}

          {/* ── My Tasks ── */}
          {activeTab === "my-tasks" && (
            <motion.div key="emp-tasks" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <SectionHeader icon={faTasks} iconColor="text-indigo-500" iconBg="bg-indigo-50" title="My Tasks" subtitle="Your assigned tasks and progress" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {STAT_CONFIG.map((cfg, i) => (
                  <StatCard key={cfg.key} config={cfg} value={statValues[cfg.key]} activeFilter={activeStatFilter}
                    onClick={k => { setActiveStatFilter(activeStatFilter === k ? null : k); changePage(1); setTimeout(() => taskHistoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150); }}
                    delay={i * 0.06} />
                ))}
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-3">
                <div className="relative h-10">
                  <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                  <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
                    placeholder="Search my tasks…" className="h-full w-full pl-9 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  {searchQuery && <button onClick={() => { setSearchQuery(""); changePage(1); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"><FontAwesomeIcon icon={faTimes} className="text-[10px]" /></button>}
                </div>
              </div>
              <div ref={taskHistoryRef} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden scroll-mt-4">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-sm">{activeStatFilter ? STAT_LABEL_MAP[activeStatFilter] : "All My Tasks"}</h3>
                  <span className="text-[10px] text-slate-400">{totalTasks} tasks</span>
                </div>
                {loading ? (
                  <div className="p-12 flex flex-col items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-500 animate-spin" />
                    <p className="text-slate-400 text-xs">Loading tasks…</p>
                  </div>
                ) : tasks.length === 0 ? <EmptyState message="No tasks found" /> : (
                  <>
                    <Table data={tasks} //@ts-ignore
                      columns={taskColumns} itemsPerPage={pageLimit} pagination="manual" db={currentPage - 1} />
                    <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={changePage} onPageLimitChange={() => {}} pageLimit={pageLimit} />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* ── Leave Tab — status only + redirect ── */}
          {activeTab === "leave" && (
            <motion.div key="emp-leave" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <SectionHeader icon={faLeaf} iconColor="text-emerald-500" iconBg="bg-emerald-50" title="My Leave" subtitle="Your leave status and history" />
                <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push("/hrSystem/leave/add")}
                  className="h-9 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-200 transition">
                  <FontAwesomeIcon icon={faPlus} className="text-[10px]" /> Apply Leave
                </motion.button>
              </div>

              {/* Leave stats */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: "Total Applied", value: myLeaves.length, color: "bg-indigo-600 text-white"  },
                  { label: "Approved",      value: approvedLeaves,  color: "bg-emerald-500 text-white" },
                  { label: "Pending",       value: pendingLeaves,   color: "bg-amber-500 text-white"   },
                ].map((s, i) => (
                  <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`${s.color} rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm`}>
                    <p className="text-xl sm:text-2xl font-black">{s.value}</p>
                    <p className="text-[10px] font-semibold opacity-80 uppercase tracking-wide mt-0.5">{s.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Recent leaves preview */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-sm">Recent Leave Applications</h3>
                  <button onClick={() => router.push("/hrSystem/leave")}
                    className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1 hover:text-emerald-700 transition">
                    View All <FontAwesomeIcon icon={faArrowRight} className="text-[9px]" />
                  </button>
                </div>
                <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
                  {myLeaves.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">No leave applications yet.</div>
                  ) : myLeaves.slice(0, 5).map((l, i) => {
                    const days = l.leaves?.reduce((a, lv) => a + (lv.leave_days ?? (lv.type === "Half Day" ? 0.5 : 1)), 0) || 0;
                    const dates = l.leaves?.slice(0, 2).map(lv => new Date(lv.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })) || [];
                    return (
                      <div key={l._id} className="px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                          <FontAwesomeIcon icon={faLeaf} className="text-white text-[10px]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800">{l.month?.month} {l.month?.year}</p>
                          <p className="text-[10px] text-slate-400">{dates.join(", ")}{l.leaves?.length > 2 ? ` +${l.leaves.length - 2} more` : ""} · {days} day(s) · {l.leaves?.[0]?.category || "CL"}</p>
                          {l.remark && <p className="text-[10px] text-slate-400 italic truncate">"{l.remark}"</p>}
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <LeaveBadge status={l.status} />
                          {(l.status || "PENDING") === "PENDING" && (
                            <button onClick={() => router.push(`/hrSystem/leave/add?id=${l._id}`)}
                              className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-500 border border-indigo-200 rounded-lg font-semibold hover:bg-indigo-500 hover:text-white transition">
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* CTA */}
                <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
                  <button onClick={() => router.push("/hrSystem/leave")}
                    className="w-full text-center text-[11px] text-emerald-500 font-semibold hover:text-emerald-700 transition flex items-center justify-center gap-1.5">
                    Open Full Leave Page <FontAwesomeIcon icon={faExternalLinkAlt} className="text-[9px]" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Quick Calls Tab ── */}
          {activeTab === "quick-calls" && (
            <motion.div key="emp-qcalls" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <SectionHeader icon={faPhone} iconColor="text-green-500" iconBg="bg-green-50" title="Quick Call Centre" subtitle="Call leads from your assigned databases directly" />
              {employeeId && <QuickCallWidget employeeId={employeeId} />}
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

// ─── Root Dashboard ────────────────────────────────────────────────────────────
const Dashboard = () => {
  const [role,      setRole]      = useState<Role>("");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setRole((localStorage.getItem("role") || "") as Role);
  }, []);

  if (!isMounted) return <Loader />;

  return (
    <RouteGuard requiredPermission="dashboard">
      {role === "ADMIN"    ? <AdminDashboard />    :
       role === "HR"       ? <HRDashboard />       :
       role === "EMPLOYEE" ? <EmployeeDashboard /> :
       <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400 text-sm">Loading dashboard...</div>}
    </RouteGuard>
  );
};

const DashboardPage = () => (
  <Suspense fallback={<Loader />}>
    <Dashboard />
  </Suspense>
);

export default DashboardPage;
