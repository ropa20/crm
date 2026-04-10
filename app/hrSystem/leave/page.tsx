"use client";
import React, { useEffect, useState, useMemo, Suspense } from "react";
import apiClient from "@/app/utils/apiClient";
import { useRouter } from "next/navigation";
import RouteGuard from "@/app/components/routegaurd";
import Loader from "@/app/components/loader";
import Pagination from "@/app/components/pagination";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faSearch,
  faTimes,
  faCalendarAlt,
  faCheckCircle,
  faTimesCircle,
  faClock,
  faEye,
  faEdit,
  faLayerGroup,
  faLeaf,
  faChevronDown,
  faUser,
  faBriefcase,
  faCheck,
  faBan,
} from "@fortawesome/free-solid-svg-icons";

interface Employee {
  _id: string;
  basicField: { name: string; empId: string; email: string };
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
  // joined client-side only:
  employeeData?: Employee;
}

const STATUS_CONFIG = {
  PENDING:  { label: "Pending",  icon: faClock,        color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-200",  dot: "bg-amber-400"   },
  APPROVED: { label: "Approved", icon: faCheckCircle,  color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-400" },
  REJECTED: { label: "Rejected", icon: faTimesCircle,  color: "text-red-600",     bg: "bg-red-50",     border: "border-red-200",    dot: "bg-red-400"     },
};

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

// ── helpers ──────────────────────────────────────────────────────────────────

function totalLeaveDays(record: LeaveRecord) {
  let total = 0;
  record.leaves?.forEach((l) => {
    if (typeof l.leave_days === "number") total += l.leave_days;
    else if (l.type === "Half Day") total += 0.5;
    else total += 1;
  });
  return total;
}

function StatusBadge({ status }: { status?: string }) {
  const cfg = STATUS_CONFIG[(status as keyof typeof STATUS_CONFIG) || "PENDING"];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function LeaveTypeBadge({ type }: { type?: string }) {
  const config: Record<string, string> = {
    CL:     "bg-blue-50 text-blue-600 border-blue-200",
    SL:     "bg-purple-50 text-purple-600 border-purple-200",
    UNPAID: "bg-red-50 text-red-600 border-red-200",
  };
  return (
    <span className={`px-2 py-0.5 rounded-lg text-xs font-semibold border ${config[type || "CL"] || config.CL}`}>
      {type || "CL"}
    </span>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const duration = 700;
    const step = (ts: number, start: number) => {
      const p = Math.min((ts - start) / duration, 1);
      setDisplay(Math.round((1 - Math.pow(1 - p, 3)) * value));
      if (p < 1) requestAnimationFrame((t) => step(t, start));
    };
    requestAnimationFrame((t) => step(t, t));
  }, [value]);
  return <span>{display}</span>;
}

function LeaveBalance({ leaves }: { leaves: LeaveRecord[] }) {
  let totalCL = 0, totalSL = 0;
  leaves.forEach((record) => {
    record.leaves?.forEach((leave) => {
      const days = typeof leave.leave_days === "number" ? leave.leave_days : leave.type === "Half Day" ? 0.5 : 1;
      if (leave.category === "CL") totalCL += days;
      if (leave.category === "SL") totalSL += days;
    });
  });
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-blue-600">Casual Leave</p>
        <p className="text-3xl font-black text-slate-800">{Math.max(12 - totalCL, 0)}</p>
        <p className="text-xs text-slate-400">Remaining of 12</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <p className="text-xs font-semibold uppercase tracking-wider mb-1 text-purple-600">Sick Leave</p>
        <p className="text-3xl font-black text-slate-800">{Math.max(12 - totalSL, 0)}</p>
        <p className="text-xs text-slate-400">Remaining of 12</p>
      </div>
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

const LeaveManagementPage = () => {
  const router = useRouter();
  const { employeeId } = useEmployeeContext();

const role = useMemo(() => {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("role") || "";
}, []);

const canApprove = role === "ADMIN" || role === "HR";
const canApply = role === "EMPLOYEE" || role === "HR";

  const [isMounted, setIsMounted] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [approveModal, setApproveModal] = useState<{ record: LeaveRecord; action: "APPROVED" | "REJECTED" } | null>(null);
  const [adminRemark, setAdminRemark] = useState("");
  const [viewModal, setViewModal] = useState<LeaveRecord | null>(null);
  const itemsPerPage = 10;
  const [employee, setEmployee] = useState<any>(null);
const [isBirthday, setIsBirthday] = useState(false);


const myLeaves = useMemo(() => {
  if (!employeeId) return [];
  return leaves.filter(
    (l) => l.employee?.id === employeeId
  );
}, [leaves, employeeId]);

  useEffect(() => { setIsMounted(true); }, []);

useEffect(() => {
  if (!isMounted) return;

  if (canApply && !employeeId) return;

  fetchData();
}, [isMounted, employeeId, canApprove]);


useEffect(() => {
  const fetchEmployee = async () => {
    try {
      const empId =
        employeeId ||
        localStorage.getItem("employeeId");

      const role =
        localStorage.getItem("role");

      let res;

      // ✅ Fix here
      if (role === "HR") {
        res = await apiClient.get(
          `/api/hr?id=${empId}`
        );
      } else {
        res = await apiClient.get(
          `/api/employees?id=${empId}`
        );
      }

      const emp = res.data;

      setEmployee(emp);

      // Birthday check
      const today = new Date();
      const dob = new Date(
        emp.basicField?.dob
      );

      if (
        today.getDate() === dob.getDate() &&
        today.getMonth() === dob.getMonth()
      ) {
        setIsBirthday(true);
      }

    } catch (error) {
      console.error(error);
    }
  };

  if (employeeId) fetchEmployee();

}, [employeeId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const year = new Date().getFullYear().toString();

      if (canApprove) {
        // Admin: fetch all employees + all leave records
        const [empRes, leaveRes] = await Promise.all([
          apiClient.get<Employee[]>("/api/employees?status=ACTIVE"),
          apiClient.get<LeaveRecord[]>(`/api/leaves?year=${year}`),
        ]);
        setEmployees(empRes.data || []);
        // Admin route always returns a plain array
        setLeaves(Array.isArray(leaveRes.data) ? leaveRes.data : []);

      } else {
  const empId = employeeId || localStorage.getItem("employeeId");
  if (!empId) return;
        // Employee: fetch only their own records
        // ──────────────────────────────────────────────────────────────────
        // BUG WAS HERE:
        // The old code did:
        //   const records = Array.isArray(data) ? data : (data?.records || []);
        // This worked when the API returned { records, summary } and
        // data?.records was truthy. But when the API changed to return a
        // plain array, Array.isArray(data) became true — which was correct.
        // However the *previous* route.ts had a summary block that ran
        // monthNames.indexOf(monthName) and returned a 400 if the result
        // was -1. That 400 made `leaveRes.data` undefined, so both branches
        // of the ternary produced [] — making approved records disappear.
        //
        // FIX (two parts):
        //   1. route.ts now always returns a plain array for employeeId path
        //      (no monthIndex computation that could 400).
        //   2. Here we always expect a plain array from the employee route,
        //      with a safe fallback to [] for any unexpected shape.
        // ──────────────────────────────────────────────────────────────────
        const leaveRes = await apiClient.get(
  `/api/leaves?employeeId=${empId}&year=${year}`
);
        const data = leaveRes.data;

        // Route now always sends a plain array — but keep fallback for safety
        const records: LeaveRecord[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.records)
          ? data.records
          : [];

        setLeaves(records);
      }
    } catch (e) {
      console.error("fetchData error:", e);
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReject = async () => {
    if (!approveModal) return;
    setActionLoading(approveModal.record._id);
    try {
      // Spread the record but the route.ts PUT now strips _id server-side
      // (and we also omit it here for belt-and-suspenders safety)
      const { _id, ...recordWithoutId } = approveModal.record as any;

      await apiClient.put(`/api/leaves?id=${approveModal.record._id}`, {
        ...recordWithoutId,
        status: approveModal.action,
        adminRemark,
        reviewedAt: new Date().toISOString(),
      });

      // Optimistic UI update
      setLeaves((prev) =>
        prev.map((l) =>
          l._id === approveModal.record._id
            ? { ...l, status: approveModal.action, adminRemark, reviewedAt: new Date().toISOString() }
            : l
        )
      );

      setApproveModal(null);
      setAdminRemark("");

      // Re-fetch to sync with DB (ensures any edge cases are resolved)
      await fetchData();
    } catch (e) {
      console.error("approve/reject error:", e);
    } finally {
      setActionLoading(null);
    }
  };

  // ── derived state ─────────────────────────────────────────────────────────

  const enrichedLeaves = useMemo(() =>
    leaves.map((l) => ({
      ...l,
      employeeData: employees.find((e) => e._id === l.employee?.id),
    })),
  [leaves, employees]);

  const filtered = useMemo(() => {
    return enrichedLeaves.filter((l) => {
      const name = l.employee?.name?.toLowerCase() || "";
      const empId = l.employeeData?.basicField?.empId?.toLowerCase() || "";
      const matchSearch = !searchTerm || name.includes(searchTerm.toLowerCase()) || empId.includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === "ALL" || (l.status || "PENDING") === statusFilter;
      const matchMonth = monthFilter === "ALL" || l.month?.month === monthFilter;
      return matchSearch && matchStatus && matchMonth;
    });
  }, [enrichedLeaves, searchTerm, statusFilter, monthFilter]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  const applyBirthdayLeave = async () => {
  try {
    const today =
      new Date().toISOString().split("T")[0];

    const payload = {
      employee: {
        id: employeeId,
        name:
  employee?.basicField?.name ||
  employee?.name
      },
      month: {
        year: new Date()
          .getFullYear()
          .toString(),
        month: new Date().toLocaleString(
          "default",
          { month: "long" }
        ),
      },
      leaves: [
        {
          date: today,
          type: "Full Day",
          leave_days: 1,
          category: "BIRTHDAY",
        },
      ],
      remark: "Birthday Leave",
      status: "APPROVED",
      appliedAt: new Date().toISOString(),
    };

    await apiClient.post("/api/leaves", payload);

    fetchData();

  } catch (error) {
    console.error(error);
  }
};

  const stats = useMemo(() => {
    const src = canApprove ? enrichedLeaves : leaves;
    return {
      total:    src.length,
      pending:  src.filter((l) => (l.status || "PENDING") === "PENDING").length,
      approved: src.filter((l) => l.status === "APPROVED").length,
      rejected: src.filter((l) => l.status === "REJECTED").length,
    };
  }, [enrichedLeaves, leaves, canApprove]);

  if (!isMounted) return <Loader />;

  // ── render ────────────────────────────────────────────────────────────────

  return (
 <RouteGuard requiredPermission="leave" allowedRoles={["ADMIN","HR","EMPLOYEE"]}>
     <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-[#f0f4ff] -mx-4 sm:-mx-6 lg:-mx-8 xl:-mx-10">

        {/* ── PAGE HEADER ── */}
        <div className="bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm shadow-indigo-50 sticky top-0 z-20">
          <div className="px-6 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                <FontAwesomeIcon icon={faLeaf} className="text-white text-sm" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-800 leading-none">Leave Management</h1>
                <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">
                 {role === "ADMIN"
  ? "Admin · All Employees"
  : role === "HR"
  ? "HR · All Employees"
  : "Employee · My Leaves"} · {new Date().getFullYear()}
                </p>
              </div>
            </div>
            {canApply && (
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => router.push("/hrSystem/leave/add")}
                className="h-10 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-5 rounded-xl font-semibold flex items-center gap-2 shadow-lg shadow-emerald-200 transition text-sm"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" /> Apply Leave
              </motion.button>
            )}
          </div>
        </div>

     <main className="px-6 sm:px-8 lg:px-10 py-6 pb-16 space-y-6">

          {/* ── STAT CARDS ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Total",    value: stats.total,    gradient: "from-[#6366f1] to-[#8b5cf6]", text: "text-indigo-600",  icon: faLayerGroup  },
              { label: "Pending",  value: stats.pending,  gradient: "from-[#f59e0b] to-[#d97706]", text: "text-amber-600",   icon: faClock       },
              { label: "Approved", value: stats.approved, gradient: "from-[#10b981] to-[#059669]", text: "text-emerald-600", icon: faCheckCircle },
              { label: "Rejected", value: stats.rejected, gradient: "from-[#ef4444] to-[#dc2626]", text: "text-red-600",     icon: faTimesCircle },
            ].map((s, i) => (
              <motion.div key={s.label}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-start justify-between"
              >
                <div>
                  <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${s.text}`}>{s.label}</p>
                  <p className="text-3xl font-black text-slate-800"><AnimatedNumber value={s.value} /></p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${s.gradient} shadow-md`}>
                  <FontAwesomeIcon icon={s.icon} className="text-white text-sm" />
                </div>
              </motion.div>
            ))}
          </div>

          {isBirthday && (
  <div className="bg-gradient-to-r from-pink-500 to-purple-600 text-white p-4 rounded-xl shadow-lg mb-4">
    <div className="flex justify-between items-center">
      <div>
        <h3 className="text-lg font-semibold">
          🎉 Happy Birthday {employee?.basicField?.name}
        </h3>
        <p className="text-sm opacity-90">
          You have Birthday Leave available today
        </p>
      </div>

      <button
        onClick={applyBirthdayLeave}
        className="bg-white text-purple-600 px-4 py-2 rounded-lg"
      >
        Apply Birthday Leave
      </button>
    </div>
  </div>
)}

          {/* ── EMPLOYEE LEAVE BALANCE ── */}
          {canApply && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <LeaveBalance leaves={myLeaves} />
            </motion.div>
          )}

          {/* ── FILTER BAR ── */}
          <div className="bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative h-11 flex-1 min-w-[180px]">
                <FontAwesomeIcon icon={faSearch} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                <input
                  type="text" value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  placeholder={canApprove ? "Search employee name or ID..." : "Search leaves..."}
                  className="h-full w-full pl-10 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400 transition"
                />
                {searchTerm && (
                  <button onClick={() => { setSearchTerm(""); setCurrentPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <FontAwesomeIcon icon={faTimes} className="text-xs" />
                  </button>
                )}
              </div>
              <div className="relative h-11">
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                  className="h-full appearance-none pl-4 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition cursor-pointer">
                  <option value="ALL">All Status</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
              </div>
              <div className="relative h-11">
                <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setCurrentPage(1); }}
                  className="h-full appearance-none pl-4 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition cursor-pointer">
                  <option value="ALL">All Months</option>
                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <FontAwesomeIcon icon={faChevronDown} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
              </div>
              {(searchTerm || statusFilter !== "ALL" || monthFilter !== "ALL") && (
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => { setSearchTerm(""); setStatusFilter("ALL"); setMonthFilter("ALL"); setCurrentPage(1); }}
                  className="h-11 px-4 text-sm font-medium text-red-500 border border-red-200 bg-red-50 hover:bg-red-100 rounded-xl flex items-center gap-2 transition">
                  <FontAwesomeIcon icon={faTimes} className="text-xs" /> Clear
                </motion.button>
              )}
            </div>
          </div>

          {/* ── TABLE ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-3xl shadow-lg shadow-slate-100 border border-white overflow-hidden"
          >
            <div className="px-6 py-5 flex items-center gap-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                <FontAwesomeIcon icon={faCalendarAlt} className="text-emerald-500 text-sm" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-base leading-none">Leave Records</h3>
                <p className="text-slate-400 text-xs mt-0.5">{filtered.length} record{filtered.length !== 1 ? "s" : ""}</p>
              </div>
            </div>

            {loading ? (
              <div className="p-20 flex flex-col items-center gap-4">
                <div className="w-10 h-10 rounded-full border-4 border-emerald-200 border-t-emerald-500 animate-spin" />
                <p className="text-slate-400 text-sm">Loading leave records...</p>
              </div>
            ) : paginated.length === 0 ? (
              <div className="py-20 flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <FontAwesomeIcon icon={faLeaf} className="text-slate-300 text-xl" />
                </div>
                <p className="text-slate-400 text-sm font-medium">No leave records found</p>
                {canApply && (
                  <button onClick={() => router.push("/hrSystem/leave/add")}
                    className="mt-2 text-emerald-600 text-sm font-semibold hover:underline">
                    Apply your first leave →
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="overflow-x-auto hidden sm:block">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60">
                        {canApprove && <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Employee</th>}
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Month</th>
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Days</th>
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Leave Dates</th>
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Type</th>
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Remark</th>
                        <th className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                        <th className="text-right px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      <AnimatePresence>
                        {paginated.map((record, i) => (
                          <motion.tr key={record._id}
                            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                            className="hover:bg-slate-50/70 transition-colors">
                            {canApprove && (
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-sm shadow-indigo-200">
                                    <span className="text-white text-xs font-bold">{record.employee?.name?.[0]?.toUpperCase() || "?"}</span>
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-slate-800 leading-none">{record.employee?.name}</p>
                                    <p className="text-xs text-slate-400 mt-0.5">{record.employeeData?.basicField?.empId || "—"}</p>
                                  </div>
                                </div>
                              </td>
                            )}
                            <td className="px-6 py-4">
                              <span className="text-sm font-medium text-slate-700">{record.month?.month} {record.month?.year}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                                {totalLeaveDays(record)} {totalLeaveDays(record) === 1 ? "day" : "days"}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-wrap gap-1 max-w-[200px]">
                                {record.leaves?.slice(0, 3).map((lv, idx) => (
                                  <span key={idx} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                                    {new Date(lv.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                                    {lv.type === "Half Day" && <span className="ml-1 text-amber-500">½</span>}
                                  </span>
                                ))}
                                {record.leaves?.length > 3 && (
                                  <span className="text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded-md">+{record.leaves.length - 3}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <LeaveTypeBadge type={record.leaves?.[0]?.category} />
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm text-slate-500 max-w-[150px] truncate">{record.remark || "—"}</p>
                            </td>
                            <td className="px-6 py-4">
                              <StatusBadge status={record.status || "PENDING"} />
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <motion.button whileTap={{ scale: 0.95 }}
                                  onClick={() => setViewModal(record)}
                                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition text-slate-500">
                                  <FontAwesomeIcon icon={faEye} className="text-xs" />
                                </motion.button>
                                {canApply && (record.status || "PENDING") === "PENDING" && (
                                  <motion.button whileTap={{ scale: 0.95 }}
                                    onClick={() => router.push(`/hrSystem/leave/add?id=${record._id}`)}
                                    className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 flex items-center justify-center transition text-indigo-500">
                                    <FontAwesomeIcon icon={faEdit} className="text-xs" />
                                  </motion.button>
                                )}
                                {canApprove && (record.status || "PENDING") === "PENDING" && (
                                  <>
                                    <motion.button whileTap={{ scale: 0.95 }}
                                      onClick={() => { setApproveModal({ record, action: "APPROVED" }); setAdminRemark(""); }}
                                      className="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center transition text-emerald-600" title="Approve">
                                      <FontAwesomeIcon icon={faCheck} className="text-xs" />
                                    </motion.button>
                                    <motion.button whileTap={{ scale: 0.95 }}
                                      onClick={() => { setApproveModal({ record, action: "REJECTED" }); setAdminRemark(""); }}
                                      className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center transition text-red-500" title="Reject">
                                      <FontAwesomeIcon icon={faBan} className="text-xs" />
                                    </motion.button>
                                  </>
                                )}
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="sm:hidden divide-y divide-slate-100">
                  {paginated.map((record, i) => (
                    <motion.div key={record._id}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          {canApprove && <p className="font-semibold text-slate-800 text-sm">{record.employee?.name}</p>}
                          <p className="text-sm text-slate-600 font-medium">{record.month?.month} {record.month?.year}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{totalLeaveDays(record)} day(s)</p>
                        </div>
                        <StatusBadge status={record.status || "PENDING"} />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {record.leaves?.map((lv, idx) => (
                          <span key={idx} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                            {new Date(lv.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                            {lv.type === "Half Day" && " ½"}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setViewModal(record)} className="flex-1 h-9 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold">View</button>
                        {canApply && (record.status || "PENDING") === "PENDING" && (
                          <button onClick={() => router.push(`/hrSystem/leave/add?id=${record._id}`)} className="flex-1 h-9 rounded-xl bg-indigo-50 text-indigo-600 text-xs font-semibold">Edit</button>
                        )}
                        {canApprove && (record.status || "PENDING") === "PENDING" && (
                          <>
                            <button onClick={() => { setApproveModal({ record, action: "APPROVED" }); setAdminRemark(""); }} className="flex-1 h-9 rounded-xl bg-emerald-50 text-emerald-600 text-xs font-semibold">Approve</button>
                            <button onClick={() => { setApproveModal({ record, action: "REJECTED" }); setAdminRemark(""); }} className="flex-1 h-9 rounded-xl bg-red-50 text-red-600 text-xs font-semibold">Reject</button>
                          </>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-center">
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage}
                      //@ts-ignore
                      onPageLimitChange={() => {}} pageLimit={itemsPerPage} />
                  </div>
                )}
              </>
            )}
          </motion.div>
        </main>

        {/* ── APPROVE / REJECT MODAL ── */}
        <AnimatePresence>
          {approveModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
              onClick={() => setApproveModal(null)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 20 }}
                className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md"
                onClick={(e) => e.stopPropagation()}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${approveModal.action === "APPROVED" ? "bg-emerald-100" : "bg-red-100"}`}>
                  <FontAwesomeIcon icon={approveModal.action === "APPROVED" ? faCheckCircle : faTimesCircle}
                    className={`text-xl ${approveModal.action === "APPROVED" ? "text-emerald-600" : "text-red-600"}`} />
                </div>
                <h2 className="text-lg font-bold text-slate-800 text-center mb-1">
                  {approveModal.action === "APPROVED" ? "Approve Leave?" : "Reject Leave?"}
                </h2>
                <p className="text-sm text-slate-500 text-center mb-5">
                  {approveModal.record.employee?.name} · {approveModal.record.month?.month} {approveModal.record.month?.year} · {totalLeaveDays(approveModal.record)} day(s)
                </p>
                <div className="mb-5">
                  <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">Remark (optional)</label>
                  <textarea value={adminRemark} onChange={(e) => setAdminRemark(e.target.value)}
                    placeholder={approveModal.action === "APPROVED" ? "e.g. Approved as requested" : "e.g. Insufficient balance"}
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-300 resize-none bg-slate-50" />
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setApproveModal(null)}
                    className="flex-1 h-11 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition">Cancel</button>
                  <button onClick={handleApproveReject} disabled={!!actionLoading}
                    className={`flex-1 h-11 rounded-xl text-white text-sm font-semibold transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 ${
                      approveModal.action === "APPROVED"
                        ? "bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-200"
                        : "bg-gradient-to-r from-red-500 to-red-600 shadow-red-200"
                    }`}>
                    {actionLoading && <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                    {approveModal.action === "APPROVED" ? "Approve" : "Reject"}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── VIEW DETAIL MODAL ── */}
        <AnimatePresence>
          {viewModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
              onClick={() => setViewModal(null)}>
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 20 }}
                className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-lg"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-200">
                      <FontAwesomeIcon icon={faCalendarAlt} className="text-white text-sm" />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-800 text-base leading-none">Leave Details</h2>
                      <p className="text-xs text-slate-400 mt-0.5">{viewModal.month?.month} {viewModal.month?.year}</p>
                    </div>
                  </div>
                  <button onClick={() => setViewModal(null)} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition">
                    <FontAwesomeIcon icon={faTimes} className="text-xs" />
                  </button>
                </div>
                <div className="space-y-4">
                  {canApprove && (
                    <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                        <FontAwesomeIcon icon={faUser} className="text-white text-xs" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Employee</p>
                        <p className="text-sm font-semibold text-slate-800">{viewModal.employee?.name}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                    <span className="text-sm text-slate-500 font-medium">Status</span>
                    <StatusBadge status={viewModal.status || "PENDING"} />
                  </div>
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    <p className="text-xs text-slate-400 font-medium mb-2 flex items-center gap-1.5">
                      <FontAwesomeIcon icon={faCalendarAlt} /> Leave Dates
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {viewModal.leaves?.map((lv, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
                          <span className="text-sm font-semibold text-slate-700">
                            {new Date(lv.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${lv.type === "Half Day" ? "bg-amber-100 text-amber-700" : lv.type === "Absent" ? "bg-red-100 text-red-700" : "bg-indigo-100 text-indigo-700"}`}>
                            {lv.type}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2">Total: <span className="font-bold text-slate-700">{totalLeaveDays(viewModal)} day(s)</span></p>
                  </div>
                  {viewModal.remark && (
                    <div className="p-3 bg-slate-50 rounded-2xl">
                      <p className="text-xs text-slate-400 font-medium mb-1">Employee Remark</p>
                      <p className="text-sm text-slate-700">{viewModal.remark}</p>
                    </div>
                  )}
                  {viewModal.adminRemark && (
                    <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100">
                      <p className="text-xs text-indigo-500 font-medium mb-1 flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faBriefcase} /> Admin Remark
                      </p>
                      <p className="text-sm text-indigo-800">{viewModal.adminRemark}</p>
                    </div>
                  )}
                </div>
                {canApprove && (viewModal.status || "PENDING") === "PENDING" && (
                  <div className="flex gap-3 mt-5">
                    <button onClick={() => { setApproveModal({ record: viewModal, action: "APPROVED" }); setViewModal(null); setAdminRemark(""); }}
                      className="flex-1 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold hover:bg-emerald-100 transition flex items-center justify-center gap-2">
                      <FontAwesomeIcon icon={faCheck} className="text-xs" /> Approve
                    </button>
                    <button onClick={() => { setApproveModal({ record: viewModal, action: "REJECTED" }); setViewModal(null); setAdminRemark(""); }}
                      className="flex-1 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-100 transition flex items-center justify-center gap-2">
                      <FontAwesomeIcon icon={faBan} className="text-xs" /> Reject
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </RouteGuard>
  );
};

const LeavePage = () => (
  <Suspense fallback={<Loader />}>
    <LeaveManagementPage />
  </Suspense>
);

export default LeavePage;