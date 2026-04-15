"use client";

import {
  Suspense, useCallback, useEffect, useMemo, useRef, useState,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit, faEye, faTrashCan, faPlus, faSearch, faTimes, faCalendarAlt,
  faRotateLeft, faBan, faFlag, faPaperclip, faListCheck, faComment,
  faClock, faXmark, faChevronRight, faFilter, faTableList, faKaaba,
  faCheck, faGripVertical, faChevronDown, faLock, faUser, faUsers,
} from "@fortawesome/free-solid-svg-icons";

import DeleteModal         from "../../components/deletemodel";
import RouteGuard          from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions }  from "../../contexts/permissionContext";
import Loader              from "../../components/loader";
import TaskModal           from "../../components/createTaskModal";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Pagination          from "../../components/pagination";
import { usePersistentPage }   from "../../hooks/usePersistentPage";
import usePersistentState  from "../../hooks/usePersistentState";
import apiClient           from "../../utils/apiClient";
import StatusModal         from "@/app/components/statusModal";
import { AnimatePresence, motion } from "framer-motion";
import { io }              from "socket.io-client";
import ReopenTaskModal     from "@/app/components/ReopenTaskModal";
import BlockTaskModal      from "@/app/components/BlockTaskModal";
import DeadlineChangeModal from "../../components/deadlineChangeModal";
import toast               from "react-hot-toast";

// ─── Board: 3 columns only (Pending | In Progress+Review | Done+Overdue removed, Overdue kept)
// Removed: Review, Blocked → merged for board display
// FIX: 3 cols fit perfectly beside sidebar without overflow
const KANBAN_COLUMNS = [
  { key: "PENDING",  label: "Pending",     color: "bg-slate-400",   border: "border-slate-200",  header: "bg-slate-100"  },
  { key: "PROGRESS", label: "In Progress", color: "bg-blue-500",    border: "border-blue-200",   header: "bg-blue-50"    },
  { key: "DONE",     label: "Done",        color: "bg-emerald-500", border: "border-emerald-200",header: "bg-emerald-50" },
  { key: "OVERDUE",  label: "Overdue",     color: "bg-red-600",     border: "border-red-200",    header: "bg-red-50"     },
];

// Map every DB status → board column key
const toBoardCol = (s: string) => {
  if (["PENDING"].includes(s))                          return "PENDING";
  if (["PROGRESS","IN_PROGRESS","REVIEW","BLOCKED"].includes(s)) return "PROGRESS";
  if (["DONE"].includes(s))                             return "DONE";
  if (["OVERDUE"].includes(s))                          return "OVERDUE";
  return "PENDING";
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  PENDING:     { label: "Pending",     color: "text-slate-500",   bg: "bg-slate-100",   dot: "bg-slate-400"   },
  IN_PROGRESS: { label: "In Progress", color: "text-blue-600",    bg: "bg-blue-50",     dot: "bg-blue-500"    },
  PROGRESS:    { label: "In Progress", color: "text-blue-600",    bg: "bg-blue-50",     dot: "bg-blue-500"    },
  REVIEW:      { label: "Review",      color: "text-amber-600",   bg: "bg-amber-50",    dot: "bg-amber-400"   },
  BLOCKED:     { label: "Blocked",     color: "text-rose-600",    bg: "bg-rose-50",     dot: "bg-rose-500"    },
  DONE:        { label: "Done",        color: "text-emerald-600", bg: "bg-emerald-50",  dot: "bg-emerald-500" },
  OVERDUE:     { label: "Overdue",     color: "text-red-700",     bg: "bg-red-50",      dot: "bg-red-600"     },
};

const PRIORITY_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  HIGH:   { label: "High",   color: "text-rose-600",    bg: "bg-rose-50",    border: "border-rose-200"    },
  MEDIUM: { label: "Medium", color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-200"   },
  LOW:    { label: "Low",    color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
};

const SUBTASK_STATUSES = [
  { key: "PENDING",  label: "Pending",     dot: "bg-slate-400"   },
  { key: "PROGRESS", label: "In Progress", dot: "bg-blue-500"    },
  { key: "REVIEW",   label: "Review",      dot: "bg-amber-400"   },
  { key: "BLOCKED",  label: "Blocked",     dot: "bg-rose-500"    },
  { key: "DONE",     label: "Done",        dot: "bg-emerald-500" },
];

const fmtDate = (d: string) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

const dueCls = (dueDate: string | null, status: string) => {
  if (!dueDate) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d   = new Date(dueDate);
  const due = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (status === "DONE") return { label, cls: "text-gray-400" };
  if (diff < 0)   return { label,          cls: "text-red-600 font-semibold" };
  if (diff === 0) return { label: "Today",    cls: "text-amber-600 font-semibold" };
  if (diff === 1) return { label: "Tomorrow", cls: "text-amber-500" };
  return { label, cls: "text-gray-500" };
};

// ─── Shared Atoms ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }: { status: string }) => {
  const c = STATUS_CFG[status] || STATUS_CFG.PENDING;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${c.color} ${c.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />{c.label}
    </span>
  );
};

const PriorityBadge = ({ priority }: { priority: string }) => {
  const c = PRIORITY_CFG[priority?.toUpperCase()] || PRIORITY_CFG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${c.color} ${c.bg} ${c.border}`}>
      <FontAwesomeIcon icon={faFlag} className="text-[9px]" />{c.label}
    </span>
  );
};

const AVATAR_COLORS = ["bg-violet-500","bg-blue-500","bg-emerald-500","bg-amber-500","bg-rose-500","bg-indigo-500","bg-teal-500","bg-pink-500"];
const Avatar = ({ name, size = "sm" }: { name: string; size?: "sm"|"md"|"lg" }) => {
  const initials = (name || "?").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  const color    = AVATAR_COLORS[(initials.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  const sz = size === "lg" ? "w-9 h-9 text-sm" : size === "md" ? "w-7 h-7 text-xs" : "w-6 h-6 text-[10px]";
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`} title={name}>
      {initials}
    </div>
  );
};

const ProgressBar = ({ status }: { status: string }) => {
  const MAP: Record<string,{pct:number;color:string}> = {
    PENDING:{pct:0,color:"bg-slate-300"},PROGRESS:{pct:50,color:"bg-blue-500"},
    IN_PROGRESS:{pct:50,color:"bg-blue-500"},REVIEW:{pct:75,color:"bg-amber-400"},
    BLOCKED:{pct:50,color:"bg-rose-500"},DONE:{pct:100,color:"bg-emerald-500"},OVERDUE:{pct:100,color:"bg-red-600"},
  };
  const { pct, color } = MAP[status] || MAP.PENDING;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-7 text-right">{pct}%</span>
    </div>
  );
};

// ─── SubtaskList ──────────────────────────────────────────────────────────────
// FIX: Per-subtask permission — only the specific subtask's assignee (or admin / main task owner) can change it
const SubtaskList = ({
  subtasks, taskId, viewerId, isAdmin, isMainTaskOwner, onSubtaskUpdated,
}: {
  subtasks: any[]; taskId: string;
  viewerId: string; isAdmin: boolean; isMainTaskOwner: boolean;
  onSubtaskUpdated: (u: any[]) => void;
}) => {
  const [openPopover, setOpenPopover] = useState<number | null>(null);
  const [saving,      setSaving]      = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpenPopover(null);
    };
    if (openPopover !== null) document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [openPopover]);

  const changeStatus = async (i: number, newStatus: string) => {
    setSaving(true);
    try {
      const updated = subtasks.map((s, idx) =>
        idx === i ? { ...s, status: newStatus, completed: newStatus === "DONE" } : s
      );
      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });
      onSubtaskUpdated(updated);
      toast.success(`Subtask → ${newStatus}`);
    } catch { toast.error("Failed to update subtask"); }
    finally { setSaving(false); setOpenPopover(null); }
  };

  const doneCount = subtasks.filter(s => s.status === "DONE" || s.completed).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
          <FontAwesomeIcon icon={faListCheck} />Subtasks
        </p>
        <span className="text-xs text-gray-400">{doneCount}/{subtasks.length}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div className="h-full bg-emerald-500 transition-all duration-700"
          style={{ width: `${subtasks.length ? (doneCount / subtasks.length) * 100 : 0}%` }} />
      </div>
      <div className="space-y-1.5">
        {subtasks.map((s, i) => {
          const done   = s.status === "DONE" || s.completed;
          const stKey  = s.status || (done ? "DONE" : "PENDING");
          const stCfg  = STATUS_CFG[stKey] || STATUS_CFG.PENDING;
          const dueInf = s.dueDate ? dueCls(new Date(s.dueDate).toISOString().split("T")[0], stKey) : null;
          const assigneeName = s.assignedTo?.name || "";

          // ── KEY FIX: Only THIS subtask's assignee, or admin, or main task owner can edit ──
          const isThisSubtaskAssignee = s.assignedTo?.id === viewerId;
          const canEditThis = isAdmin || isMainTaskOwner || isThisSubtaskAssignee;

          return (
            <div key={i} className="group flex items-start gap-2 py-1.5 px-2 rounded-xl hover:bg-gray-50 transition-colors">
              <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors
                ${done ? "border-emerald-500 bg-emerald-500" : "border-gray-300 group-hover:border-gray-400"}`}>
                {done && (
                  <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className={`text-sm ${done ? "line-through text-gray-400" : "text-gray-700"}`}>
                  {s.name || s.text || s.title}
                </span>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {assigneeName && (
                    <div className="flex items-center gap-1">
                      <Avatar name={assigneeName} size="sm" />
                      <span className="text-[10px] text-gray-400 truncate max-w-[90px]">{assigneeName}</span>
                    </div>
                  )}
                  {dueInf && (
                    <span className={`flex items-center gap-0.5 text-[10px] ${dueInf.cls}`}>
                      <FontAwesomeIcon icon={faCalendarAlt} className="text-[8px]" />{dueInf.label}
                    </span>
                  )}
                </div>
              </div>
              {/* Status: clickable only if canEditThis */}
              {canEditThis ? (
                <div className="relative flex-shrink-0 mt-0.5" ref={openPopover === i ? popRef : undefined}>
                  <button
                    onClick={e => { e.stopPropagation(); setOpenPopover(openPopover === i ? null : i); }}
                    disabled={saving}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-all
                      hover:ring-2 hover:ring-offset-1 hover:ring-indigo-300 ${stCfg.color} ${stCfg.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${stCfg.dot}`} />
                    {stCfg.label}
                    <FontAwesomeIcon icon={faChevronDown} className="text-[8px] opacity-60" />
                  </button>
                  <AnimatePresence>
                    {openPopover === i && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.92, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: -4 }} transition={{ duration: 0.12 }}
                        className="absolute right-0 top-full mt-1.5 z-[100] bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden min-w-[148px]"
                        onClick={e => e.stopPropagation()}>
                        <div className="p-1">
                          {SUBTASK_STATUSES.map(st => (
                            <button key={st.key} onClick={() => changeStatus(i, st.key)} disabled={saving}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left
                                ${stKey === st.key ? "bg-indigo-50 text-indigo-700" : "text-gray-700 hover:bg-gray-50"}`}>
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${st.dot}`} />
                              {st.label}
                              {stKey === st.key && <FontAwesomeIcon icon={faCheck} className="ml-auto text-indigo-600 text-xs" />}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                /* Read-only badge with lock icon */
                <div title="Only the assigned employee can change this status"
                  className={`flex-shrink-0 mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-not-allowed opacity-70 ${stCfg.color} ${stCfg.bg}`}>
                  <FontAwesomeIcon icon={faLock} className="text-[7px] opacity-60" />
                  {stCfg.label}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── View Selector ────────────────────────────────────────────────────────────
const ViewSelector = ({
  employees,
  viewingId,
  viewingName,
  onSelect,
  isAdmin,
}: {
  employees: { label: string; value: string }[];
  viewingId: string;
  viewingName: string;
  onSelect: (id: string, name: string) => void;
  isAdmin: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // Filter employees based on search
  const filteredEmployees = useMemo(() => {
    if (!searchTerm.trim()) return employees;
    const term = searchTerm.toLowerCase().trim();
    return employees.filter(emp =>
      emp.label.toLowerCase().includes(term)
    );
  }, [employees, searchTerm]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSearchTerm(""); // Clear search when closing
      }
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  if (!isAdmin) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium border border-indigo-100">
        <FontAwesomeIcon icon={faUser} className="text-xs" />
        <span>Me</span>
      </div>
    );
  }

  const currentLabel = viewingId === "all" 
    ? "All Employees" 
    : viewingId === "me" 
      ? "Me" 
      : viewingName;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 hover:border-indigo-300 text-sm font-medium text-gray-700 rounded-lg transition shadow-sm min-w-[160px]"
      >
        <FontAwesomeIcon icon={faUsers} className="text-xs text-gray-400 flex-shrink-0" />
        <span className="truncate">{currentLabel}</span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`text-[10px] text-gray-400 transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 top-full mt-1.5 z-[200] bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden w-[280px]"
          >
            {/* Search Bar */}
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search employee..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200"
                  autoFocus
                />
              </div>
            </div>

            {/* Dropdown Content */}
            <div className="max-h-72 overflow-y-auto p-1">
              {/* All Employees Option */}
              <button
                onClick={() => {
                  onSelect("all", "All Employees");
                  setOpen(false);
                  setSearchTerm("");
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors hover:bg-gray-50 ${viewingId === "all" ? "bg-indigo-50 text-indigo-700" : "text-gray-700"}`}
              >
                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <FontAwesomeIcon icon={faUsers} className="text-[10px] text-gray-600" />
                </div>
                All Employees
                {viewingId === "all" && (
                  <FontAwesomeIcon icon={faCheck} className="ml-auto text-indigo-600" />
                )}
              </button>

              {/* Me Option */}
              <button
                onClick={() => {
                  onSelect("me", "Me");
                  setOpen(false);
                  setSearchTerm("");
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors hover:bg-gray-50 ${viewingId === "me" ? "bg-indigo-50 text-indigo-700" : "text-gray-700"}`}
              >
                <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                  <FontAwesomeIcon icon={faUser} className="text-[10px] text-indigo-600" />
                </div>
                Me
                {viewingId === "me" && (
                  <FontAwesomeIcon icon={faCheck} className="ml-auto text-indigo-600" />
                )}
              </button>

              {filteredEmployees.length > 0 && <div className="border-t border-gray-100 my-1" />}

              {/* Employee List */}
              {filteredEmployees.map((emp) => (
                <button
                  key={emp.value}
                  onClick={() => {
                    onSelect(emp.value, emp.label);
                    setOpen(false);
                    setSearchTerm("");
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-colors hover:bg-gray-50 ${viewingId === emp.value ? "bg-indigo-50 text-indigo-700" : "text-gray-700"}`}
                >
                  <Avatar name={emp.label} size="sm" />
                  <span className="truncate flex-1">{emp.label}</span>
                  {viewingId === emp.value && (
                    <FontAwesomeIcon icon={faCheck} className="ml-auto text-indigo-600 flex-shrink-0" />
                  )}
                </button>
              ))}

              {filteredEmployees.length === 0 && searchTerm && (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No employee found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const AdminBanner = ({ viewingId, viewingName }: { viewingId: string; viewingName: string }) => (
  <div className="bg-amber-50 border-b border-amber-100 px-4 sm:px-6 py-2 flex items-center gap-2">
    <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider bg-amber-100 px-2 py-0.5 rounded-md">Admin Mode</span>
    <span className="text-xs text-amber-700">
      Viewing tasks for <span className="font-semibold">{viewingId === "all" ? "All Employees" : viewingName}</span>
    </span>
  </div>
);

// ─── Kanban Card ──────────────────────────────────────────────────────────────
const KanbanCard = ({ task, onOpen, isDragging, canDrag }: any) => {
  const subtasks: any[] = task.subtasks || [];
  const done    = subtasks.filter((s: any) => s.status === "DONE" || s.completed).length;
  const dueInf  = dueCls(task.dueDate, task.status);
  const stCfg   = STATUS_CFG[task.status] || STATUS_CFG.PENDING;

  return (
    <div onClick={() => onOpen(task)}
      className={`bg-white rounded-lg border shadow-sm p-2 cursor-pointer select-none transition-all duration-150 group relative
        ${isDragging ? "shadow-xl shadow-blue-200/50 border-blue-300 rotate-1 scale-[1.02]" : "hover:shadow-md hover:border-indigo-200"} border-gray-100`}>
      {!canDrag && (
        <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-40 transition-opacity">
          <FontAwesomeIcon icon={faLock} className="text-[9px] text-gray-400" />
        </div>
      )}
      {/* Show real status badge on card so user knows if it's Review/Blocked even in merged column */}
      {["REVIEW","BLOCKED"].includes(task.status) && (
        <div className="mb-1">
          <StatusBadge status={task.status} />
        </div>
      )}
      <div className="mb-1.5"><PriorityBadge priority={task.priority || "MEDIUM"} /></div>
      <p className="text-xs font-semibold text-gray-800 leading-snug mb-1.5 line-clamp-2 group-hover:text-indigo-700 transition-colors pr-2">
        {task.name}
      </p>
      {subtasks.length > 0 && (
        <div className="mb-1.5">
          <span className="text-[9px] text-gray-400">{done}/{subtasks.length} subtasks</span>
          <div className="h-0.5 bg-gray-100 rounded-full overflow-hidden mt-0.5">
            <div className={`h-full transition-all ${done === subtasks.length ? "bg-emerald-500" : "bg-blue-400"}`}
              style={{ width: `${subtasks.length ? (done / subtasks.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}
      <div className="flex items-center justify-between mt-1">
        <div>
          {task.employee?.name ? <Avatar name={task.employee.name} size="sm" /> : <span className="text-[9px] text-gray-300">Unassigned</span>}
        </div>
        <div className="flex items-center gap-1.5">
          {task.remark?.length > 0     && <FontAwesomeIcon icon={faComment}   className="text-[9px] text-gray-300" />}
          {task.attachments?.length > 0 && <FontAwesomeIcon icon={faPaperclip} className="text-[9px] text-gray-300" />}
          {dueInf && (
            <span className={`text-[9px] flex items-center gap-0.5 ${dueInf.cls}`}>
              <FontAwesomeIcon icon={faCalendarAlt} className="text-[8px]" />{dueInf.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Kanban Column ────────────────────────────────────────────────────────────
const KanbanColumn = ({ col, tasks, onOpen, onDragStart, onDragOver, onDrop, dragOverCol, draggingId, boardContext }: any) => {
  const isOver = dragOverCol === col.key;
  return (
    <div
      className={`flex flex-col rounded-xl border-2 transition-all duration-200 min-w-0
        ${isOver && col.key !== "OVERDUE" ? `${col.border} shadow-md` : "border-transparent bg-gray-50/50"}`}

      
      onDragOver={e => { e.preventDefault(); onDragOver(col.key); }}
      onDrop={e => { e.preventDefault(); onDrop(col.key); }}>
      <div className={`flex items-center gap-1.5 px-3 py-2 rounded-t-xl ${col.header}`}>
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${col.color}`} />
        <span className="text-xs font-bold text-gray-700 truncate">{col.label}</span>
        {/* show sub-labels for merged cols */}
        {col.key === "PROGRESS" && <span className="text-[9px] text-gray-400 truncate">incl. Review & Blocked</span>}
        <span className="ml-auto text-[10px] font-semibold text-gray-400 bg-white/70 px-1.5 py-0.5 rounded-full flex-shrink-0">{tasks.length}</span>
      </div>
      <div className={`flex-1 p-1.5 space-y-1.5 overflow-y-auto transition-colors ${isOver && col.key !== "OVERDUE" ? "bg-blue-50/30" : ""}`}
        style={{ minHeight: 60, maxHeight: 420 }}>
        {isOver && col.key !== "OVERDUE" && tasks.length === 0 && (
          <div className="h-12 rounded-lg border-2 border-dashed border-blue-300 flex items-center justify-center">
            <span className="text-[10px] text-blue-400 font-medium">Drop here</span>
          </div>
        )}
        {tasks.map((task: any) => {
          const isAdm  = boardContext?.viewer?.role === "ADMIN";
          const isOwn  = task.employee?.id === boardContext?.viewer?.id;
          const hasST  = (task.subtasks || []).some((st: any) => st?.assignedTo?.id === boardContext?.viewer?.id);
          const canDrag = isAdm || isOwn || hasST;
          return (
            <div key={task._id} draggable={canDrag}
              onDragStart={e => {
                if (!canDrag) { e.preventDefault(); return; }
                e.dataTransfer.effectAllowed = "move";
                onDragStart(task._id, task.status);
              }}>
              <KanbanCard task={task} onOpen={onOpen} isDragging={draggingId === task._id} canDrag={canDrag} />
            </div>
          );
        })}
        {!isOver && tasks.length === 0 && (
          <div className="h-10 rounded-lg border border-dashed border-gray-200 flex items-center justify-center">
            <span className="text-[10px] text-gray-300">No tasks</span>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Task Detail Panel ────────────────────────────────────────────────────────
const TaskDetailPanel = ({
  task, onClose, onEdit, onDelete, onReopen, onStatusChange,
  onRemarkSave, onDeadlineChange, permissions, boardContext, employees = [],
}: any) => {
  const [remarkInput,  setRemarkInput]  = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText,  setEditingText]  = useState("");
  const [savingRemark, setSavingRemark] = useState(false);
  const [showFullModal,setShowFullModal]= useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [subtaskInput,    setSubtaskInput]    = useState("");
const [subtaskAssignee, setSubtaskAssignee] = useState("");
const [subtaskDue,      setSubtaskDue]      = useState("");
const [savingSubtask,   setSavingSubtask]   = useState(false);



  if (!task) return null;

  const viewerId        = boardContext?.viewer?.id;
  const isAdm           = boardContext?.viewer?.role === "ADMIN";
  const isOwn           = task.employee?.id === viewerId;
  const hasST           = (task.subtasks || []).some((st: any) => st?.assignedTo?.id === viewerId);
  const canEdit         = isAdm || isOwn;
  // Panel is visible to admin, main assignee, OR anyone with a subtask on this task
  // (FIX: Neha sees full task because she has a subtask)

  const remarks: string[]      = task.remark || [];
  const remarkDates: string[]  = task.remarkUpdatedAt || [];
  const subtasks: any[]        = task.subtasks || [];

  const handleAdd = async () => {
    const t = remarkInput.trim(); if (!t) return;
    setSavingRemark(true);
    await onRemarkSave(task, [...remarks, t], [...remarkDates, new Date().toISOString()]);
    setRemarkInput(""); setSavingRemark(false);
  };
  const handleEditSave = async (i: number) => {
    const t = editingText.trim(); if (!t) return;
    setSavingRemark(true);
    await onRemarkSave(task, remarks.map((r, j) => j === i ? t : r), remarkDates.map((d, j) => j === i ? new Date().toISOString() : d));
    setEditingIndex(null); setEditingText(""); setSavingRemark(false);
  };
  const handleDel = async (i: number) => {
    setSavingRemark(true);
    await onRemarkSave(task, remarks.filter((_, j) => j !== i), remarkDates.filter((_, j) => j !== i));
    setSavingRemark(false);
  };


  const handleAddSubtask = async () => {
  const name = subtaskInput.trim();
  if (!name) return;
  setSavingSubtask(true);
  const newSubtask: any = {
    name,
    status: "PENDING",
    completed: false,
    ...(subtaskAssignee ? { assignedTo: { id: subtaskAssignee, name: employees?.find((e: any) => e.value === subtaskAssignee)?.label || subtaskAssignee } } : {}),
    ...(subtaskDue ? { dueDate: new Date(subtaskDue).toISOString() } : {}),
  };
  const updatedSubtasks = [...subtasks, newSubtask];
  await onRemarkSave(task, task.remark || [], task.remarkUpdatedAt, updatedSubtasks);
  setSubtaskInput(""); setSubtaskAssignee(""); setSubtaskDue("");
  setSavingSubtask(false);
};

  // Shared info block used in both panel and full modal
  const InfoBlock = () => (
    <>
      <div>
        <h2 className="text-xl font-semibold text-gray-900 leading-snug">{task.name}</h2>
        {task.desc && <p className="mt-2 text-sm text-gray-500 leading-relaxed">{task.desc}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Assignee</p>
          {task.employee?.name
            ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} size="md" /><span className="text-sm font-medium text-gray-700">{task.employee.name}</span></div>
            : <span className="text-sm text-gray-400">Unassigned</span>}
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Due Date</p>
          <div className={`flex items-center gap-1.5 text-sm ${canEdit ? "text-gray-700" : "text-gray-400"}`}>
            <FontAwesomeIcon icon={canEdit ? faCalendarAlt : faLock} className="text-xs opacity-60" />
            {task.dueDate ? fmtDate(task.dueDate) : "No due date"}
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Status</p>
          {canEdit
            ? <button onClick={() => onStatusChange(task)} className="hover:opacity-80 transition"><StatusBadge status={task.status} /></button>
            : <StatusBadge status={task.status} />}
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Priority</p>
          <PriorityBadge priority={task.priority || "MEDIUM"} />
        </div>
        {task.statusUpdatedAt && (
          <div className="space-y-1 col-span-2">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Last Updated</p>
            <div className="flex items-center gap-1.5 text-sm text-gray-700">
              <FontAwesomeIcon icon={faClock} className="text-gray-400 text-xs" />{fmtDate(task.statusUpdatedAt)}
            </div>
          </div>
        )}
      </div>
      <div>
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Progress</p>
        <ProgressBar status={task.status} />
      </div>
      {subtasks.length > 0 && (
        <SubtaskList
          subtasks={subtasks} taskId={task._id}
          viewerId={viewerId} isAdmin={isAdm} isMainTaskOwner={isOwn}
          onSubtaskUpdated={updated => onRemarkSave(task, task.remark || [], task.remarkUpdatedAt, updated)}
        />
      )}
      {task.blockedReason && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-rose-600 uppercase tracking-wide mb-1 flex items-center gap-1.5"><FontAwesomeIcon icon={faBan} />Blocked Reason</p>
          <p className="text-sm text-rose-700">{task.blockedReason}</p>
          {task.blockedBy?.employeeName && <p className="text-xs text-rose-400 mt-1">By {task.blockedBy.employeeName}</p>}
        </div>
      )}
      {task.reopenReason && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wide mb-1 flex items-center gap-1.5"><FontAwesomeIcon icon={faRotateLeft} />Reopen Reason</p>
          <p className="text-sm text-emerald-700">{task.reopenReason}</p>
        </div>
      )}
      {task.attachments?.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faPaperclip} />Attachments ({task.attachments.length})</p>
          <div className="space-y-1">
            {task.attachments.map((att: string, i: number) => (
              <a key={i} href={att} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition">
                <FontAwesomeIcon icon={faPaperclip} className="text-xs" />Attachment {i + 1}
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <AnimatePresence>
      <motion.div key="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 top-14 bg-black/20 backdrop-blur-[2px] z-40" onClick={onClose} />
      <motion.div key="pn" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed top-14 right-0 h-[calc(100%-3.5rem)] w-full max-w-[560px] bg-white shadow-2xl z-50 flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={task.status} /><PriorityBadge priority={task.priority || "MEDIUM"} />
          </div>
          <div className="flex items-center gap-1">
            {canEdit && checkButtonVisibility(permissions, "taskmanage", "edit") && (
              <button onClick={() => onEdit(task)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><FontAwesomeIcon icon={faEdit} /></button>
            )}
           {isAdm && checkButtonVisibility(permissions, "taskmanage", "delete") && (
  <button 
    onClick={() => {
      onDelete(task);        // This will now close panel + show modal
    }}
    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
    title="Delete Task"
  >
    <FontAwesomeIcon icon={faTrashCan} />
  </button>
)}
            {task.status === "DONE" && isAdm && (
              <button onClick={() => onReopen(task)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Reopen"><FontAwesomeIcon icon={faRotateLeft} /></button>
            )}
            {isOwn && !["DONE","OVERDUE"].includes(task.status) && (
              <button onClick={() => onDeadlineChange(task)} className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition" title="Request deadline change"><FontAwesomeIcon icon={faClock} /></button>
            )}
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition ml-1"><FontAwesomeIcon icon={faXmark} /></button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <InfoBlock />
        
        {/* ── Add Subtask ── */}
{canEdit && (
  <div>
    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
      <FontAwesomeIcon icon={faListCheck} />Add Subtask
    </p>
    <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all bg-white">
      {/* Subtask name input */}
      <input
        type="text"
        value={subtaskInput}
        onChange={e => setSubtaskInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") handleAddSubtask(); }}
        placeholder="Subtask name… (Enter to add)"
        className="w-full text-sm text-gray-700 px-4 pt-3 pb-2 focus:outline-none bg-white placeholder-gray-400"
      />
      {/* Assignee + Due date row */}
      <div className="flex items-center gap-2 px-3 pb-2 border-t border-gray-100 pt-2 flex-wrap">
        {/* Assignee dropdown */}
        <div className="flex items-center gap-1.5 flex-1 min-w-[120px]">
          <FontAwesomeIcon icon={faUser} className="text-gray-300 text-[10px] flex-shrink-0" />
          <select
            value={subtaskAssignee}
            onChange={e => setSubtaskAssignee(e.target.value)}
            className="text-xs text-gray-600 bg-transparent border-none outline-none flex-1 cursor-pointer"
          >
            <option value="">Assign to…</option>
            {employees.map((emp: any) => (
              <option key={emp.value} value={emp.value}>{emp.label}</option>
            ))}
          </select>
        </div>
        {/* Due date */}
        <div className="flex items-center gap-1.5">
          <FontAwesomeIcon icon={faCalendarAlt} className="text-gray-300 text-[10px]" />
          <input
            type="date"
            value={subtaskDue}
            onChange={e => setSubtaskDue(e.target.value)}
            className="text-xs text-gray-600 bg-transparent border-none outline-none cursor-pointer"
          />
        </div>
        {/* Add button */}
        <button
          onClick={handleAddSubtask}
          disabled={!subtaskInput.trim() || savingSubtask}
          className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition flex-shrink-0"
        >
          {savingSubtask ? "Adding…" : "Add"}
        </button>
      </div>
    </div>
  </div>
)}

          {/* Remarks */}
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5"><FontAwesomeIcon icon={faComment} />Remarks</p>
            <div className="space-y-2 mb-3">
              {remarks.length === 0 && <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-400">No remarks yet</div>}
              {remarks.map((r, i) => (
                <div key={i} className="group bg-gray-50 hover:bg-gray-100/80 rounded-xl px-4 py-3 transition-colors">
                  {editingIndex === i ? (
                    <div className="space-y-2">
                      <textarea autoFocus value={editingText} onChange={e => setEditingText(e.target.value)} rows={2}
                        className="w-full text-sm text-gray-700 bg-white border border-indigo-300 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                      <div className="flex gap-2">
                        <button onClick={() => handleEditSave(i)} disabled={savingRemark}
                          className="px-3 py-1 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition">{savingRemark ? "Saving…" : "Save"}</button>
                        <button onClick={() => { setEditingIndex(null); setEditingText(""); }}
                          className="px-3 py-1 text-gray-500 text-xs font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-700 leading-relaxed">{r}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        {remarkDates[i] ? <p className="text-xs text-gray-400">{fmtDate(remarkDates[i])}</p> : <span />}
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingIndex(i); setEditingText(r); }}
                            className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition"><FontAwesomeIcon icon={faEdit} className="text-[10px]" /></button>
                          <button onClick={() => handleDel(i)}
                            className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"><FontAwesomeIcon icon={faTrashCan} className="text-[10px]" /></button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
              <textarea ref={textareaRef} value={remarkInput} onChange={e => setRemarkInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleAdd(); }}
                placeholder="Add a remark… (Ctrl+Enter to save)" rows={2}
                className="w-full text-sm text-gray-700 px-4 pt-3 pb-1 resize-none focus:outline-none bg-white placeholder-gray-400" />
              <div className="flex items-center justify-end px-3 pb-2 bg-white">
                <button onClick={handleAdd} disabled={!remarkInput.trim() || savingRemark}
                  className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition">
                  {savingRemark ? "Saving…" : "Add"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-3 bg-gray-50/50 flex-shrink-0">
          <button onClick={() => setShowFullModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-xl transition">
            <FontAwesomeIcon icon={faEye} />View Full Details<FontAwesomeIcon icon={faChevronRight} className="text-xs" />
          </button>
        </div>
      </motion.div>

      {/* Full Detail Modal */}
      <AnimatePresence>
        {showFullModal && (
          <>
            <motion.div key="fm-ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]" onClick={() => setShowFullModal(false)} />
            <motion.div key="fm" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="fixed inset-0 m-auto z-[70] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              style={{ maxWidth: 780, maxHeight: "88vh", height: "fit-content" }} onClick={e => e.stopPropagation()}>
              <div className="flex items-start justify-between px-7 py-5 border-b border-gray-100">
                <div className="flex-1 min-w-0 pr-4">
                  <h2 className="text-xl font-bold text-gray-900">{task.name}</h2>
                  {task.desc && <p className="mt-1 text-sm text-gray-500 leading-relaxed">{task.desc}</p>}
                </div>
                <button onClick={() => setShowFullModal(false)} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition flex-shrink-0"><FontAwesomeIcon icon={faXmark} /></button>
              </div>
              <div className="overflow-y-auto flex-1 px-7 py-6 space-y-6">
                <div className="flex flex-wrap gap-2"><StatusBadge status={task.status} /><PriorityBadge priority={task.priority || "MEDIUM"} /></div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-1.5">Assignee</p>
                    {task.employee?.name ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} size="md" /><span className="text-sm text-gray-700">{task.employee.name}</span></div> : <span className="text-sm text-gray-400">Unassigned</span>}</div>

                    {/* Assigned By (NEW) */}
      <div className="space-y-1">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Assigned By</p>
        {task.by?.employeeName || task.createdBy?.name ? (
          <div className="flex items-center gap-2">
            <Avatar 
              name={task.by?.employeeName || task.createdBy?.name || "Unknown"} 
              size="md" 
            />
            <span className="text-sm font-medium text-gray-700">
              {task.by?.employeeName || task.createdBy?.name || "Unknown"}
            </span>
          </div>
        ) : (
          <span className="text-sm text-gray-400">—</span>
        )}
      </div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-1.5">Due Date</p>
                    <div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faCalendarAlt} className="text-[11px] text-gray-400" />{task.dueDate ? fmtDate(task.dueDate) : "—"}</div></div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-1.5">Last Updated</p>
                    <div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faClock} className="text-[11px] text-gray-400" />{task.statusUpdatedAt ? fmtDate(task.statusUpdatedAt) : "—"}</div></div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-1.5">Progress</p><ProgressBar status={task.status} /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-5">
                    {subtasks.length > 0 && (
                      <SubtaskList subtasks={subtasks} taskId={task._id}
                        viewerId={viewerId} isAdmin={isAdm} isMainTaskOwner={isOwn}
                        onSubtaskUpdated={updated => onRemarkSave(task, task.remark || [], task.remarkUpdatedAt, updated)} />
                    )}
                    {task.attachments?.length > 0 && (
                      <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faPaperclip} />Attachments</p>
                        <div className="space-y-1">{task.attachments.map((att: string, i: number) => (
                          <a key={i} href={att} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition">
                            <FontAwesomeIcon icon={faPaperclip} className="text-xs" />Attachment {i + 1}</a>
                        ))}</div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-4">
                    {task.blockedReason && <div className="bg-rose-50 border border-rose-100 rounded-xl p-4"><p className="text-[11px] font-semibold text-rose-600 uppercase mb-1">Blocked Reason</p><p className="text-sm text-rose-700">{task.blockedReason}</p></div>}
                    {task.reopenReason  && <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4"><p className="text-[11px] font-semibold text-emerald-600 uppercase mb-1">Reopen Reason</p><p className="text-sm text-emerald-700">{task.reopenReason}</p></div>}
                    <div><p className="text-[11px] font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faComment} />Remarks</p>
                      {remarks.length > 0
                        ? <div className="space-y-2">{remarks.map((r, i) => (<div key={i} className="bg-gray-50 rounded-xl px-4 py-3"><p className="text-sm text-gray-700">{r}</p>{remarkDates[i] && <p className="text-xs text-gray-400 mt-1">{fmtDate(remarkDates[i])}</p>}</div>))}</div>
                        : <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-400">No remarks yet</div>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 px-7 py-4 bg-gray-50/40 flex items-center justify-between">
                <div className="flex gap-2">
                  {canEdit && checkButtonVisibility(permissions, "taskmanage", "edit") && (
                    <button onClick={() => { setShowFullModal(false); onEdit(task); }}
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"><FontAwesomeIcon icon={faEdit} className="text-xs" />Edit Task</button>
                  )}
                  {canEdit && (
                    <button onClick={() => { setShowFullModal(false); onStatusChange(task); }}
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition">Change Status</button>
                  )}
                </div>
                <button onClick={() => setShowFullModal(false)} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition">Close</button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </AnimatePresence>
  );
};

// ─── List Row ─────────────────────────────────────────────────────────────────
const TaskRow = ({ task, onOpen, onEdit, onDelete, onStatusChange, onReopen, permissions, index, boardContext }: any) => {
  const subtasks: any[] = task.subtasks || [];
  const doneST   = subtasks.filter(s => s.status === "DONE" || s.completed).length;
  const viewerId = boardContext?.viewer?.id;
  const isAdm    = boardContext?.viewer?.role === "ADMIN";
  const isOwn    = task.employee?.id === viewerId;
  const hasST    = subtasks.some(st => st?.assignedTo?.id === viewerId);
  const canAct   = isAdm || isOwn;
  const dueInf   = dueCls(task.dueDate, task.status);

  return (
    <motion.tr initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.3), duration: 0.2 }}
      className="group border-b border-gray-50 hover:bg-gray-50/70 transition-colors cursor-pointer" onClick={() => onOpen(task)}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_CFG[task.status]?.dot || "bg-gray-300"}`} />
          <span className="text-sm font-medium text-gray-800 truncate max-w-[180px] group-hover:text-indigo-700 transition-colors">{task.name}</span>
          {subtasks.length > 0 && <span className="flex items-center gap-0.5 text-[11px] text-gray-400 flex-shrink-0"><FontAwesomeIcon icon={faListCheck} className="text-[9px]" />{doneST}/{subtasks.length}</span>}
          {hasST && !isOwn && <span className="text-[10px] text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded font-medium flex-shrink-0">subtask</span>}
          {task.remark?.length > 0     && <FontAwesomeIcon icon={faComment}   className="text-[10px] text-gray-300 flex-shrink-0" />}
          {task.attachments?.length > 0 && <FontAwesomeIcon icon={faPaperclip} className="text-[10px] text-gray-300 flex-shrink-0" />}
        </div>
      </td>
      <td className="px-4 py-3">
        {task.employee?.name ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} /><span className="text-sm text-gray-600 hidden xl:block truncate max-w-[100px]">{task.employee.name}</span></div> : <span className="text-sm text-gray-300">—</span>}
      </td>
      <td className="px-4 py-3" onClick={e => { e.stopPropagation(); if (canAct || hasST) onStatusChange(task); }}>
        <StatusBadge status={task.status} />
      </td>
      <td className="px-4 py-3"><PriorityBadge priority={task.priority || "MEDIUM"} /></td>
      <td className="px-4 py-3">
        {dueInf ? <div className={`flex items-center gap-1.5 text-sm ${dueInf.cls}`}><FontAwesomeIcon icon={faCalendarAlt} className="text-[11px] opacity-60" />{dueInf.label}</div> : <span className="text-gray-300 text-sm">—</span>}
      </td>
      <td className="px-4 py-3 hidden lg:table-cell"><ProgressBar status={task.status} /></td>
      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canAct && checkButtonVisibility(permissions, "taskmanage", "edit") && (
            <button onClick={() => onEdit(task)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="Edit"><FontAwesomeIcon icon={faEdit} className="text-xs" /></button>
          )}
          {isAdm && checkButtonVisibility(permissions, "taskmanage", "delete") && (
            <button onClick={() => onDelete(task)} className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Delete"><FontAwesomeIcon icon={faTrashCan} className="text-xs" /></button>
          )}
          {isAdm && task.status === "DONE" && (
            <button onClick={() => onReopen(task)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Reopen"><FontAwesomeIcon icon={faRotateLeft} className="text-xs" /></button>
          )}
        </div>
      </td>
    </motion.tr>
  );
};

const StatCard = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="bg-white rounded-xl border border-gray-100 px-4 py-3 shadow-sm">
    <p className="text-xs text-gray-400 font-medium">{label}</p>
    <p className={`text-2xl font-bold mt-0.5 ${color}`}>{value}</p>
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
type ViewMode = "list" | "kanban";
type TaskTab  = "assigned" | "created";

const UnifiedTaskPageContent = () => {
  const { permissions }                             = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();

  const isAdmin = useMemo(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("role") === "ADMIN";
  }, []);

  const [viewingId,   setViewingId]   = useState<string>("me");
  const [viewingName, setViewingName] = useState<string>("Me");
  const [activeTab,   setActiveTab]   = useState<TaskTab>("assigned");

  const boardContext = useMemo(() => ({
    viewer: { id: employeeId, name: employeeName, role: isAdmin ? "ADMIN" : "EMPLOYEE" },
    viewing: viewingId === "me" ? employeeId : viewingId === "all" ? null : viewingId,
    viewingName: viewingId === "me" ? employeeName : viewingName,
    tab: activeTab,
  }), [employeeId, employeeName, isAdmin, viewingId, viewingName, activeTab]);

  const isViewingOthers = isAdmin && viewingId !== "me";
  // The concrete employee ID we are filtering for (null = "all")
  const effectiveId = viewingId === "me" ? employeeId : viewingId === "all" ? null : viewingId;

  // Two separate task arrays: list (paginated) and board (all tasks, no pagination)
  const [listTasks,    setListTasks]    = useState<any[]>([]);
  const [boardTasks,   setBoardTasks]   = useState<any[]>([]);
  const [taskDetail,   setTaskDetail]   = useState<any>(null);
  const [loading,      setLoading]      = useState(false);
  const [boardLoading, setBoardLoading] = useState(false);
  const [panelTask,    setPanelTask]    = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [viewMode,     setViewMode]     = useState<ViewMode>("kanban");
  const [statsData,    setStatsData]    = useState({ total: 0, done: 0, progress: 0, overdue: 0 });

  const [showDeleteModal,   setShowDeleteModal]   = useState(false);
  const [showTaskModal,     setShowTaskModal]     = useState(false);
  const [showStatusModal,   setShowStatusModal]   = useState(false);
  const [showBlockModal,    setShowBlockModal]    = useState(false);
  const [showReopenModal,   setShowReopenModal]   = useState(false);
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
  const [showFilters,       setShowFilters]       = useState(false);

  const [selectedStatus,   setSelectedStatus]   = usePersistentState("tf-status",   "");
  const [selectedPriority, setSelectedPriority] = usePersistentState("tf-priority", "");
  const [dueDateFilter,    setDueDateFilter]    = usePersistentState("tf-due",      "");
  const [searchQuery,      setSearchQuery]      = usePersistentState("tf-search",   "");
  const [employees,        setEmployees]        = useState<{ label: string; value: string }[]>([]);
/*   const [errors, setErrors] = useState<{ name?: string; desc?: string }>({}); */

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit,  setPageLimit]  = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);

  const [draggingId,         setDraggingId]         = useState<string | null>(null);
  const [draggingFromStatus, setDraggingFromStatus] = useState<string | null>(null);
  const [dragOverCol,        setDragOverCol]        = useState<string | null>(null);

  const isOverdue = (task: any) => {
    if (["DONE","OVERDUE","BLOCKED"].includes(task.status)) return false;
    if (!task.dueDate) return false;
    const d  = new Date(task.dueDate);
    const dm = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const tm = new Date(); tm.setHours(0,0,0,0);
    return tm > dm;
  };
  const processTasks = (raw: any[]) => raw.map(t => isOverdue(t) ? { ...t, status: "OVERDUE" } : t);

  const activeFilters = [searchQuery, selectedStatus, selectedPriority, dueDateFilter].filter(Boolean).length;

  // Board groups: map every task to the 4-col board
  const kanbanGroups = useMemo(() => {
    const g: Record<string, any[]> = {};
    KANBAN_COLUMNS.forEach(c => { g[c.key] = []; });
    boardTasks.forEach(t => {
      const k = toBoardCol(t.status);
      g[k].push(t);
    });
    return g;
  }, [boardTasks]);

  // Fetch employees list
  useEffect(() => {
    apiClient.get("/api/employees").then(res => {
      const list = (res.data || []).map((e: any) => ({
        label: e.basicField?.name || e.basicField?.email || "Unknown",
        value: e._id,
      }));
      setEmployees(list.filter(Boolean));
    }).catch(() => setEmployees([]));
  }, []);

  // Socket
  useEffect(() => {
    if (!employeeId) return;
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000");
    socket.on("connect", () => socket.emit("join", employeeId));
    const refresh = () => { fetchListTasks(currentPage); if (viewMode === "kanban") fetchBoardTasks(); };
    ["taskAssigned","task-updated","task-overdue","taskReopened","priorityChanged","newComment","deadlineReminder"]
      .forEach(ev => socket.on(ev, refresh));
    return () => { socket.disconnect(); };
  }, [employeeId, currentPage, viewMode]);

  // Re-fetch whenever anything relevant changes
  useEffect(() => {
    const t = setTimeout(() => {
      fetchListTasks(currentPage);
      if (viewMode === "kanban") fetchBoardTasks();
    }, 300);
    return () => clearTimeout(t);
  }, [currentPage, pageLimit, searchQuery, selectedStatus, selectedPriority, dueDateFilter,
      employeeId, viewingId, activeTab, viewMode]);

  // ── Common filter suffix helper ──────────────────────────────────────────
  const filterSuffix = () => {
    let s = "";
    if (searchQuery)      s += `&search=${encodeURIComponent(searchQuery)}`;
    if (selectedStatus)   s += `&status=${selectedStatus}`;
    if (selectedPriority) s += `&priority=${selectedPriority}`;
    if (dueDateFilter)    s += `&dueDate=${dueDateFilter}`;
    return s;
  };

  // ── Fetch paginated list ─────────────────────────────────────────────────
  const fetchListTasks = async (page = currentPage) => {
    if (!employeeId) return;
    setLoading(true);
    try {
      let url = `/api/tasks?page=${page}&limit=${pageLimit}${filterSuffix()}`;

      if (!isAdmin) {
        // Employee: always scope to self
        if (activeTab === "assigned") url += `&employeeId=${employeeId}`;
        else                          url += `&createdBy=${employeeId}`;
      } else {
        // Admin
        if (viewingId === "all") {
          // No scope filter → backend returns all tasks
          // For "created" tab we pass allCreated flag (backend can choose to ignore if not implemented)
          if (activeTab === "created") url += "&allCreated=1";
        } else {
          // Specific employee (including "me" → admin's own ID)
          const tid = effectiveId!;
          if (activeTab === "assigned") url += `&employeeId=${tid}`;
          else                          url += `&createdBy=${tid}`;
        }
      }

      const res = await apiClient.get(url);
      const t   = processTasks(res.data?.tasks || []);
      setListTasks(t);
      setTotalPages(res.data?.totalPages || 1);
      setTotalTasks(res.data?.totalCount || 0);
      const s = res.data?.stats;
      setStatsData({
        total:    res.data?.totalCount || 0,
        done:     s?.done     || t.filter((x: any) => x.status === "DONE").length,
        progress: ((s?.progress || 0) + (s?.review || 0)) || t.filter((x: any) => ["PROGRESS","IN_PROGRESS","REVIEW"].includes(x.status)).length,
        overdue:  s?.overdue  || t.filter((x: any) => x.status === "OVERDUE").length,
      });
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  // FIX: Board always fetches ALL tasks (limit=999). For admin+specific employee it merges assigned+created.
// ── Fetch ALL tasks for board (respecting tab + viewing mode) ─────────────────
const fetchBoardTasks = async () => {
  if (!employeeId) return;
  setBoardLoading(true);
  try {
    const fs = filterSuffix();   //search/status/priority/due filters
    let url = `/api/tasks?page=1&limit=999${fs}`;

    if (!isAdmin) {
      // Employee view — respect the active tab
      if (activeTab === "assigned") {
        url += `&employeeId=${employeeId}`;
      } else if (activeTab === "created") {
        url += `&createdBy=${employeeId}`;
      } else {
        // fallback: show everything they're involved in
        url += `&employeeId=${employeeId}`;
      }
    } else {
      // Admin logic (your existing code)
      if (viewingId === "all") {
        // no extra param → all tasks
      } else if (activeTab === "assigned") {
        url += `&employeeId=${effectiveId}`;
      } else {
        url += `&createdBy=${effectiveId}`;
      }
    }

    const res = await apiClient.get(url);
    setBoardTasks(processTasks(res.data?.tasks || []));
  } catch (err) {
    console.error("Failed to fetch board tasks", err);
    setBoardTasks([]);
  } finally {
    setBoardLoading(false);
  }
};

  const fetchTaskDetail = async (id: string) => {
    const res = await apiClient.get(`/api/tasks?id=${id}`);
    setTaskDetail(res.data);
  };

  const openStatusModal = (item: any) => {
    const isOwn = item.employee?.id === employeeId;
    const hasST = (item.subtasks || []).some((st: any) => st?.assignedTo?.id === employeeId);
    if (!isAdmin && !isOwn && !hasST) { toast.error("You cannot change status of tasks not assigned to you."); return; }
    if (item.status === "OVERDUE") { toast.error("Overdue task status cannot be changed."); return; }
    if (item.status === "BLOCKED") { toast.error("Blocked task status cannot be changed."); return; }
    setSelectedItem(item); setShowStatusModal(true);
  };

  const refetchAll = () => { fetchListTasks(); if (viewMode === "kanban") fetchBoardTasks(); };

  const handleStatus = async (status: string) => {
    if (!selectedItem) return;
    if (status === "BLOCKED") { setShowStatusModal(false); setShowBlockModal(true); return; }
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, { ...selectedItem, status, statusUpdatedAt: new Date() });
      refetchAll(); setShowStatusModal(false);
      if (panelTask?._id === selectedItem._id) setPanelTask((p: any) => ({ ...p, status }));
    } catch { toast.error("Status update failed"); }
  };

  const handleBlockTask = async (reason: string, responsibleId?: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem, status: "BLOCKED", statusUpdatedAt: new Date().toISOString(),
        blockedReason: reason.trim(), blockedBy: { employeeName, employeeId, employeeEmail },
        blockedResponsible: responsibleId ? { id: responsibleId } : undefined,
      });
      refetchAll(); setShowBlockModal(false); toast.success("Task blocked");
    } catch { toast.error("Failed to block task"); }
  };

  const handleDeleteClick = (task: any) => {
  setPanelTask(null);        // ← Close side panel FIRST
  setSelectedItem(task);
  setShowDeleteModal(true);
};

  const handleReopenTask = async (reason: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem, status: "PENDING", statusUpdatedAt: new Date().toISOString(),
        reopenedAt: new Date().toISOString(), reopenReason: reason.trim(),
      });
      refetchAll(); setShowReopenModal(false); setPanelTask(null); toast.success("Task reopened");
    } catch { toast.error("Failed to reopen task"); }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    try {
      await apiClient.delete(`/api/tasks?id=${selectedItem._id}`);
      setListTasks(prev  => prev.filter(t => t._id !== selectedItem._id));
      setBoardTasks(prev => prev.filter(t => t._id !== selectedItem._id));
      setShowDeleteModal(false);
      if (panelTask?._id === selectedItem._id) setPanelTask(null);
    } catch { toast.error("Failed to delete task"); }
  };

  const handleRemarkSave = async (task: any, remark: string[], remarkUpdatedAt?: string[], subtasks?: any[]) => {
    try {
      const payload: any = { ...task, remark, remarkUpdatedAt };
      if (subtasks !== undefined) payload.subtasks = subtasks;
      await apiClient.put(`/api/tasks?id=${task._id}`, payload);
      if (panelTask?._id === task._id) {
        setPanelTask((p: any) => ({ ...p, remark, remarkUpdatedAt, ...(subtasks !== undefined ? { subtasks } : {}) }));
      }
      refetchAll();
    } catch { toast.error("Failed to save"); }
  };

  const handleDeadlineChange = async (newDate: string, reason: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, {
        ...selectedItem, dueDate: newDate, deadlineChangeReason: reason,
        deadlineChangeRequestedAt: new Date().toISOString(),
      });
      refetchAll(); setShowDeadlineModal(false); toast.success("Deadline change requested");
    } catch { toast.error("Failed to update deadline"); }
  };

  const handleSaveTask = async (
    title: string, description?: string, priority?: string, attachment?: string,
    deadline?: string, subtasks?: any[], assignedTo?: { id: string; name: string }, attachmentsFromModal?: string[],
  ) => {
    try {
      setLoading(true);
      let finalAttachments = attachmentsFromModal || [];
      if (taskDetail?._id) finalAttachments = [...new Set([...(taskDetail.attachments || []), ...finalAttachments])];
      const payload: any = {
        name: title.trim(), desc: description?.trim() || "", priority: priority || "MEDIUM",
        dueDate: deadline || null, subtasks: subtasks || [],
        status: taskDetail ? taskDetail.status : "PENDING",
        by: { employeeName, employeeId, employeeEmail },
        attachments: finalAttachments, img: attachment || finalAttachments[0] || null,
      };
      if (assignedTo?.id) payload.employee = { id: assignedTo.id, name: assignedTo.name, assignedAt: new Date().toISOString() };
      const res = taskDetail?._id
        ? await apiClient.put(`/api/tasks?id=${taskDetail._id}`, payload)
        : await apiClient.post("/api/tasks", payload);
      if (res.status === 200 || res.status === 201) {
        await refetchAll(); setShowTaskModal(false); toast.success(taskDetail ? "Task updated!" : "Task created!");
      }
    } catch { toast.error("Failed to save task"); }
    finally { setLoading(false); }
  };

  const handleDragStart = useCallback((id: string, fromStatus: string) => {
    setDraggingId(id); setDraggingFromStatus(fromStatus);
  }, []);
  const handleDragOver  = useCallback((colKey: string) => { setDragOverCol(colKey); }, []);

  const handleDrop = useCallback(async (toColKey: string) => {
    if (!draggingId || !draggingFromStatus) {
      setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null); return;
    }

    // Map column drop target to a real DB status
    const toStatus = toColKey === "PROGRESS" ? "PROGRESS"
                   : toColKey === "PENDING"  ? "PENDING"
                   : toColKey === "DONE"     ? "DONE"
                   : toColKey === "OVERDUE"  ? "OVERDUE"
                   : toColKey;

    // If already in that column (normalised), ignore
    if (toBoardCol(draggingFromStatus) === toColKey) {
      setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null); return;
    }
    if (toStatus === "OVERDUE") {
      toast.error("Cannot manually set task to Overdue");
      setDraggingId(null); setDragOverCol(null); return;
    }

    const task = boardTasks.find(t => t._id === draggingId);
    if (!task) { setDraggingId(null); setDragOverCol(null); return; }
    if (["OVERDUE","BLOCKED"].includes(task.status)) {
      toast.error(`Cannot move a ${task.status.toLowerCase()} task`);
      setDraggingId(null); setDragOverCol(null); return;
    }

    const isOwn = task.employee?.id === employeeId;
    const hasST = (task.subtasks || []).some((st: any) => st?.assignedTo?.id === employeeId);
    if (!isAdmin && !isOwn && !hasST) {
      toast.error("You can only move tasks assigned to you");
      setDraggingId(null); setDragOverCol(null); return;
    }

    // Optimistic update
    setBoardTasks(prev => prev.map(t => t._id === draggingId ? { ...t, status: toStatus } : t));
    if (panelTask?._id === draggingId) setPanelTask((p: any) => ({ ...p, status: toStatus }));

    try {
      await apiClient.put(`/api/tasks?id=${draggingId}`, { ...task, status: toStatus, statusUpdatedAt: new Date().toISOString() });
      toast.success(`Moved to ${toStatus.charAt(0) + toStatus.slice(1).toLowerCase()}`);
      fetchListTasks();
    } catch {
      setBoardTasks(prev => prev.map(t => t._id === draggingId ? { ...t, status: draggingFromStatus! } : t));
      toast.error("Failed to update status");
    }
    setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null);
  }, [draggingId, draggingFromStatus, boardTasks, panelTask, isAdmin, employeeId]);

  const clearFilters = () => {
    setSearchQuery(""); setSelectedStatus(""); setSelectedPriority(""); setDueDateFilter(""); changePage(1);
  };

  const handleViewSelect = (id: string, name: string) => {
    setViewingId(id); setViewingName(name); changePage(1); setPanelTask(null);
  };

  const tabLabels = {
    assigned: isViewingOthers ? `Assigned to ${viewingId === "all" ? "All" : viewingName}` : "Assigned to Me",
    created:  isViewingOthers ? `Created by ${viewingId  === "all" ? "All" : viewingName}` : "Created by Me",
  };

  return (

    <RouteGuard requiredPermission="taskmanage" allowedRoles={["ADMIN", "EMPLOYEE", "HR"]}>
      <div className="h-[calc(100vh-64px)] overflow-y-auto w-full bg-[#f8f9fb]"
        onDragEnd={() => { setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null); }}>

        {/* ── Header ── */}
        <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50">
          <div className="w-full px-3 sm:px-4">
            <div className="flex items-center h-12 gap-2">
              {/* Title */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <h1 className="text-base font-semibold text-gray-900 whitespace-nowrap">Task Manager</h1>
                <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full font-medium">{totalTasks}</span>
              </div>

              <div className="flex items-center gap-1.5 flex-1 justify-end min-w-0">
                {/* Search */}
                <div className="relative hidden md:block">
                  <FontAwesomeIcon icon={faSearch} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]" />
                  <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); changePage(1); }} placeholder="Search…"
                    className="pl-7 pr-7 py-1.5 text-xs border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none w-32 bg-gray-50 focus:bg-white" />
                  {searchQuery && <button onClick={() => { setSearchQuery(""); changePage(1); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><FontAwesomeIcon icon={faTimes} className="text-[10px]" /></button>}
                </div>

                <ViewSelector employees={employees} viewingId={viewingId} viewingName={viewingName} onSelect={handleViewSelect} isAdmin={isAdmin} />

                {/* List/Board toggle */}
                <div className="flex items-center bg-gray-100 rounded-lg p-0.5 gap-0.5 flex-shrink-0">
                  <button onClick={() => setViewMode("list")} className={`flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md transition ${viewMode === "list" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                    <FontAwesomeIcon icon={faTableList} className="text-[10px]" />List
                  </button>
                  <button onClick={() => setViewMode("kanban")} className={`flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md transition ${viewMode === "kanban" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                    <FontAwesomeIcon icon={faKaaba} className="text-[10px]" />Board
                  </button>
                </div>

                <button onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border transition font-medium flex-shrink-0
                    ${showFilters || activeFilters > 0 ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  <FontAwesomeIcon icon={faFilter} className="text-[10px]" />Filters
                  {activeFilters > 0 && <span className="bg-indigo-600 text-white text-[9px] rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold">{activeFilters}</span>}
                </button>

               {/* New Task Button - Visible to all employees who can create tasks */}
{checkButtonVisibility(permissions, "taskmanage", "add") || !isAdmin ? (   // Allow all employees by default
  <motion.button 
    whileHover={{ scale: 1.02 }} 
    whileTap={{ scale: 0.98 }}
    onClick={() => { 
      setTaskDetail(null); 
      setShowTaskModal(true); 
    }}
    className="flex items-center gap-1 px-3 py-1.5 bg-deepblue hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition shadow-sm flex-shrink-0"
  >
    <FontAwesomeIcon icon={faPlus} className="text-[10px]" />New Task
  </motion.button>
) : null}
              </div>
            </div>
          </div>
        </header>

        {/* Admin Banner */}
        {isViewingOthers && <AdminBanner viewingId={viewingId} viewingName={viewingName} />}

        {/* ── Filter Bar ── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="bg-white border-b border-gray-100 overflow-visible z-30 relative">
              <div className="w-full px-4 sm:px-5 py-3 flex flex-wrap items-center gap-2">
                <div className="md:hidden relative flex-1 min-w-[150px]">
                  <FontAwesomeIcon icon={faSearch} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                  <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); changePage(1); }} placeholder="Search…"
                    className="w-full pl-7 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white" />
                </div>
                <div className="relative">
                  <FontAwesomeIcon icon={faCalendarAlt} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none" />
                  <input type="date" value={dueDateFilter} onChange={e => { setDueDateFilter(e.target.value); changePage(1); }}
                    className="pl-7 pr-2 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white" />
                </div>
                <select value={selectedStatus} onChange={e => { setSelectedStatus(e.target.value); changePage(1); }}
                  className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white">
                  <option value="">All Statuses</option>
                  {["PENDING","PROGRESS","REVIEW","BLOCKED","DONE","OVERDUE"].map(s => (
                    <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
                  ))}
                </select>
                <select value={selectedPriority} onChange={e => { setSelectedPriority(e.target.value); changePage(1); }}
                  className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white">
                  <option value="">All Priorities</option>
                  {["HIGH","MEDIUM","LOW"].map(p => (
                    <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                  ))}
                </select>
                {activeFilters > 0 && (
                  <button onClick={clearFilters} className="text-sm text-rose-500 hover:text-rose-700 font-medium transition">Clear all</button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Tabs ── */}
        <div className="bg-white border-b border-gray-100 px-4 sm:px-5">
          <div className="flex items-center">
            {(["assigned","created"] as TaskTab[]).map(tab => (
              <button key={tab} onClick={() => { setActiveTab(tab); changePage(1); setPanelTask(null); }}
                className={`relative px-4 py-2.5 text-sm font-medium transition-colors border-b-2
                  ${activeTab === tab ? "text-indigo-600 border-indigo-600" : "text-gray-500 border-transparent hover:text-gray-700"}`}>
                {tabLabels[tab]}
                {activeTab === tab && totalTasks > 0 && (
                  <span className="ml-1.5 text-[10px] bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full font-bold">{totalTasks}</span>
                )}
              </button>
            ))}
            {viewMode === "kanban" && (
              <span className="ml-auto text-[10px] text-gray-400 italic pr-2 hidden sm:block">
                Review & Blocked shown in "In Progress" column
              </span>
            )}
          </div>
        </div>

        {/* ── Body ── */}
       <div className={`w-full py-4 ${viewMode === "kanban" ? "px-2" : "px-3 sm:px-4"}`}>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <StatCard label="Total"       value={statsData.total}    color="text-gray-800" />
            <StatCard label="In Progress" value={statsData.progress} color="text-blue-600" />
            <StatCard label="Done"        value={statsData.done}     color="text-emerald-600" />
            <StatCard label="Overdue"     value={statsData.overdue}  color="text-red-600" />
          </div>

          {/* ── Board: 4 cols, fits beside sidebar ── */}
          {viewMode === "kanban" && (
            <div className="overflow-x-auto pb-4">
              {boardLoading ? (
                <div className="py-16 flex justify-center"><Loader /></div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-2 text-xs text-gray-400">
                    <FontAwesomeIcon icon={faGripVertical} />
                    <span>Drag cards to update status</span>
                  </div>
                  {/* 4 equal columns — minWidth 640 so it scroll-x on mobile, not overflow on desktop */}
                 <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(4, minmax(180px, 1fr))" }}>
                    {KANBAN_COLUMNS.map(col => (
                      <KanbanColumn key={col.key} col={col} tasks={kanbanGroups[col.key] || []}
                        onOpen={setPanelTask} onDragStart={handleDragStart} onDragOver={handleDragOver}
                        onDrop={handleDrop} dragOverCol={dragOverCol} draggingId={draggingId} boardContext={boardContext} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── List View ── */}
          {viewMode === "list" && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden w-full">
              {loading ? (
                <div className="py-16 flex justify-center"><Loader /></div>
              ) : listTasks.length === 0 ? (
                <div className="py-20 text-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3"><FontAwesomeIcon icon={faListCheck} className="text-gray-400" /></div>
                  <p className="text-gray-500 font-medium">No tasks found</p>
                  <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100 bg-slate-50">
                        {["Task Name","Assignee","Status","Priority","Due Date","Progress",""].map(h => (
                          <th key={h} className={`px-4 py-3 text-left text-[11px] font-bold text-slate-400 uppercase tracking-wider
                            ${h === "Progress" ? "hidden lg:table-cell" : ""} ${h === "" ? "w-20" : ""}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {listTasks.map((task, i) => (
                        <TaskRow key={task._id} task={task} index={i} permissions={permissions} boardContext={boardContext}
                          onOpen={setPanelTask}
                          onEdit={(t: any) => { setShowTaskModal(true); fetchTaskDetail(t._id); }}
                          onDelete={handleDeleteClick}
                          onStatusChange={openStatusModal}
                          onReopen={(t: any) => { setSelectedItem(t); setShowReopenModal(true); }}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="px-4 py-3 border-t border-gray-50 flex justify-center bg-gray-50/40">
                <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={changePage}
                  onPageLimitChange={(l: number) => { setPageLimit(l); changePage(1); }} pageLimit={pageLimit} />
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {panelTask && (
  <TaskDetailPanel task={panelTask} onClose={() => setPanelTask(null)}
    onEdit={(t: any) => { setShowTaskModal(true); fetchTaskDetail(t._id); }}
   onDelete={handleDeleteClick}
    onReopen={(t: any) => { setSelectedItem(t); setShowReopenModal(true); }}
    onStatusChange={openStatusModal} onRemarkSave={handleRemarkSave}
    onDeadlineChange={(t: any) => { setSelectedItem(t); setShowDeadlineModal(true); }}
    permissions={permissions} boardContext={boardContext}
    employees={employees}
  />
)}

<DeleteModal 
  show={showDeleteModal} 
  onClose={() => setShowDeleteModal(false)} 
  onDelete={handleDelete}
/>
        <StatusModal show={showStatusModal} onClose={() => setShowStatusModal(false)} onStatusChange={handleStatus} onRequestBlock={() => setShowBlockModal(true)} />
        <TaskModal show={showTaskModal} onClose={() => setShowTaskModal(false)} onSave={handleSaveTask} name="Task"
          defaultValue={taskDetail?.name} defaultDesc={taskDetail?.desc} defaultPriority={taskDetail?.priority}
          defaultImg={taskDetail?.img} defaultDeadline={taskDetail?.dueDate}
          defaultSubtasks={taskDetail?.subtasks || []} defaultAttachments={taskDetail?.attachments || []}
          defaultAssignedTo={taskDetail?.employee ? { id: taskDetail.employee.id, name: taskDetail.employee.name } : undefined}
        />
        <ReopenTaskModal isOpen={showReopenModal} onClose={() => setShowReopenModal(false)} taskName={selectedItem?.name || "this task"} onConfirm={handleReopenTask} />
        <BlockTaskModal  isOpen={showBlockModal}  onClose={() => setShowBlockModal(false)}  task={selectedItem} employees={employees} onConfirm={handleBlockTask} />
        <DeadlineChangeModal isOpen={showDeadlineModal} onClose={() => setShowDeadlineModal(false)} task={selectedItem} onConfirm={handleDeadlineChange} />
      </div>
    </RouteGuard>
  );
};

export default function TaskManagePage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader /></div>}>
      <UnifiedTaskPageContent />
    </Suspense>
  );
}