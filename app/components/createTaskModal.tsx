"use client";

import React, { useEffect, useRef, useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faUpload,
  faFilePdf,
  faImage,
  faCalendarAlt,
  faUserTie,
  faPlus,
  faTrashCan,
  faFlag,
  faListCheck,
  faPaperclip,
  faXmark,
  faCheckCircle,
  faCircle,
  faChevronDown,
  faChevronUp,
  faPen,
  faCircleNotch,
} from "@fortawesome/free-solid-svg-icons";
import SearchableSelect from "./searchableSelect";
import apiClient from "../utils/apiClient";
import toast from "react-hot-toast";   // ← Added for better UX

// ─── Types ────────────────────────────────────────────────────────────────
interface Subtask {
  text: string;
  completed: boolean;
  priority: "HIGH" | "MEDIUM" | "LOW";
  assignedTo?: { id: string; name: string; assignedAt: string };
  dueDate?: string;
}

interface EmployeeOption { label: string; value: string; }

interface TaskFormValues {
  name: string;
  desc: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  attachments: string[];
  deadline: string;
  subtasks: Subtask[];
  newSubtaskText: string;
  assignedTo: string;
}

interface TaskModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (
    name: string, 
    desc?: string, 
    priority?: string, 
    imageUrl?: string,
    deadline?: string, 
    subtasks?: Subtask[],
    assignedTo?: { id: string; name: string }, 
    attachments?: string[]
  ) => void;
  name: string;
  defaultValue?: string;
  defaultDesc?: string;
  defaultPriority?: "HIGH" | "MEDIUM" | "LOW";
  defaultImg?: string;
  defaultAttachments?: string[];
  defaultDeadline?: string;
  defaultSubtasks?: Subtask[];
  defaultAssignedTo?: { id: string; name: string };
}

// ─── Design tokens — mirrors UnifiedTaskPage exactly ─────────────────────────
const PRIORITY_CFG = {
  HIGH: {
    label: "High",   dot: "bg-rose-500",
    color: "text-rose-600",   bg: "bg-rose-50",
    border: "border-rose-200",
    active: "bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-200",
  },
  MEDIUM: {
    label: "Medium", dot: "bg-amber-400",
    color: "text-amber-600",  bg: "bg-amber-50",
    border: "border-amber-200",
    active: "bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-200",
  },
  LOW: {
    label: "Low",    dot: "bg-emerald-500",
    color: "text-emerald-600",bg: "bg-emerald-50",
    border: "border-emerald-200",
    active: "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-200",
  },
} as const;

// ─── Avatar — same as UnifiedTaskPage ────────────────────────────────────────
const Avatar = ({ name, size = "sm" }: { name: string; size?: "sm" | "md" | "lg" }) => {
  const initials = (name || "?").split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const palette = ["bg-violet-500","bg-blue-500","bg-emerald-500","bg-amber-500","bg-rose-500","bg-indigo-500","bg-teal-500"];
  const color = palette[(initials.charCodeAt(0) || 0) % palette.length];
  const sz = size === "lg" ? "w-9 h-9 text-sm" : size === "md" ? "w-7 h-7 text-xs" : "w-6 h-6 text-[10px]";
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {initials}
    </div>
  );
};

// ─── PriorityBadge — same as UnifiedTaskPage ─────────────────────────────────
const PriorityBadge = ({ priority }: { priority: string }) => {
  const cfg = PRIORITY_CFG[(priority?.toUpperCase() as keyof typeof PRIORITY_CFG)] || PRIORITY_CFG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
      <FontAwesomeIcon icon={faFlag} className="text-[9px]" />{cfg.label}
    </span>
  );
};

// ─── Field label ──────────────────────────────────────────────────────────────
const FieldLabel = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
    {children}{required && <span className="text-rose-500 ml-0.5">*</span>}
  </label>
);

// ─── Collapsible section card ─────────────────────────────────────────────────
const SectionCard = ({
  title, icon, badge, children, defaultOpen = true,
}: { title: string; icon: any; badge?: number; children: React.ReactNode; defaultOpen?: boolean }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-gray-50/60 transition-colors group">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-100 transition-colors">
            <FontAwesomeIcon icon={icon} className="text-indigo-600 text-xs" />
          </span>
          <span className="text-sm font-semibold text-gray-800">{title}</span>
          {badge !== undefined && badge > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-600">{badge}</span>
          )}
        </div>
        <FontAwesomeIcon icon={open ? faChevronUp : faChevronDown} className="text-gray-400 text-xs" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }} className="overflow-hidden">
            <div className="px-5 pb-5 pt-1 border-t border-gray-50">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────
const TaskModal: React.FC<TaskModalProps> = ({
  show, onClose, onSave, name,
  defaultValue = "", defaultDesc = "", defaultPriority = "MEDIUM",
  defaultImg = "", defaultAttachments = [], defaultDeadline = "",
  defaultSubtasks = [], defaultAssignedTo,
}) => {
  const [loadingUpload, setLoadingUpload] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const formikRef = useRef<any>(null);

  useEffect(() => { if (show) fetchEmployees(); }, [show]);

  const fetchEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const resp = await apiClient.get<any[]>("/api/employees");
      setEmployees(
        (resp.data || [])
          .map((e: any) => ({ 
            label: e.basicField?.name || e.basicField?.email || "Unknown", 
            value: e._id 
          }))
          .filter(Boolean)
      );
    } catch { /* silent */ }
    finally { setLoadingEmployees(false); }
  };

  useEffect(() => {
    if (show) {
      const initAtt = defaultAttachments.length ? defaultAttachments : defaultImg ? [defaultImg] : [];
      setPreviewUrls(initAtt);
      formikRef.current?.resetForm({
        values: {
          name: defaultValue,
          desc: defaultDesc,
          priority: defaultPriority,
          attachments: initAtt,
          deadline: defaultDeadline || "",
          subtasks: defaultSubtasks,
          newSubtaskText: "",
          assignedTo: defaultAssignedTo?.id || "",
        },
      });
    }
  }, [show, defaultValue, defaultDesc, defaultPriority, defaultDeadline, defaultSubtasks, defaultAssignedTo, defaultAttachments, defaultImg]);

  // ── VALIDATION SCHEMA (FIXED) ─────────────────────────────────────────────
  const validationSchema = Yup.object({
    name: Yup.string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .required(`${name} title is required`),
    
    desc: Yup.string()
      .trim()
      .min(10, "Description must be at least 10 characters")   // ← Added minimum length
      .max(500, "Description cannot exceed 500 characters")
      .required("Description is required"),                     // ← FIXED: Now required

    priority: Yup.string().oneOf(["HIGH", "MEDIUM", "LOW"]),
    deadline: Yup.date().required("Due date is required").nullable(),
    attachments: Yup.array().of(Yup.string().url()),
    assignedTo: Yup.string().nullable(),
  });

  const isImgUrl = (u: string) => /\.(jpe?g|png|gif|webp|bmp|svg)(\?.*)?$/i.test(u);
  const isPdfUrl = (u: string) => /\.pdf(\?.*)?$/i.test(u);

  const handleFiles = async (
    files: FileList,
    setFieldValue: (f: string, v: any) => void,
    current: string[] = []
  ) => {
    if (!files.length) return;
    setLoadingUpload(true);
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const folder = file.type.startsWith("image/") ? "images" : "files";
        const signRes = await fetch("/api/auth/sign_s3", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, fileType: file.type, folderName: folder }),
        });
        if (!signRes.ok) throw new Error(`Signed URL failed: ${file.name}`);
        const { uploadURL, fileURL } = await signRes.json();
        await fetch(uploadURL, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
        uploaded.push(fileURL);
      }
      const updated = [...current, ...uploaded];
      setFieldValue("attachments", updated);
      setPreviewUrls(updated);
    } catch {
      toast.error("One or more files failed to upload.");
    } finally {
      setLoadingUpload(false);
    }
  };

  const onDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const onDrop = (e: React.DragEvent, setFV: any, vals: any) => {
    e.preventDefault(); e.stopPropagation(); 
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      handleFiles(e.dataTransfer.files, setFV, vals.attachments);
    }
  };

  if (!show) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/25 backdrop-blur-[3px] flex items-center justify-center z-[80] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.97, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.97, y: 20, opacity: 0 }}
            className="bg-[#f8f9fb] rounded-2xl shadow-2xl w-full max-w-[780px] max-h-[92vh] flex flex-col overflow-hidden border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shadow-indigo-200 flex-shrink-0">
                  <FontAwesomeIcon icon={defaultValue ? faPen : faPlus} className="text-white text-sm" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-gray-900 leading-tight">
                    {defaultValue ? `Edit ${name}` : `Create ${name}`}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">Fill in the details below</p>
                </div>
              </div>
              <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition">
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto">
              <Formik<TaskFormValues>
                innerRef={formikRef}
                initialValues={{
                  name: defaultValue,
                  desc: defaultDesc,
                  priority: defaultPriority,
                  attachments: defaultAttachments.length ? defaultAttachments : defaultImg ? [defaultImg] : [],
                  deadline: defaultDeadline || "",
                  subtasks: defaultSubtasks,
                  newSubtaskText: "",
                  assignedTo: defaultAssignedTo?.id || "",
                }}
                validationSchema={validationSchema}
                onSubmit={(values) => {
                  const emp = employees.find((e) => e.value === values.assignedTo);

                  onSave(
                    values.name.trim(),
                    values.desc.trim(),                   
                    values.priority,
                    values.attachments?.[0],
                    values.deadline || undefined,
                    values.subtasks.length ? values.subtasks : undefined,
                    emp ? { id: emp.value, name: emp.label } : undefined,
                    values.attachments.length ? values.attachments : undefined
                  );
                  onClose();
                }}
              >
                {({ values, setFieldValue, isSubmitting }) => (
                  <Form className="flex flex-col">
                    <div className="p-5 space-y-3.5">

                      {/* Task Details Section */}
                      <SectionCard title="Task Details" icon={faListCheck}>
                        <div className="pt-4 space-y-4">

                          {/* Title */}
                          <div>
                            <FieldLabel required>Title</FieldLabel>
                            <Field
                              name="name"
                              placeholder="e.g., Finalize Q2 Marketing Campaign"
                              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 focus:bg-white outline-none"
                            />
                            <ErrorMessage name="name" component="p" className="mt-1 text-xs text-rose-500 font-medium" />
                          </div>

                          {/* Description — NOW REQUIRED */}
                          <div>
                            <FieldLabel required>Description</FieldLabel>
                            <Field
                              as="textarea"
                              name="desc"
                              rows={4}
                              placeholder="Add context, requirements, links or detailed notes..."
                              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 focus:bg-white outline-none resize-none"
                            />
                            <ErrorMessage name="desc" component="p" className="mt-1 text-xs text-rose-500 font-medium" />
                          </div>

                          {/* Assignee + Due Date */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                            {/* Assignee */}
                            <div>
                              <FieldLabel>
                                <FontAwesomeIcon icon={faUserTie} className="text-indigo-400 mr-1" />
                                Assignee
                              </FieldLabel>
                              {loadingEmployees ? (
                                <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
                              ) : (
                                <SearchableSelect
                                  options={employees}
                                  value={values.assignedTo}
                                  onChange={(val) => setFieldValue("assignedTo", val || "")}
                                  placeholder="Select team member…"
                                  //@ts-ignore
                                  isClearable
                                />
                              )}
                              <AnimatePresence>
                                {values.assignedTo && employees.find((e) => e.value === values.assignedTo) && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                                    className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg"
                                  >
                                    <Avatar name={employees.find((e) => e.value === values.assignedTo)?.label || ""} />
                                    <span className="text-xs font-medium text-indigo-700 truncate">
                                      {employees.find((e) => e.value === values.assignedTo)?.label}
                                    </span>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {/* Due Date */}
                            <div>
                              <FieldLabel required>
                                <FontAwesomeIcon icon={faCalendarAlt} className="text-indigo-400 mr-1" />
                                Due Date
                              </FieldLabel>
                              <Field
                                type="date" name="deadline"
                                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 focus:bg-white outline-none transition-all"
                              />
                              <ErrorMessage name="deadline" component="p" className="mt-1 text-xs text-rose-500 font-medium" />
                            </div>
                          </div>

                          {/* Priority */}
                          <div>
                            <FieldLabel>
                              <FontAwesomeIcon icon={faFlag} className="text-indigo-400 mr-1" />
                              Priority
                            </FieldLabel>
                            <div className="flex gap-2">
                              {(["HIGH", "MEDIUM", "LOW"] as const).map((p) => {
                                const cfg = PRIORITY_CFG[p];
                                const active = values.priority === p;
                                return (
                                  <motion.button
                                    key={p} type="button"
                                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                    onClick={() => setFieldValue("priority", p)}
                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded-xl border transition-all
                                      ${active ? cfg.active : `${cfg.bg} ${cfg.color} ${cfg.border} hover:opacity-80`}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white/80" : cfg.dot}`} />
                                    {cfg.label}
                                    {active && <FontAwesomeIcon icon={faCheckCircle} className="text-[9px] opacity-70" />}
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </SectionCard>

                      {/* ══ SECTION 2 — Attachments ══════════════════════ */}
                      <SectionCard
                        title="Attachments" icon={faPaperclip}
                        badge={previewUrls.length}
                        defaultOpen={previewUrls.length > 0}
                      >
                        <div className="pt-4">
                          <div
                            className={`relative border-2 border-dashed rounded-xl transition-all
                              ${dragActive ? "border-indigo-400 bg-indigo-50/50" : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50/60"}`}
                            onDragEnter={onDrag} onDragLeave={onDrag} onDragOver={onDrag}
                            onDrop={(e) => onDrop(e, setFieldValue, values)}
                          >
                            {previewUrls.length > 0 ? (
                              <div className="p-4">
                                <div className="flex flex-wrap gap-3">
                                  {previewUrls.map((url, i) => (
                                    <motion.div key={i} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} className="relative group/att">
                                      {isImgUrl(url) ? (
                                        <img src={url} alt="" className="h-16 w-16 object-cover rounded-xl border border-gray-100 shadow-sm" />
                                      ) : isPdfUrl(url) ? (
                                        <div className="h-16 w-16 flex items-center justify-center bg-red-50 rounded-xl border border-red-100 shadow-sm">
                                          <FontAwesomeIcon icon={faFilePdf} className="text-red-500 text-2xl" />
                                        </div>
                                      ) : (
                                        <div className="h-16 w-16 flex items-center justify-center bg-gray-100 rounded-xl border border-gray-200 shadow-sm">
                                          <FontAwesomeIcon icon={faImage} className="text-gray-400 text-2xl" />
                                        </div>
                                      )}
                                      <button type="button"
                                        onClick={() => {
                                          const u = previewUrls.filter((_,j)=>j!==i);
                                          setPreviewUrls(u); setFieldValue("attachments", u);
                                        }}
                                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-[9px] flex items-center justify-center shadow opacity-0 group-hover/att:opacity-100 transition-opacity"
                                      >
                                        <FontAwesomeIcon icon={faTimes} />
                                      </button>
                                    </motion.div>
                                  ))}
                                  {/* Add-more tile */}
                                  <label className="h-16 w-16 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/60 transition-all text-gray-400 hover:text-indigo-500">
                                    <FontAwesomeIcon icon={faPlus} className="text-sm mb-0.5" />
                                    <span className="text-[9px] font-semibold">Add</span>
                                    <input type="file" multiple accept="image/*,application/pdf" className="hidden"
                                      onChange={(e) => e.target.files && handleFiles(e.target.files, setFieldValue, values.attachments)} />
                                  </label>
                                </div>
                              </div>
                            ) : (
                              <label className="flex flex-col items-center justify-center py-9 cursor-pointer">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center mb-2.5">
                                  <FontAwesomeIcon icon={faUpload} className="text-indigo-500" />
                                </div>
                                <p className="text-sm font-medium text-gray-600">Drop files or <span className="text-indigo-600 font-semibold">browse</span></p>
                                <p className="text-xs text-gray-400 mt-0.5">Images & PDFs supported</p>
                                <input type="file" multiple accept="image/*,application/pdf" className="hidden"
                                  onChange={(e) => e.target.files && handleFiles(e.target.files, setFieldValue, values.attachments)} />
                              </label>
                            )}
                            {/* Upload overlay */}
                            <AnimatePresence>
                              {loadingUpload && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                  className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl flex items-center justify-center gap-2">
                                  <FontAwesomeIcon icon={faCircleNotch} className="text-indigo-600 text-lg animate-spin" />
                                  <span className="text-sm font-medium text-indigo-600">Uploading…</span>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </SectionCard>

                      {/* ══ SECTION 3 — Subtasks ══════════════════════════ */}
                      <SectionCard title="Subtasks" icon={faListCheck} badge={values.subtasks?.length} defaultOpen>
                        <div className="pt-4 space-y-3">

                          {/* Subtask list */}
                          <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-0.5">
                            <AnimatePresence initial={false}>
                              {values.subtasks?.map((sub: Subtask, idx: number) => (
                                <motion.div key={idx}
                                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                                  animate={{ opacity: 1, y: 0,  scale: 1    }}
                                  exit={{   opacity: 0, x: 24,  height: 0   }}
                                  transition={{ duration: 0.18 }}
                                  className="group/sub bg-gray-50 hover:bg-gray-100/70 border border-gray-100 hover:border-gray-200 rounded-xl p-4 transition-colors"
                                >
                                  {/* Row 1: check + name + priority badge + delete */}
                                  <div className="flex items-start gap-3 mb-3">
                                    <button type="button"
                                      onClick={() => {
                                        const ns = [...values.subtasks];
                                        ns[idx] = { ...sub, completed: !sub.completed };
                                        setFieldValue("subtasks", ns);
                                      }}
                                      className="mt-0.5 flex-shrink-0"
                                    >
                                      <FontAwesomeIcon
                                        icon={sub.completed ? faCheckCircle : faCircle}
                                        className={`text-base transition-colors ${sub.completed ? "text-emerald-500" : "text-gray-300 hover:text-gray-400"}`}
                                      />
                                    </button>
                                    <p className={`flex-1 text-sm font-medium leading-snug min-w-0 break-words ${sub.completed ? "line-through text-gray-400" : "text-gray-800"}`}>
                                      {sub.text}
                                    </p>
                                    <PriorityBadge priority={sub.priority} />
                                    <button type="button"
                                      onClick={() => setFieldValue("subtasks", values.subtasks.filter((_, i) => i !== idx))}
                                      className="p-1 text-gray-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition opacity-0 group-hover/sub:opacity-100 flex-shrink-0"
                                    >
                                      <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
                                    </button>
                                  </div>

                                  {/* Row 2: Assigned / Due / Priority controls */}
                                  <div className="grid grid-cols-3 gap-2.5 pl-8">

                                    {/* Assigned */}
                                    <div>
                                      <span className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Assigned</span>
                                      <select
                                        value={sub.assignedTo?.id || ""}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          const emp = employees.find((em) => em.value === v);
                                          const ns = [...values.subtasks];
                                          ns[idx] = { ...sub, assignedTo: emp ? { id: v, name: emp.label, assignedAt: new Date().toISOString() } : undefined };
                                          setFieldValue("subtasks", ns);
                                        }}
                                        className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none transition"
                                      >
                                        <option value="">— none —</option>
                                        {employees.map((emp) => <option key={emp.value} value={emp.value}>{emp.label}</option>)}
                                      </select>
                                      {sub.assignedTo?.name && (
                                        <div className="mt-1 flex items-center gap-1.5">
                                          <Avatar name={sub.assignedTo.name} size="sm" />
                                          <span className="text-[10px] text-gray-500 truncate">{sub.assignedTo.name}</span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Due */}
                                    <div>
                                      <span className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Due</span>
                                      <input type="date" value={sub.dueDate || ""}
                                        onChange={(e) => {
                                          const ns = [...values.subtasks];
                                          ns[idx] = { ...sub, dueDate: e.target.value || undefined };
                                          setFieldValue("subtasks", ns);
                                        }}
                                        className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none transition"
                                      />
                                    </div>

                                    {/* Priority buttons */}
                                    <div>
                                      <span className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Priority</span>
                                      <div className="flex gap-1">
                                        {(["HIGH","MEDIUM","LOW"] as const).map((p) => {
                                          const cfg = PRIORITY_CFG[p];
                                          const active = sub.priority === p;
                                          return (
                                            <button key={p} type="button"
                                              onClick={() => {
                                                const ns = [...values.subtasks];
                                                ns[idx] = { ...sub, priority: p };
                                                setFieldValue("subtasks", ns);
                                              }}
                                              className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg border transition-all
                                                ${active ? cfg.active : `${cfg.bg} ${cfg.color} ${cfg.border} hover:opacity-80`}`}
                                            >
                                              {p[0]}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              ))}
                            </AnimatePresence>

                            {/* Empty state */}
                            {!values.subtasks?.length && (
                              <div className="flex flex-col items-center justify-center py-8 bg-gray-50/60 rounded-xl border border-dashed border-gray-200">
                                <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center mb-2">
                                  <FontAwesomeIcon icon={faListCheck} className="text-gray-400 text-sm" />
                                </div>
                                <p className="text-sm font-medium text-gray-500">No subtasks yet</p>
                                <p className="text-xs text-gray-400 mt-0.5">Add your first subtask below</p>
                              </div>
                            )}
                          </div>

                          {/* Add subtask input */}
                          <div className="flex gap-2 bg-white border border-gray-200 rounded-xl p-1.5 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                            <Field
                              name="newSubtaskText"
                              placeholder="New subtask… (Enter or click Add)"
                              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  const v = (e.target as HTMLInputElement).value.trim();
                                  if (v) {
                                    setFieldValue("subtasks", [...values.subtasks, { text: v, completed: false, priority: "MEDIUM" }]);
                                    setFieldValue("newSubtaskText", "");
                                  }
                                }
                              }}
                              className="flex-1 px-3 py-2 text-sm text-gray-700 bg-transparent focus:outline-none placeholder-gray-400"
                            />
                            <motion.button type="button"
                              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                              onClick={() => {
                                const v = values.newSubtaskText?.trim();
                                if (v) {
                                  setFieldValue("subtasks", [...values.subtasks, { text: v, completed: false, priority: "MEDIUM" }]);
                                  setFieldValue("newSubtaskText", "");
                                }
                              }}
                              disabled={!values.newSubtaskText?.trim()}
                              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                            >
                              <FontAwesomeIcon icon={faPlus} className="text-[10px]" />Add
                            </motion.button>
                          </div>
                        </div>
                      </SectionCard>

                    </div>{/* /p-5 */}

                    {/* ══ STICKY FOOTER ════════════════════════════════════ */}
                    <div className="flex-shrink-0 sticky bottom-0 px-5 py-4 bg-white border-t border-gray-100 flex items-center justify-between gap-3 z-10">

                      {/* Live summary pills */}
                      <div className="hidden sm:flex items-center gap-2 flex-wrap min-w-0">
                        {values.priority && <PriorityBadge priority={values.priority} />}

                        {values.subtasks?.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-50 text-slate-500 border border-slate-200">
                            <FontAwesomeIcon icon={faListCheck} className="text-[9px]" />
                            {values.subtasks.length} subtask{values.subtasks.length !== 1 ? "s" : ""}
                          </span>
                        )}

                        {values.attachments?.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-50 text-slate-500 border border-slate-200">
                            <FontAwesomeIcon icon={faPaperclip} className="text-[9px]" />
                            {values.attachments.length} file{values.attachments.length !== 1 ? "s" : ""}
                          </span>
                        )}

                        {values.assignedTo && employees.find((e) => e.value === values.assignedTo) && (
                          <div className="flex items-center gap-1.5">
                            <Avatar name={employees.find((e) => e.value === values.assignedTo)?.label || ""} />
                            <span className="text-xs text-gray-500 truncate max-w-[90px]">
                              {employees.find((e) => e.value === values.assignedTo)?.label}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Cancel + Submit */}
                      <div className="flex items-center gap-2 ml-auto">
                        <button type="button" onClick={onClose}
                          className="px-5 py-2 text-sm font-semibold text-gray-600 rounded-xl border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all">
                        Cancel
                      </button>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
                        disabled={isSubmitting || loadingUpload}
                          className="px-6 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm shadow-indigo-200/60 disabled:opacity-50 disabled:cursor-not-allowed transition-all min-w-[126px] flex items-center justify-center gap-2"
                      >
                          {isSubmitting || loadingUpload ? (
                            <><FontAwesomeIcon icon={faCircleNotch} className="animate-spin text-xs" />Saving…</>
                          ) : defaultValue ? "Update Task" : "Create Task"}
                      </motion.button>
                      </div>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TaskModal;