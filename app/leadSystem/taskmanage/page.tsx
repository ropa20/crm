"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit, faEye, faTrashCan, faPlus, faSearch, faTimes, faCalendarAlt,
  faRotateLeft, faBan, faFlag, faPaperclip, faListCheck, faComment,
  faClock, faXmark, faChevronRight, faFilter, faTableList, faKaaba,
  faCheck, faSpinner, faGripVertical, faBolt, faChevronDown,
} from "@fortawesome/free-solid-svg-icons";

import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import TaskModal from "../../components/createTaskModal";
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
import DeadlineChangeModal from "../../components/deadlineChangeModal";
import toast from "react-hot-toast";

// ─── Constants ────────────────────────────────────────────────────────────────
const KANBAN_COLUMNS = [
  { key: "PENDING",  label: "Pending",     color: "bg-slate-400",   light: "bg-slate-50",   border: "border-slate-200",  header: "bg-slate-100"  },
  { key: "PROGRESS", label: "In Progress", color: "bg-blue-500",    light: "bg-blue-50",    border: "border-blue-200",   header: "bg-blue-50"    },
  { key: "REVIEW",   label: "Review",      color: "bg-amber-400",   light: "bg-amber-50",   border: "border-amber-200",  header: "bg-amber-50"   },
  { key: "BLOCKED",  label: "Blocked",     color: "bg-rose-500",    light: "bg-rose-50",    border: "border-rose-200",   header: "bg-rose-50"    },
  { key: "DONE",     label: "Done",        color: "bg-emerald-500", light: "bg-emerald-50", border: "border-emerald-200",header: "bg-emerald-50" },
  { key: "OVERDUE",  label: "Overdue",     color: "bg-red-600",     light: "bg-red-50",     border: "border-red-200",    header: "bg-red-50"     },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  PENDING:     { label: "Pending",     color: "text-slate-500",   bg: "bg-slate-100",   dot: "bg-slate-400"   },
  IN_PROGRESS: { label: "In Progress", color: "text-blue-600",    bg: "bg-blue-50",     dot: "bg-blue-500"    },
  PROGRESS:    { label: "In Progress", color: "text-blue-600",    bg: "bg-blue-50",     dot: "bg-blue-500"    },
  REVIEW:      { label: "Review",      color: "text-amber-600",   bg: "bg-amber-50",    dot: "bg-amber-400"   },
  BLOCKED:     { label: "Blocked",     color: "text-rose-600",    bg: "bg-rose-50",     dot: "bg-rose-500"    },
  DONE:        { label: "Done",        color: "text-emerald-600", bg: "bg-emerald-50",  dot: "bg-emerald-500" },
  OVERDUE:     { label: "Overdue",     color: "text-red-700",     bg: "bg-red-50",      dot: "bg-red-600"     },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  HIGH:   { label: "High",   color: "text-rose-600",    bg: "bg-rose-50",    border: "border-rose-200"    },
  MEDIUM: { label: "Medium", color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-200"   },
  LOW:    { label: "Low",    color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
};

// ─── Shared tiny components ───────────────────────────────────────────────────
const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color} ${cfg.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const PriorityBadge = ({ priority }: { priority: string }) => {
  const cfg = PRIORITY_CONFIG[priority?.toUpperCase()] || PRIORITY_CONFIG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
      <FontAwesomeIcon icon={faFlag} className="text-[9px]" />
      {cfg.label}
    </span>
  );
};

const Avatar = ({ name, size = "sm" }: { name: string; size?: "sm" | "md" | "lg" }) => {
  const initials = name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
  const colors = ["bg-violet-500","bg-blue-500","bg-emerald-500","bg-amber-500","bg-rose-500","bg-indigo-500","bg-teal-500"];
  const color = colors[(initials.charCodeAt(0) || 0) % colors.length];
  const sz = size === "lg" ? "w-9 h-9 text-sm" : size === "md" ? "w-7 h-7 text-xs" : "w-6 h-6 text-[10px]";
  return <div className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>{initials}</div>;
};

const ProgressBar = ({ status }: { status: string }) => {
  const map: Record<string, { pct: number; color: string }> = {
    PENDING: { pct: 0, color: "bg-slate-300" }, PROGRESS: { pct: 50, color: "bg-blue-500" },
    IN_PROGRESS: { pct: 50, color: "bg-blue-500" }, REVIEW: { pct: 75, color: "bg-amber-400" },
    BLOCKED: { pct: 50, color: "bg-rose-500" }, DONE: { pct: 100, color: "bg-emerald-500" },
    OVERDUE: { pct: 100, color: "bg-red-600" },
  };
  const { pct, color } = map[status] || map.PENDING;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-7 text-right">{pct}%</span>
    </div>
  );
};

const formatDate = (d: string) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

// ─── Subtask Status Popover ───────────────────────────────────────────────────
const SUBTASK_STATUSES = [
  { key: "PENDING",  label: "Pending",     dot: "bg-slate-400"   },
  { key: "PROGRESS", label: "In Progress", dot: "bg-blue-500"    },
  { key: "REVIEW",   label: "Review",      dot: "bg-amber-400"   },
  { key: "BLOCKED",  label: "Blocked",     dot: "bg-rose-500"    },
  { key: "DONE",     label: "Done",        dot: "bg-emerald-500" },
];

const SubtaskList = ({
  subtasks, doneSubtasks, taskId, onSubtaskUpdated,
}: {
  subtasks: any[]; doneSubtasks: number; taskId: string;
  onSubtaskUpdated: (updated: any[]) => void;
}) => {
  const [openPopover, setOpenPopover] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    if (openPopover !== null) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openPopover]);

  const handleStatusChange = async (subtaskIndex: number, newStatus: string) => {
    setSaving(true);
    try {
      const updated = subtasks.map((s: any, i: number) =>
        i === subtaskIndex ? { ...s, status: newStatus, completed: newStatus === "DONE" } : s
      );
      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });
      onSubtaskUpdated(updated);
      toast.success(`Subtask → ${newStatus.charAt(0) + newStatus.slice(1).toLowerCase()}`);
    } catch {
      toast.error("Failed to update subtask");
    } finally {
      setSaving(false);
      setOpenPopover(null);
    }
  };

  const isDue = (sub: any) => {
    if (!sub.dueDate) return null;
    const d = new Date(sub.dueDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    if (sub.status === "DONE" || sub.completed) return { label, cls: "text-gray-400" };
    if (diff < 0) return { label, cls: "text-red-500 font-medium" };
    if (diff === 0) return { label: "Today", cls: "text-amber-600 font-medium" };
    return { label, cls: "text-gray-400" };
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
          <FontAwesomeIcon icon={faListCheck} />Subtasks
        </p>
        <span className="text-xs text-gray-400">{doneSubtasks}/{subtasks.length}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div className="h-full bg-emerald-500 transition-all duration-700"
          style={{ width: `${subtasks.length ? (doneSubtasks / subtasks.length) * 100 : 0}%` }} />
      </div>
      <div className="space-y-2">
        {subtasks.map((s: any, i: number) => {
          const done = s.status === "DONE" || s.completed;
          const dueInfo = isDue(s);
          const currentStatus = s.status || (done ? "DONE" : "PENDING");
          const statusCfg = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.PENDING;

          return (
            <div key={i} className="group flex items-center gap-2.5 py-1.5 px-2 rounded-xl hover:bg-gray-50 transition-colors">
              {/* Circle check */}
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors
                ${done ? "border-emerald-500 bg-emerald-500" : "border-gray-300 group-hover:border-gray-400"}`}>
                {done && (
                  <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>

              {/* Name */}
              <span className={`flex-1 text-sm min-w-0 truncate ${done ? "line-through text-gray-400" : "text-gray-700"}`}>
                {s.name || s.text || s.title}
              </span>

              {/* Due date */}
              {dueInfo && (
                <span className={`flex-shrink-0 flex items-center gap-1 text-[10px] ${dueInfo.cls}`}>
                  <FontAwesomeIcon icon={faCalendarAlt} className="text-[9px]" />
                  {dueInfo.label}
                </span>
              )}

              {/* Clickable status badge + popover */}
              <div className="relative flex-shrink-0" ref={openPopover === i ? popoverRef : undefined}>
                <button
                  onClick={(e) => { e.stopPropagation(); setOpenPopover(openPopover === i ? null : i); }}
                  disabled={saving}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all
                    hover:ring-2 hover:ring-offset-1 hover:ring-indigo-300 active:scale-95
                    ${statusCfg.color} ${statusCfg.bg}`}
                  title="Click to change status"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                  {statusCfg.label}
                  <FontAwesomeIcon icon={faChevronDown} className="text-[8px] opacity-60 ml-0.5" />
                </button>

                {/* Status popover */}
                <AnimatePresence>
                  {openPopover === i && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: -4 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 top-full mt-1.5 z-[100] bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden min-w-[148px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="p-1">
                        {SUBTASK_STATUSES.map((st) => {
                          const isActive = currentStatus === st.key;
                          return (
                            <button
                              key={st.key}
                              onClick={() => handleStatusChange(i, st.key)}
                              disabled={saving}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left
                                ${isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-700 hover:bg-gray-50"}`}
                            >
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${st.dot}`} />
                              {st.label}
                              {isActive && (
                                <svg className="w-3 h-3 ml-auto text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Task Detail Panel ────────────────────────────────────────────────────────
const TaskDetailPanel = ({ task, onClose, onEdit, onDelete, onReopen, onStatusChange, onRemarkSave, onDeadlineChange, permissions, isMyTask }: any) => {
  const [remarkInput, setRemarkInput] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");
  const [savingRemark, setSavingRemark] = useState(false);
  const [showFullModal, setShowFullModal] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  if (!task) return null;
  const remarks: string[] = task.remark || [];
  const remarkDates: string[] = task.remarkUpdatedAt || [];
  const subtasks: any[] = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s: any) => s.status === "DONE" || s.completed).length;

  const handleAddRemark = async () => {
    const t = remarkInput.trim(); if (!t) return;
    setSavingRemark(true);
    await onRemarkSave(task, [...remarks, t], [...remarkDates, new Date().toISOString()]);
    setRemarkInput(""); setSavingRemark(false);
  };
  const handleEditRemark = async (i: number) => {
    const t = editingText.trim(); if (!t) return;
    setSavingRemark(true);
    await onRemarkSave(task, remarks.map((r, j) => j === i ? t : r), remarkDates.map((d, j) => j === i ? new Date().toISOString() : d));
    setEditingIndex(null); setEditingText(""); setSavingRemark(false);
  };
  const handleDeleteRemark = async (i: number) => {
    setSavingRemark(true);
    await onRemarkSave(task, remarks.filter((_, j) => j !== i), remarkDates.filter((_, j) => j !== i));
    setSavingRemark(false);
  };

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
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority || "MEDIUM"} />
          </div>
          <div className="flex items-center gap-1">
            {checkButtonVisibility(permissions, "taskmanage", "edit") && (
              <button onClick={() => onEdit(task)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><FontAwesomeIcon icon={faEdit} /></button>
            )}
            {!isMyTask && checkButtonVisibility(permissions, "taskmanage", "delete") && (
              <button onClick={() => onDelete(task)} className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"><FontAwesomeIcon icon={faTrashCan} /></button>
            )}
            {task.status === "DONE" && !isMyTask && (
              <button onClick={() => onReopen(task)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Reopen"><FontAwesomeIcon icon={faRotateLeft} /></button>
            )}
            {isMyTask && task.status !== "DONE" && task.status !== "OVERDUE" && (
              <button onClick={() => onDeadlineChange(task)} className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition" title="Request deadline change"><FontAwesomeIcon icon={faClock} /></button>
            )}
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition ml-1"><FontAwesomeIcon icon={faXmark} /></button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 leading-snug">{task.name}</h2>
            {task.desc && <p className="mt-2 text-sm text-gray-500 leading-relaxed">{task.desc}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Assignee</p>
              {task.employee?.name ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} size="md" /><span className="text-sm font-medium text-gray-700">{task.employee.name}</span></div> : <span className="text-sm text-gray-400">Unassigned</span>}
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Due Date</p>
              <div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faCalendarAlt} className="text-gray-400 text-xs" />{task.dueDate ? formatDate(task.dueDate) : "No due date"}</div>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Status</p>
              <button onClick={() => onStatusChange(task)} className="hover:opacity-80 transition"><StatusBadge status={task.status} /></button>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Priority</p>
              <PriorityBadge priority={task.priority || "MEDIUM"} />
            </div>
            {task.statusUpdatedAt && (
              <div className="space-y-1 col-span-2">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Last Updated</p>
                <div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faClock} className="text-gray-400 text-xs" />{formatDate(task.statusUpdatedAt)}</div>
              </div>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Progress</p>
            <ProgressBar status={task.status} />
          </div>
          {subtasks.length > 0 && (
            <SubtaskList
              subtasks={subtasks}
              doneSubtasks={doneSubtasks}
              taskId={task._id}
              onSubtaskUpdated={(updated: any[]) => onRemarkSave(task, task.remark || [], task.remarkUpdatedAt, updated)}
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
                  <a key={i} href={att} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition"><FontAwesomeIcon icon={faPaperclip} className="text-xs" />Attachment {i + 1}</a>
                ))}
              </div>
            </div>
          )}
          {/* Inline Remarks */}
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5"><FontAwesomeIcon icon={faComment} />Remarks</p>
            <div className="space-y-2 mb-3">
              {remarks.length === 0 && <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-400">No remarks yet</div>}
              {remarks.map((r: string, i: number) => (
                <div key={i} className="group bg-gray-50 hover:bg-gray-100/80 rounded-xl px-4 py-3 transition-colors">
                  {editingIndex === i ? (
                    <div className="space-y-2">
                      <textarea autoFocus value={editingText} onChange={(e) => setEditingText(e.target.value)} rows={2} className="w-full text-sm text-gray-700 bg-white border border-indigo-300 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                      <div className="flex gap-2">
                        <button onClick={() => handleEditRemark(i)} disabled={savingRemark} className="px-3 py-1 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition">{savingRemark ? "Saving…" : "Save"}</button>
                        <button onClick={() => { setEditingIndex(null); setEditingText(""); }} className="px-3 py-1 text-gray-500 text-xs font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-700 leading-relaxed">{r}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        {remarkDates[i] ? <p className="text-xs text-gray-400">{formatDate(remarkDates[i])}</p> : <span />}
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingIndex(i); setEditingText(r); }} className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition"><FontAwesomeIcon icon={faEdit} className="text-[10px]" /></button>
                          <button onClick={() => handleDeleteRemark(i)} className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"><FontAwesomeIcon icon={faTrashCan} className="text-[10px]" /></button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
              <textarea ref={textareaRef} value={remarkInput} onChange={(e) => setRemarkInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleAddRemark(); }} placeholder="Add a remark… (Ctrl+Enter to save)" rows={2} className="w-full text-sm text-gray-700 px-4 pt-3 pb-1 resize-none focus:outline-none bg-white placeholder-gray-400" />
              <div className="flex items-center justify-end px-3 pb-2 bg-white">
                <button onClick={handleAddRemark} disabled={!remarkInput.trim() || savingRemark} className="px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition">{savingRemark ? "Saving…" : "Add"}</button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-3 bg-gray-50/50 flex-shrink-0">
          <button onClick={() => setShowFullModal(true)} className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-xl transition">
            <FontAwesomeIcon icon={faEye} />View Full Details<FontAwesomeIcon icon={faChevronRight} className="text-xs" />
          </button>
        </div>
      </motion.div>

      {/* Full Detail Modal */}
      <AnimatePresence>
        {showFullModal && (
          <>
            <motion.div key="fm-ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]" onClick={() => setShowFullModal(false)} />
            <motion.div key="fm" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="fixed inset-0 m-auto z-[70] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col" style={{ maxWidth: 780, maxHeight: "88vh", height: "fit-content" }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between px-7 py-5 border-b border-gray-100">
                <div className="flex-1 min-w-0 pr-4">
                  <h2 className="text-xl font-bold text-gray-900">{task.name}</h2>
                  {task.desc && <p className="mt-1 text-sm text-gray-500 leading-relaxed">{task.desc}</p>}
                </div>
                <button onClick={() => setShowFullModal(false)} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition flex-shrink-0"><FontAwesomeIcon icon={faXmark} /></button>
              </div>
              <div className="overflow-y-auto flex-1 px-7 py-6">
                <div className="flex flex-wrap gap-2 mb-6"><StatusBadge status={task.status} /><PriorityBadge priority={task.priority || "MEDIUM"} /></div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 mb-6">
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Assignee</p>{task.employee?.name ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} size="md" /><span className="text-sm font-medium text-gray-700">{task.employee.name}</span></div> : <span className="text-sm text-gray-400">Unassigned</span>}</div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Due Date</p><div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faCalendarAlt} className="text-[11px] text-gray-400" />{task.dueDate ? formatDate(task.dueDate) : "—"}</div></div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Last Updated</p><div className="flex items-center gap-1.5 text-sm text-gray-700"><FontAwesomeIcon icon={faClock} className="text-[11px] text-gray-400" />{task.statusUpdatedAt ? formatDate(task.statusUpdatedAt) : "—"}</div></div>
                  <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Progress</p><ProgressBar status={task.status} /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-5">
                    {subtasks.length > 0 && (
                      <SubtaskList
                        subtasks={subtasks}
                        doneSubtasks={doneSubtasks}
                        taskId={task._id}
                        onSubtaskUpdated={(updated: any[]) => onRemarkSave(task, task.remark || [], task.remarkUpdatedAt, updated)}
                      />
                    )}
                    {task.attachments?.length > 0 && <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faPaperclip} />Attachments</p><div className="space-y-1">{task.attachments.map((att: string, i: number) => (<a key={i} href={att} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition"><FontAwesomeIcon icon={faPaperclip} className="text-xs" />Attachment {i + 1}</a>))}</div></div>}
                  </div>
                  <div className="space-y-4">
                    {task.blockedReason && <div className="bg-rose-50 border border-rose-100 rounded-xl p-4"><p className="text-[11px] font-semibold text-rose-600 uppercase mb-1 flex items-center gap-1.5"><FontAwesomeIcon icon={faBan} />Blocked Reason</p><p className="text-sm text-rose-700">{task.blockedReason}</p></div>}
                    {task.reopenReason && <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4"><p className="text-[11px] font-semibold text-emerald-600 uppercase mb-1 flex items-center gap-1.5"><FontAwesomeIcon icon={faRotateLeft} />Reopen Reason</p><p className="text-sm text-emerald-700">{task.reopenReason}</p></div>}
                    <div><p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5"><FontAwesomeIcon icon={faComment} />Remarks</p>{remarks.length > 0 ? <div className="space-y-2">{remarks.map((r: string, i: number) => (<div key={i} className="bg-gray-50 rounded-xl px-4 py-3"><p className="text-sm text-gray-700">{r}</p>{remarkDates[i] && <p className="text-xs text-gray-400 mt-1">{formatDate(remarkDates[i])}</p>}</div>))}</div> : <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-400">No remarks yet</div>}</div>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 px-7 py-4 bg-gray-50/40 flex items-center justify-between">
                <div className="flex gap-2">
                  {checkButtonVisibility(permissions, "taskmanage", "edit") && <button onClick={() => { setShowFullModal(false); onEdit(task); }} className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"><FontAwesomeIcon icon={faEdit} className="text-xs" />Edit Task</button>}
                  <button onClick={() => { setShowFullModal(false); onStatusChange(task); }} className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition">Change Status</button>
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

// ─── Kanban Card ──────────────────────────────────────────────────────────────
const KanbanCard = ({ task, onOpen, isDragging, dragHandleProps }: any) => {
  const subtasks: any[] = task.subtasks || [];
  const done = subtasks.filter((s: any) => s.status === "DONE" || s.completed).length;
  const dueInfo = (() => {
    if (!task.dueDate) return null;
    const d = new Date(task.dueDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    if (task.status === "DONE") return { label, cls: "text-gray-400" };
    if (diff < 0) return { label, cls: "text-red-600 font-semibold" };
    if (diff === 0) return { label: "Today", cls: "text-amber-600 font-semibold" };
    return { label, cls: "text-gray-500" };
  })();

  return (
    <div
      onClick={() => onOpen(task)}
      className={`bg-white rounded-xl border border-gray-100 shadow-sm p-3.5 cursor-pointer select-none transition-all duration-150 group
        ${isDragging ? "shadow-2xl shadow-blue-200/50 border-blue-300 rotate-1 scale-[1.02]" : "hover:shadow-md hover:border-blue-100"}`}
    >
      {/* Drag handle */}
      <div {...dragHandleProps} className="flex items-start justify-between mb-2" onClick={(e) => e.stopPropagation()}>
        <div className="opacity-0 group-hover:opacity-40 hover:!opacity-80 text-gray-400 cursor-grab active:cursor-grabbing p-0.5 -ml-1 -mt-0.5 transition-opacity">
          <FontAwesomeIcon icon={faGripVertical} className="text-xs" />
        </div>
        <PriorityBadge priority={task.priority || "MEDIUM"} />
      </div>

      {/* Task name */}
      <p className="text-sm font-semibold text-gray-800 leading-snug mb-2.5 line-clamp-2 group-hover:text-indigo-700 transition-colors">{task.name}</p>

      {/* Subtask mini bar */}
      {subtasks.length > 0 && (
        <div className="mb-2.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-gray-400">{done}/{subtasks.length} subtasks</span>
          </div>
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-500 ${done === subtasks.length ? "bg-emerald-500" : "bg-blue-400"}`} style={{ width: `${subtasks.length ? (done / subtasks.length) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {/* Footer row */}
      <div className="flex items-center justify-between mt-2">
        {task.employee?.name ? <Avatar name={task.employee.name} size="sm" /> : <span className="text-[10px] text-gray-300">Unassigned</span>}
        <div className="flex items-center gap-2">
          {task.remark?.length > 0 && <FontAwesomeIcon icon={faComment} className="text-[10px] text-gray-300" />}
          {dueInfo && (
            <span className={`text-[10px] flex items-center gap-1 ${dueInfo.cls}`}>
              <FontAwesomeIcon icon={faCalendarAlt} className="text-[9px]" />{dueInfo.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Kanban Column ────────────────────────────────────────────────────────────
const KanbanColumn = ({ col, tasks, onOpen, onDragStart, onDragOver, onDrop, dragOverCol, draggingId }: any) => {
  const isOver = dragOverCol === col.key;
  return (
    <div
      className={`flex flex-col rounded-2xl border-2 transition-all duration-200 min-h-[200px]
        ${isOver ? `${col.border} bg-blue-50/60 shadow-lg` : `border-transparent bg-gray-50/60`}`}
      onDragOver={(e) => { e.preventDefault(); onDragOver(col.key); }}
      onDrop={(e) => { e.preventDefault(); onDrop(col.key); }}
    >
      {/* Column header */}
      <div className={`flex items-center gap-2.5 px-4 py-3 rounded-t-2xl ${col.header}`}>
        <span className={`w-2.5 h-2.5 rounded-full ${col.color}`} />
        <span className="text-sm font-bold text-gray-700">{col.label}</span>
        <span className="ml-auto text-xs font-semibold text-gray-400 bg-white/70 px-2 py-0.5 rounded-full">{tasks.length}</span>
      </div>

      {/* Cards */}
      <div className={`flex-1 p-2.5 space-y-2.5 overflow-y-auto transition-colors duration-200 ${isOver ? "bg-blue-50/40" : ""}`} style={{ minHeight: 80 }}>
        {isOver && tasks.length === 0 && (
          <div className="h-20 rounded-xl border-2 border-dashed border-blue-300 flex items-center justify-center">
            <span className="text-xs text-blue-400 font-medium">Drop here</span>
          </div>
        )}
        {tasks.map((task: any) => (
          <div
            key={task._id}
            draggable
            onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; onDragStart(task._id, task.status); }}
            className="touch-none"
          >
            <KanbanCard
              task={task}
              onOpen={onOpen}
              isDragging={draggingId === task._id}
              dragHandleProps={{}}
            />
          </div>
        ))}
        {!isOver && tasks.length === 0 && (
          <div className="h-16 rounded-xl border border-dashed border-gray-200 flex items-center justify-center">
            <span className="text-xs text-gray-300">No tasks</span>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── List Row ─────────────────────────────────────────────────────────────────
const TaskRow = ({ task, onOpen, onEdit, onDelete, onStatusChange, onReopen, permissions, index, isMyTask }: any) => {
  const subtasks: any[] = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s: any) => s.status === "DONE" || s.completed).length;
  const dueInfo = (() => {
    if (!task.dueDate) return null;
    const d = new Date(task.dueDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    if (task.status === "DONE") return { label, cls: "text-gray-400" };
    if (diff < 0) return { label, cls: "text-red-600 font-medium" };
    if (diff === 0) return { label: "Today", cls: "text-amber-600 font-medium" };
    if (diff === 1) return { label: "Tomorrow", cls: "text-amber-500" };
    return { label, cls: "text-gray-500" };
  })();

  return (
    <motion.tr initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.025, duration: 0.2 }}
      className="group border-b border-gray-50 hover:bg-gray-50/70 transition-colors cursor-pointer" onClick={() => onOpen(task)}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_CONFIG[task.status]?.dot || "bg-gray-300"}`} />
          <span className="text-sm font-medium text-gray-800 truncate max-w-[200px] group-hover:text-indigo-700 transition-colors">{task.name}</span>
          {subtasks.length > 0 && <span className="flex items-center gap-0.5 text-[11px] text-gray-400 flex-shrink-0"><FontAwesomeIcon icon={faListCheck} className="text-[9px]" />{doneSubtasks}/{subtasks.length}</span>}
          {task.remark?.length > 0 && <FontAwesomeIcon icon={faComment} className="text-[10px] text-gray-300 flex-shrink-0" />}
          {task.attachments?.length > 0 && <FontAwesomeIcon icon={faPaperclip} className="text-[10px] text-gray-300 flex-shrink-0" />}
        </div>
      </td>
      <td className="px-4 py-3">{task.employee?.name ? <div className="flex items-center gap-2"><Avatar name={task.employee.name} /><span className="text-sm text-gray-600 hidden xl:block truncate max-w-[100px]">{task.employee.name}</span></div> : <span className="text-sm text-gray-300">—</span>}</td>
      <td className="px-4 py-3" onClick={(e) => { e.stopPropagation(); onStatusChange(task); }}><StatusBadge status={task.status} /></td>
      <td className="px-4 py-3"><PriorityBadge priority={task.priority || "MEDIUM"} /></td>
      <td className="px-4 py-3">{dueInfo ? <div className={`flex items-center gap-1.5 text-sm ${dueInfo.cls}`}><FontAwesomeIcon icon={faCalendarAlt} className="text-[11px] opacity-60" />{dueInfo.label}</div> : <span className="text-gray-300 text-sm">—</span>}</td>
      <td className="px-4 py-3 hidden lg:table-cell"><ProgressBar status={task.status} /></td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!isMyTask && checkButtonVisibility(permissions, "taskmanage", "edit") && <button onClick={() => onEdit(task)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="Edit"><FontAwesomeIcon icon={faEdit} className="text-xs" /></button>}
          {!isMyTask && checkButtonVisibility(permissions, "taskmanage", "delete") && <button onClick={() => onDelete(task)} className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Delete"><FontAwesomeIcon icon={faTrashCan} className="text-xs" /></button>}
          {!isMyTask && task.status === "DONE" && <button onClick={() => onReopen(task)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Reopen"><FontAwesomeIcon icon={faRotateLeft} className="text-xs" /></button>}
        </div>
      </td>
    </motion.tr>
  );
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="bg-white rounded-xl border border-gray-100 px-4 py-3 shadow-sm">
    <p className="text-xs text-gray-400 font-medium">{label}</p>
    <p className={`text-2xl font-bold mt-0.5 ${color}`}>{value}</p>
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
type ViewMode = "list" | "kanban";
type PageMode = "manage" | "mytask";

const UnifiedTaskPageContent = ({ mode }: { mode: PageMode }) => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();
  const isMyTask = mode === "mytask";

  // ── Role: admin sees all tasks; employee sees only their own ─────────────
  const isAdmin = useMemo(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("role") === "ADMIN";
  }, []);

  const [tasks, setTasks] = useState<any[]>([]);
  const [taskDetail, setTaskDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [panelTask, setPanelTask] = useState<any>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  // modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // filters
  const [selectedStatus, setSelectedStatus] = usePersistentState(`task-filter-status-${mode}`, "");
  const [selectedPriority, setSelectedPriority] = usePersistentState(`task-filter-priority-${mode}`, "");
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = usePersistentState(`task-filter-employee-${mode}`, "");
  const [dueDateFilter, setDueDateFilter] = usePersistentState(`task-filter-due-${mode}`, "");
  const [searchQuery, setSearchQuery] = usePersistentState(`task-filter-search-${mode}`, "");
  const [employees, setEmployees] = useState<{ label: string; value: string }[]>([]);

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTasks, setTotalTasks] = useState(0);

  // drag state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingFromStatus, setDraggingFromStatus] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const isOverdue = (task: any) => {
    if (["DONE", "OVERDUE", "BLOCKED"].includes(task.status)) return false;
    if (!task.dueDate) return false;
    const due = new Date(task.dueDate);
    const dueMidnight = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const todayMidnight = new Date(); todayMidnight.setHours(0, 0, 0, 0);
    return todayMidnight > dueMidnight;
  };
  const processTasks = (raw: any[]) => raw.map((t) => isOverdue(t) ? { ...t, status: "OVERDUE" } : t);

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.status === "DONE").length;
    const pending = tasks.filter((t) => t.status === "PENDING").length;
    const progress = tasks.filter((t) => ["IN_PROGRESS", "PROGRESS", "REVIEW", "BLOCKED"].includes(t.status)).length;
    const overdue = tasks.filter((t) => t.status === "OVERDUE").length;
    return { total: totalTasks, done, pending, progress, overdue };
  }, [tasks, totalTasks]);

  const activeFilters = [searchQuery, selectedStatus, selectedPriority, selectedEmployeeFilter, dueDateFilter].filter(Boolean).length;

  // kanban grouped
  const kanbanGroups = useMemo(() => {
    const g: Record<string, any[]> = {};
    KANBAN_COLUMNS.forEach((c) => { g[c.key] = []; });
    tasks.forEach((t) => {
      const k = t.status === "IN_PROGRESS" ? "PROGRESS" : t.status;
      if (g[k]) g[k].push(t); else g["PENDING"].push(t);
    });
    return g;
  }, [tasks]);

  // fetch employees
  useEffect(() => {
    apiClient.get("/api/employees").then((res) => {
      const list = (res.data || []).map((e: any) => ({ label: e.basicField?.name || e.basicField?.email || "Unknown", value: e._id }));
      setEmployees(list.filter(Boolean));
    }).catch(() => setEmployees([]));
  }, []);

  // socket
  useEffect(() => {
    if (!employeeId) return;
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000");
    socket.on("connect", () => socket.emit("join", employeeId));
    const refresh = () => fetchTasks(currentPage);
    ["taskAssigned","task-updated","task-overdue","taskReopened","priorityChanged","newComment","deadlineReminder"].forEach((e) => socket.on(e, refresh));
    return () => { socket.disconnect(); };
  }, [employeeId, currentPage]);

  // fetch on filter change
  useEffect(() => {
    const t = setTimeout(() => fetchTasks(currentPage), 300);
    return () => clearTimeout(t);
  }, [currentPage, pageLimit, searchQuery, selectedStatus, selectedPriority, selectedEmployeeFilter, dueDateFilter, employeeId]);

  const fetchTasks = async (page = currentPage) => {
    if (isMyTask && !employeeId) return;
    setLoading(true);
    let url = `/api/tasks?page=${page}&limit=${pageLimit}`;

    // ── Data scoping: non-admins only see their own tasks ──
    if (!isAdmin) {
      // Always filter by the logged-in employee — they only see tasks
      // assigned to them or created by them, regardless of which page they're on
      if (employeeId) url += `&employeeId=${employeeId}`;
    } else {
      // Admin: full access — optionally filter by employee on manage page
      if (isMyTask) url += `&employeeId=${employeeId}`;
      if (!isMyTask && selectedEmployeeFilter) url += `&employeeId=${selectedEmployeeFilter}`;
    }

    if (searchQuery)     url += `&search=${encodeURIComponent(searchQuery)}`;
    if (selectedStatus)  url += `&status=${selectedStatus}`;
    if (selectedPriority) url += `&priority=${selectedPriority}`;
    if (dueDateFilter)   url += `&dueDate=${dueDateFilter}`;
    try {
      const res = await apiClient.get(url);
      setTasks(processTasks(res.data?.tasks || []));
      setTotalPages(res.data?.totalPages || 1);
      setTotalTasks(res.data?.totalCount || res.data?.stats?.total || 0);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const fetchTaskDetail = async (id: string) => {
    const res = await apiClient.get(`/api/tasks?id=${id}`);
    setTaskDetail(res.data);
  };

  const openStatusModal = (item: any) => {
    if (item.status === "OVERDUE") { toast.error("Overdue task status cannot be changed."); return; }
    if (item.status === "BLOCKED") { toast.error("Blocked task status cannot be changed."); return; }
    setSelectedItem(item); setShowStatusModal(true);
  };

  const handleStatus = async (status: string) => {
    if (!selectedItem) return;
    if (status === "BLOCKED") { setShowStatusModal(false); setShowBlockModal(true); return; }
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, { ...selectedItem, status, statusUpdatedAt: new Date() });
      fetchTasks(); setShowStatusModal(false);
      if (panelTask?._id === selectedItem._id) setPanelTask((p: any) => ({ ...p, status }));
    } catch { toast.error("Status update failed"); }
  };

  const handleBlockTask = async (reason: string, responsibleId?: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, { ...selectedItem, status: "BLOCKED", statusUpdatedAt: new Date().toISOString(), blockedReason: reason.trim(), blockedBy: { employeeName, employeeId, employeeEmail }, blockedResponsible: responsibleId ? { id: responsibleId } : undefined });
      fetchTasks(); setShowBlockModal(false);
      toast.success("Task blocked");
    } catch { toast.error("Failed to block task"); }
  };

  const handleReopenTask = async (reason: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, { ...selectedItem, status: "PENDING", statusUpdatedAt: new Date().toISOString(), reopenedAt: new Date().toISOString(), reopenReason: reason.trim() });
      fetchTasks(); setShowReopenModal(false); setPanelTask(null);
      toast.success("Task reopened");
    } catch { toast.error("Failed to reopen task"); }
  };

  const handleDelete = async () => {
    if (!selectedItem) return;
    try {
      await apiClient.delete(`/api/tasks?id=${selectedItem._id}`);
      setTasks((prev) => prev.filter((t) => t._id !== selectedItem._id));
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
        setPanelTask((p: any) => ({
          ...p, remark, remarkUpdatedAt,
          ...(subtasks !== undefined ? { subtasks } : {}),
        }));
      }
      fetchTasks();
    } catch { toast.error("Failed to save remark"); }
  };

  const handleDeadlineChange = async (newDate: string, reason: string) => {
    if (!selectedItem) return;
    try {
      await apiClient.put(`/api/tasks?id=${selectedItem._id}`, { ...selectedItem, dueDate: newDate, deadlineChangeReason: reason, deadlineChangeRequestedAt: new Date().toISOString() });
      fetchTasks(); setShowDeadlineModal(false);
      toast.success("Deadline change requested");
    } catch { toast.error("Failed to update deadline"); }
  };

  const handleSaveTask = async (title: string, description?: string, priority?: string, attachment?: string, deadline?: string, subtasks?: any[], assignedTo?: { id: string; name: string }, attachmentsFromModal?: string[]) => {
    try {
      setLoading(true);
      const assignedAt = new Date().toISOString();
      let finalAttachments = attachmentsFromModal || [];
      if (taskDetail?._id) {
        finalAttachments = [...new Set([...(taskDetail.attachments || []), ...finalAttachments])];
      }
      const payload: any = { name: title.trim(), desc: description?.trim() || "", priority: priority || "MEDIUM", dueDate: deadline || null, subtasks: subtasks || [], status: taskDetail ? taskDetail.status : "PENDING", by: { employeeName, employeeId, employeeEmail }, attachments: finalAttachments, img: attachment || finalAttachments[0] || null };
      if (assignedTo?.id) payload.employee = { id: assignedTo.id, name: assignedTo.name, assignedAt };
      const res = taskDetail?._id ? await apiClient.put(`/api/tasks?id=${taskDetail._id}`, payload) : await apiClient.post("/api/tasks", payload);
      if (res.status === 200 || res.status === 201) { await fetchTasks(); setShowTaskModal(false); toast.success(taskDetail ? "Task updated!" : "Task created!"); }
    } catch { toast.error("Failed to save task"); }
    finally { setLoading(false); }
  };

  // ── Drag & Drop ──
  const handleDragStart = useCallback((id: string, fromStatus: string) => {
    setDraggingId(id); setDraggingFromStatus(fromStatus);
  }, []);

  const handleDragOver = useCallback((colKey: string) => {
    setDragOverCol(colKey);
  }, []);

  const handleDrop = useCallback(async (toStatus: string) => {
    if (!draggingId || !draggingFromStatus || draggingFromStatus === toStatus) {
      setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null); return;
    }
    if (toStatus === "OVERDUE") { toast.error("Cannot manually set task to Overdue"); setDraggingId(null); setDragOverCol(null); return; }
    const task = tasks.find((t) => t._id === draggingId);
    if (!task) { setDraggingId(null); setDragOverCol(null); return; }
    if (["OVERDUE","BLOCKED"].includes(task.status)) { toast.error(`Cannot move a ${task.status.toLowerCase()} task`); setDraggingId(null); setDragOverCol(null); return; }

    // Optimistic update
    setTasks((prev) => prev.map((t) => t._id === draggingId ? { ...t, status: toStatus } : t));
    if (panelTask?._id === draggingId) setPanelTask((p: any) => ({ ...p, status: toStatus }));

    try {
      await apiClient.put(`/api/tasks?id=${draggingId}`, { ...task, status: toStatus, statusUpdatedAt: new Date().toISOString() });
      toast.success(`Moved to ${toStatus.charAt(0) + toStatus.slice(1).toLowerCase()}`);
    } catch {
      // Revert
      setTasks((prev) => prev.map((t) => t._id === draggingId ? { ...t, status: draggingFromStatus! } : t));
      toast.error("Failed to update status");
    }
    setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null);
  }, [draggingId, draggingFromStatus, tasks, panelTask]);

  const clearFilters = () => {
    setSearchQuery(""); setSelectedStatus(""); setSelectedPriority("");
    setSelectedEmployeeFilter(""); setDueDateFilter(""); changePage(1);
  };

  const permKey = isMyTask ? "mytask" : "taskmanage";

  return (
    <RouteGuard requiredPermission={permKey}>
      <div className="min-h-screen bg-[#f8f9fb]" onDragEnd={() => { setDraggingId(null); setDraggingFromStatus(null); setDragOverCol(null); }}>

        {/* ── Header ── */}
        <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50">
          <div className="w-full px-4 sm:px-6">
            <div className="flex items-center justify-between h-14 gap-3">
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-semibold text-gray-900">{isMyTask ? "My Tasks" : "Tasks"}</h1>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium">{totalTasks}</span>
              </div>

              <div className="flex items-center gap-2 flex-1 justify-end">
                {/* Search */}
                <div className="relative hidden sm:block">
                  <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                  <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); changePage(1); }} placeholder="Search…"
                    className="pl-8 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none w-48 bg-gray-50 focus:bg-white transition-colors" />
                  {searchQuery && <button onClick={() => { setSearchQuery(""); changePage(1); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><FontAwesomeIcon icon={faTimes} className="text-xs" /></button>}
                </div>

                {/* View toggle */}
                <div className="flex items-center bg-gray-100 rounded-lg p-0.5 gap-0.5">
                  <button onClick={() => setViewMode("list")} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition ${viewMode === "list" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                    <FontAwesomeIcon icon={faTableList} className="text-[11px]" />List
                  </button>
                  <button onClick={() => setViewMode("kanban")} className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition ${viewMode === "kanban" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                    <FontAwesomeIcon icon={faKaaba} className="text-[11px]" />Board
                  </button>
                </div>

                {/* Filters */}
                <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border transition font-medium ${showFilters || activeFilters > 0 ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  <FontAwesomeIcon icon={faFilter} className="text-xs" />Filters
                  {activeFilters > 0 && <span className="bg-indigo-600 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">{activeFilters}</span>}
                </button>

                {!isMyTask && checkButtonVisibility(permissions, "taskmanage", "add") && (
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => { setTaskDetail(null); setShowTaskModal(true); }}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition shadow-sm">
                    <FontAwesomeIcon icon={faPlus} className="text-xs" />New Task
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* ── Filter Bar ── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="bg-white border-b border-gray-100 overflow-visible z-30 relative">
              <div className="w-full px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3 ">
                <div className="sm:hidden relative flex-1 min-w-[200px]">
                  <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                  <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); changePage(1); }} placeholder="Search…" className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white" />
                </div>
                {!isMyTask && employees.length > 0 && (
                  <div className="w-52">
                    <SearchableSelect options={employees} value={selectedEmployeeFilter} onChange={(v: any) => { setSelectedEmployeeFilter(v || ""); changePage(1); }} placeholder="Employee"
                      //@ts-ignore
                      isClearable />
                  </div>
                )}
                <div className="relative">
                  <FontAwesomeIcon icon={faCalendarAlt} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none" />
                  <input type="date" value={dueDateFilter} onChange={(e) => { setDueDateFilter(e.target.value); changePage(1); }} className="pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white" />
                </div>
                <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); changePage(1); }} className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white">
                  <option value="">All Statuses</option>
                  {["PENDING","PROGRESS","REVIEW","BLOCKED","DONE","OVERDUE"].map((s) => <option key={s} value={s}>{s.charAt(0)+s.slice(1).toLowerCase()}</option>)}
                </select>
                <select value={selectedPriority} onChange={(e) => { setSelectedPriority(e.target.value); changePage(1); }} className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white">
                  <option value="">All Priorities</option>
                  {["HIGH","MEDIUM","LOW"].map((p) => <option key={p} value={p}>{p.charAt(0)+p.slice(1).toLowerCase()}</option>)}
                </select>
                {activeFilters > 0 && <button onClick={clearFilters} className="text-sm text-rose-500 hover:text-rose-700 font-medium transition">Clear all</button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Body ── */}
        <div className="w-full px-4 sm:px-6 py-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <StatCard label="Total" value={stats.total} color="text-gray-800" />
            <StatCard label="In Progress" value={stats.progress} color="text-blue-600" />
            <StatCard label="Done" value={stats.done} color="text-emerald-600" />
            <StatCard label="Overdue" value={stats.overdue} color="text-red-600" />
          </div>

          {/* ── Kanban Board ── */}
          {viewMode === "kanban" && (
            <div className="overflow-x-auto pb-4">
              {loading ? (
                <div className="py-16 flex justify-center"><Loader /></div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-4 text-xs text-gray-400">
                    <FontAwesomeIcon icon={faGripVertical} />
                    <span>Drag cards between columns to update status</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3" style={{ minWidth: 700 }}>

                    {KANBAN_COLUMNS.map((col) => (
                      <KanbanColumn
                        key={col.key}
                        col={col}
                        tasks={kanbanGroups[col.key] || []}
                        onOpen={setPanelTask}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        dragOverCol={dragOverCol}
                        draggingId={draggingId}
                      />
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
              ) : tasks.length === 0 ? (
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
                        {["Task Name","Assignee","Status","Priority","Due Date","Progress",""].map((h) => (
                          <th key={h} className={`px-4 py-3 text-left text-[11px] font-bold text-slate-400 uppercase tracking-wider ${h === "Progress" ? "hidden lg:table-cell" : ""} ${h === "" ? "w-20" : ""}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {tasks.map((task, i) => (
                        <TaskRow key={task._id} task={task} index={i} permissions={permissions} isMyTask={isMyTask}
                          onOpen={setPanelTask}
                          onEdit={(t: any) => { setShowTaskModal(true); fetchTaskDetail(t._id); }}
                          onDelete={(t: any) => { setSelectedItem(t); setShowDeleteModal(true); }}
                          onStatusChange={openStatusModal}
                          onReopen={(t: any) => { setSelectedItem(t); setShowReopenModal(true); }}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="px-4 py-3 border-t border-gray-50 flex justify-center bg-gray-50/40">
                <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={changePage} onPageLimitChange={(l) => { setPageLimit(l); changePage(1); }} pageLimit={pageLimit} />
              </div>
            </div>
          )}
        </div>

        {/* ── Detail Panel ── */}
        {panelTask && (
          <TaskDetailPanel
            task={panelTask}
            onClose={() => setPanelTask(null)}
            onEdit={(t: any) => { setShowTaskModal(true); fetchTaskDetail(t._id); }}
            onDelete={(t: any) => { setSelectedItem(t); setShowDeleteModal(true); }}
            onReopen={(t: any) => { setSelectedItem(t); setShowReopenModal(true); }}
            onStatusChange={openStatusModal}
            onRemarkSave={handleRemarkSave}
            onDeadlineChange={(t: any) => { setSelectedItem(t); setShowDeadlineModal(true); }}
            permissions={permissions}
            isMyTask={isMyTask}
          />
        )}

        {/* ── Modals ── */}
        <DeleteModal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} onDelete={handleDelete} />
        <StatusModal show={showStatusModal} onClose={() => setShowStatusModal(false)} onStatusChange={handleStatus} onRequestBlock={() => setShowBlockModal(true)} />
        {!isMyTask && (
          <TaskModal show={showTaskModal} onClose={() => setShowTaskModal(false)} onSave={handleSaveTask} name="Task"
            defaultValue={taskDetail?.name} defaultDesc={taskDetail?.desc} defaultPriority={taskDetail?.priority}
            defaultImg={taskDetail?.img} defaultDeadline={taskDetail?.dueDate} defaultSubtasks={taskDetail?.subtasks || []}
            defaultAttachments={taskDetail?.attachments || []}
            defaultAssignedTo={taskDetail?.employee ? { id: taskDetail.employee.id, name: taskDetail.employee.name } : undefined}
          />
        )}
        <ReopenTaskModal isOpen={showReopenModal} onClose={() => setShowReopenModal(false)} taskName={selectedItem?.name || "this task"} onConfirm={handleReopenTask} />
        <BlockTaskModal isOpen={showBlockModal} onClose={() => setShowBlockModal(false)} task={selectedItem} employees={employees} onConfirm={handleBlockTask} />
        <DeadlineChangeModal isOpen={showDeadlineModal} onClose={() => setShowDeadlineModal(false)} task={selectedItem} onConfirm={handleDeadlineChange} />
      </div>
    </RouteGuard>
  );
};

// ─── Exported page wrappers ───────────────────────────────────────────────────
export default function TaskManagePage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader /></div>}>
      <UnifiedTaskPageContent mode="manage" />
    </Suspense>
  );
}
/* export const MyTaskPage = () => (
  <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader /></div>}>
    <UnifiedTaskPageContent mode="mytask" />
  </Suspense>
); */

/* export default TaskManagePage; */