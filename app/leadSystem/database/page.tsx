"use client";
import { Suspense, useEffect, useRef, useState, useCallback } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye, faPhone, faTrashCan, faDownload, faSearch,
  faChevronDown, faArrowLeft, faFileImport, faFileExport,
  faHistory, faUsers, faTimes, faBookmark, faCheck,
  faCalendarAlt, faStickyNote, faCircle, faInfoCircle, faBell,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import CallModal from "@/app/components/callModal";
import DbStatusModal from "@/app/components/dbStatusModal";
import CourseModal from "@/app/components/courseModal";
import RemarkModal from "@/app/components/remarkModal";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import Pagination from "@/app/components/pagination";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";
import apiClient from "@/app/utils/apiClient";
import EmployeeListModal from "../../components/employeeModal";
import MultiEmployeeListModal from "@/app/components/multiEmployeeListModal";

/* ══════════════════════════════════════════════
   TYPES
══════════════════════════════════════════════ */
interface CallRecord {
  number: string;       // which number was dialled
  timestamp: string;    // ISO string
  location?: {
    ip?: string;
    city?: string;
    region?: string;
    country?: string;
    isp?: string;
    // Add any other fields your getUserLocation() might return
    regionName?: string;
    state?: string;
    cityName?: string;
  };
}

interface Contact {
  _id: string;
  name: string;
  phoneNumbers?: { number: string }[];
  phoneNumber?: string | number;
  phoneNumber1?: string | number;
  phoneNumber2?: string | number;
  phoneNumber3?: string | number;
  state?: string;
  calledAt?: string[];                // legacy – array of ISO strings
  callHistory?: CallRecord[];         // NEW – per-number call log
  status?: string;
  currentSituation?: string;          // NEW – "current status" column (point 8/9)
  course?: string;
  remark?: string[];
  remarkUpdatedAt?: string[];
  statusUpdatedAt?: string;
  email?: string;
  nextYearFollowUp?: boolean;         // NEW – "next year" flag (point 4)
  bookmarkIndex?: number;             // NEW – progress bookmark (point 12)
  globalIndex?: number;               // computed client-side (point 10)
  [key: string]: any;
}

/* ══════════════════════════════════════════════
   CONSTANTS
══════════════════════════════════════════════ */
const calledOptions = ["CALLED", "NOT-CALLED"];

// Point 4: "Next Year" added to status options
const statusOptions = [
  { label: "ALL",               color: "#B45309", bg: "#FEF3C7" },
  { label: "CONVERTED",         color: "#065F46", bg: "#D1FAE5" },
  { label: "PAYMENT MODE",      color: "#064E3B", bg: "#A7F3D0" },
  { label: "INTERESTED",        color: "#047857", bg: "#6EE7B7" },
  { label: "NOT INTERESTED",    color: "#991B1B", bg: "#FEE2E2" },
  { label: "DNP",               color: "#92400E", bg: "#FDE68A" },
  { label: "FOLLOW UP",         color: "#78350F", bg: "#FCD34D" },
  { label: "NEXT YEAR",         color: "#6B21A8", bg: "#F3E8FF" },   // ← NEW
  { label: "SWITCH OFF",        color: "#1E3A8A", bg: "#BFDBFE" },
  { label: "CALL DISCONNECTED", color: "#4C1D95", bg: "#EDE9FE" },
  { label: "OTHERS",            color: "#134E4A", bg: "#CCFBF1" },
  { label: "TOTAL CALLS",       color: "#47df19", bg: "#166534" },
];

// Row background colours by status (point 11 – colourful rows)
const rowBgByStatus: Record<string, string> = {
  "CONVERTED":         "bg-emerald-50 border-l-4 border-emerald-400",
  "PAYMENT MODE":      "bg-teal-50   border-l-4 border-teal-400",
  "INTERESTED":        "bg-green-50  border-l-4 border-green-400",
  "NOT INTERESTED":    "bg-red-50    border-l-4 border-red-400",
  "DNP":               "bg-amber-50  border-l-4 border-amber-400",
  "FOLLOW UP":         "bg-yellow-50 border-l-4 border-yellow-400",
  "NEXT YEAR":         "bg-purple-50 border-l-4 border-purple-400",
  "SWITCH OFF":        "bg-blue-50   border-l-4 border-blue-400",
  "CALL DISCONNECTED": "bg-violet-50 border-l-4 border-violet-400",
  "OTHERS":            "bg-cyan-50   border-l-4 border-cyan-400",
};

/* ══════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════ */
function extractAllNumbers(c: Contact): string[] {
  const nums: string[] = [];
  if (Array.isArray(c.phoneNumbers))
    c.phoneNumbers.forEach((p) => { if (p?.number) nums.push(String(p.number).trim()); });
  for (let i = 0; i <= 5; i++) {
    const k = String(i);
    if (c[k]?.number) nums.push(String(c[k].number).trim());
  }
  ["phoneNumber","phoneNumber1","phoneNumber2","phoneNumber3"].forEach((f) => {
    if (c[f]) { const v = String(c[f]).trim(); if (v) nums.push(v); }
  });
  return [...new Set(nums)];
}

function fmtDT(iso: string) {
  if (!iso) return { date: "—", time: "—", full: "—" };

  const date = new Date(iso);   // This correctly parses UTC ISO string

  return {
    date: date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",     // ← Force IST
    }),
    time: date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,                 // or false if you prefer 24h
      timeZone: "Asia/Kolkata",     // ← Force IST
    }),
    full: date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
  };
}

/** Extract creation timestamp embedded in a MongoDB ObjectId string */
function getCreatedAtFromId(id: string): Date | null {
  try {
    if (!id || id.length < 8) return null;
    const timestampHex = id.substring(0, 8);
    const timestamp = parseInt(timestampHex, 16);
    if (isNaN(timestamp)) return null;
    return new Date(timestamp * 1000);
  } catch { return null; }
}

function fmtCreatedAt(id: string) {
  const d = getCreatedAtFromId(id);
  if (!d) return { date: "—", time: "—" };
  return {
    date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
    time: d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }),
  };
}

function statusColor(label?: string) {
  return statusOptions.find((s) => s.label === label) ?? { color: "#6B7280", bg: "#F9FAFB" };
}

/* ══════════════════════════════════════════════
   SMALL SHARED COMPONENTS
══════════════════════════════════════════════ */

/** Coloured status badge */
const StatusBadge = ({ label }: { label?: string }) => {
  if (!label) return <span className="text-gray-300 text-[10px]">—</span>;
  const sc = statusColor(label);
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap"
      style={{ background: sc.bg, color: sc.color, borderColor: sc.color }}>
      {label}
    </span>
  );
};

/** Progress bar */
const ProgressBar = ({ called, total }: { called: number; total: number }) => {
  const pct = total > 0 ? Math.round((called / total) * 100) : 0;
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 bg-gray-200 rounded-full h-1.5 overflow-hidden min-w-0">
        <div className="h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: "linear-gradient(90deg,#3B82F6,#10B981)" }} />
      </div>
      <span className="text-[10px] font-medium text-gray-500 whitespace-nowrap shrink-0">{called}/{total} ({pct}%)</span>
    </div>
  );
};

/** All phone-number clickable chips */
const PhoneChips = ({ contact, onCall }: { contact: Contact; onCall: (n: string) => void }) => {
  const nums = extractAllNumbers(contact);
  if (!nums.length) return <span className="text-gray-300 text-[11px]">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {nums.map((num, i) => (
        <button key={`${num}-${i}`} onClick={() => onCall(num)} title={`Call ${num}`}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[10px] font-semibold
            bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white active:scale-95 transition-all">
          <FontAwesomeIcon icon={faPhone} className="text-[8px]" />
          {num}
          {i === 0 && <span className="text-[8px] opacity-50 ml-0.5">P</span>}
        </button>
      ))}
    </div>
  );
};

/* ══════════════════════════════════════════════
   CALL HISTORY MODAL  (points 5, 6, 7)
   Shows per-number history with date/time/count
══════════════════════════════════════════════ */
const CallHistoryModal = ({
  contact, onClose, onCall,
}: {
  contact: Contact; onClose: () => void; onCall: (n: string) => void;
}) => {
  const numbers = extractAllNumbers(contact);

  // Build a per-number call map from the NEW callHistory field
  // and fall back to the legacy calledAt array (number unknown)
  const perNumber: Record<string, string[]> = {};
  if (contact.callHistory?.length) {
    contact.callHistory.forEach((rec) => {
      if (!perNumber[rec.number]) perNumber[rec.number] = [];
      perNumber[rec.number].push(rec.timestamp);
    });
  }
  // Legacy: calledAt timestamps with no number info – group under "Unknown"
  const legacyCalls = contact.calledAt ?? [];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b flex items-center justify-between shrink-0 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold">Call History</p>
            <h2 className="text-sm font-bold text-gray-800 truncate">{contact.name}</h2>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full bg-white shadow flex items-center justify-center text-gray-500 hover:text-red-500">
            <FontAwesomeIcon icon={faTimes} className="text-xs" />
          </button>
        </div>

        {/* All numbers to call */}
        <div className="px-4 py-2.5 border-b bg-gray-50 shrink-0">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1.5 font-semibold">
            All Numbers ({numbers.length})
          </p>
          <PhoneChips contact={contact} onCall={(n) => { onCall(n); onClose(); }} />
        </div>

        {/* Per-number timeline */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* New structured history */}
          {numbers.map((num) => {
            const calls = perNumber[num] ?? [];
            return (
              <div key={num}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faPhone} className="text-blue-500 text-[10px]" />
                    <span className="text-[11px] font-bold text-gray-700">{num}</span>
                    {num === numbers[0] && <span className="text-[9px] bg-blue-100 text-blue-600 px-1 rounded-full">Primary</span>}
                  </div>
                  <span className="text-[10px] text-gray-400">{calls.length} call{calls.length !== 1 ? "s" : ""}</span>
                </div>
                {calls.length === 0 ? (
                  <p className="text-[10px] text-gray-300 italic ml-4">Never called</p>
                ) : (
                  <ol className="relative border-l-2 border-blue-100 space-y-1.5 ml-2">
                    {calls.map((ts, i) => {
                      const { date, time } = fmtDT(ts);
                      return (
                        <li key={i} className="ml-4 relative">
                          <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full border-2 border-white bg-blue-400" />
                          <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1 shadow-sm flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-gray-600">#{calls.length - i}</span>
                            <span className="text-[10px] text-gray-500">{date}</span>
                            <span className="text-[10px] text-blue-500 font-medium">{time}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            );
          })}

          {/* Legacy calledAt (no number info) */}
          {legacyCalls.length > 0 && !contact.callHistory?.length && (
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1.5 font-semibold">
                Legacy Call Log ({legacyCalls.length} attempts)
              </p>
              <ol className="relative border-l-2 border-gray-200 space-y-1.5 ml-2">
                {legacyCalls.map((ts, i) => {
                  const { date, time } = fmtDT(ts);
                  return (
                    <li key={i} className="ml-4 relative">
                      <span className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full border-2 border-white bg-gray-400" />
                      <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1 shadow-sm flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-gray-600">#{legacyCalls.length - i}</span>
                        <span className="text-[10px] text-gray-500">{date}</span>
                        <span className="text-[10px] text-blue-500 font-medium">{time}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {numbers.length === 0 && legacyCalls.length === 0 && (
            <p className="text-xs text-gray-400 italic text-center py-8">No call history yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════
   CURRENT SITUATION MODAL  (points 8, 9)
   Separate quick-note field so status isn't overwritten
══════════════════════════════════════════════ */
const SituationModal = ({
  contact, onClose, onSave,
}: {
  contact: Contact; onClose: () => void; onSave: (s: string) => void;
}) => {
  const [val, setVal] = useState(contact.currentSituation ?? "");
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-sm flex flex-col">
        <div className="px-4 py-3 border-b flex items-center justify-between bg-amber-50">
          <div>
            <p className="text-[10px] text-amber-600 uppercase tracking-wide font-semibold">Current Situation</p>
            <h2 className="text-sm font-bold text-gray-800 truncate">{contact.name}</h2>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full bg-white shadow flex items-center justify-center text-gray-500 hover:text-red-500">
            <FontAwesomeIcon icon={faTimes} className="text-xs" />
          </button>
        </div>
        <div className="px-4 py-4">
          <p className="text-[11px] text-gray-500 mb-2">
            Add a quick note about what happened last call — this won't change the status.
          </p>
          <textarea
            className="w-full border border-gray-300 rounded-lg p-2.5 text-[12px] resize-none focus:outline-none focus:ring-2 focus:ring-amber-400"
            rows={4}
            placeholder="e.g. Said call back tomorrow, was busy. Today DNP but still interested…"
            value={val}
            onChange={(e) => setVal(e.target.value)}
          />
          <button
            onClick={() => onSave(val)}
            className="mt-3 w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors">
            Save Situation
          </button>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════
   NEXT YEAR STATS PANEL  (point 13)
══════════════════════════════════════════════ */
const NextYearPanel = ({ count, total }: { count: number; total: number }) => (
  <div className="bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 flex items-center gap-3">
    <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
      <FontAwesomeIcon icon={faCalendarAlt} className="text-purple-600 text-sm" />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] text-purple-500 font-semibold uppercase tracking-wide">Next Year Follow-Ups</p>
      <p className="text-sm font-bold text-purple-700">
        {count.toLocaleString()} <span className="text-[11px] font-normal text-purple-400">of {total.toLocaleString()}</span>
      </p>
    </div>
  </div>
);

/* ══════════════════════════════════════════════
   INLINE TABLE  (replaces generic <Table>)
   - Continuous numbering (point 10)
   - Row colour by status (point 11)
   - All phone numbers visible (points 5, 6)
   - Bookmark / progress marker (point 12)
   - Current situation column (points 8, 9)
   - Stable order – filters never reshuffle (point 2)
══════════════════════════════════════════════ */
interface InlineTableProps {
  data: Contact[];
  indexOffset: number;        // (page-1)*limit  for continuous numbering
  bookmarkGlobalIdx: number | null;
  onSetBookmark: (globalIdx: number) => void;
  onCall:     (contact: Contact) => void;
  onHistory:  (contact: Contact) => void;
  onView:     (contact: Contact) => void;
  onDelete:   (contact: Contact) => void;
  onStatus:   (contact: Contact) => void;
  onCourse:   (contact: Contact) => void;
  onRemark:   (contact: Contact) => void;
  onSituation:(contact: Contact) => void;
  onReminder?:(contact: Contact) => void;
  canViewIP?: boolean;
  selectedIds: string[];
  onSelectId: (id: string) => void;
  onSelectAll: (selectAll: boolean) => void;
  employeesMap: Record<string, string>;
  showCreatedAt?: boolean;
  isAdmin?: boolean;
}

const InlineTable = ({
  data, indexOffset, bookmarkGlobalIdx,
  onSetBookmark, onCall, onHistory, onView,
  onDelete, onStatus, onCourse, onRemark, onSituation, onReminder, canViewIP,
  selectedIds, onSelectId, onSelectAll, employeesMap, showCreatedAt, isAdmin,
}: InlineTableProps) => {
  const allSelected = data.length > 0 && selectedIds.length === data.length;
  if (!data.length) return (
    <div className="py-12 text-center text-gray-400 text-sm">No leads found.</div>
  );

  console.log("data", data);

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[700px] text-[11px] sm:text-xs border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold w-8">
              <input type="checkbox" checked={allSelected} onChange={(e) => onSelectAll(e.target.checked)} className="cursor-pointer" />
            </th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold w-8">#</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold">Name</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold">Numbers</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden md:table-cell">State</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold">Status</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden sm:table-cell">Situation</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden sm:table-cell">Assignee</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden sm:table-cell">Course</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden lg:table-cell">Remark</th>
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden md:table-cell">Last Called</th>
            {showCreatedAt && (
              <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold hidden md:table-cell">Created</th>
            )}
            {canViewIP && (
  <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold">
    Location
  </th>
)}
            <th className="px-2 py-2 text-left text-[10px] text-gray-500 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((contact, localIdx) => {
            const globalIdx  = indexOffset + localIdx + 1;
            const isBookmark = bookmarkGlobalIdx === globalIdx;
            const rowBg      = rowBgByStatus[contact.status ?? ""] ?? "bg-white";
            const sc         = statusColor(contact.status);
            const numbers    = extractAllNumbers(contact);
            const lastCalled = (contact.callHistory?.[0]?.timestamp) ?? (contact.calledAt?.[0]);
            const isNextYear = contact.status === "NEXT YEAR";

            return (
              <tr key={contact._id}
                className={`border-b border-gray-100 hover:brightness-95 transition-all ${rowBg} ${isBookmark ? "ring-2 ring-inset ring-amber-400" : ""}`}>
                
                {/* Checkbox */}
                <td className="px-2 py-1.5 whitespace-nowrap">
                  <input type="checkbox" checked={selectedIds.includes(contact._id)} onChange={() => onSelectId(contact._id)} className="cursor-pointer" />
                </td>

                {/* # with bookmark */}
                <td className="px-2 py-1.5 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-gray-500 font-mono font-semibold">{globalIdx}</span>
                    <button
                      title={isBookmark ? "Bookmarked (click to remove)" : "Set as progress bookmark"}
                      onClick={() => onSetBookmark(isBookmark ? -1 : globalIdx)}
                      className={`w-4 h-4 flex items-center justify-center rounded transition-colors
                        ${isBookmark ? "text-amber-500" : "text-gray-300 hover:text-amber-400"}`}>
                      <FontAwesomeIcon icon={faBookmark} className="text-[9px]" />
                    </button>
                  </div>
                </td>

                {/* Name */}
                <td className="px-2 py-1.5 max-w-[120px]">
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-gray-800 truncate block" title={contact.name}>
                      {contact.name}
                    </span>
                    {isNextYear && (
                      <span title="Next Year Follow-Up"
                        className="shrink-0 w-3.5 h-3.5 rounded-full bg-purple-500 text-white flex items-center justify-center text-[7px]">
                        NY
                      </span>
                    )}
                  </div>
                  {contact.state && (
                    <span className="text-[9px] text-gray-400 block truncate">{contact.state}</span>
                  )}
                </td>

                {/* All phone numbers */}
                <td className="px-2 py-1.5 min-w-[130px]">
                  {numbers.length === 0 ? (
                    <span className="text-gray-300">—</span>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      {numbers.map((num, ni) => (
                        <button key={num}
                          onClick={() => { onCall({ ...contact, _dialNumber: num } as any); }}
                          className={`inline-flex items-center gap-0.5 text-[10px] font-medium rounded px-1 py-0.5 w-fit
                            transition-colors border
                            ${ni === 0
                              ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-600 hover:text-white"
                              : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-blue-600 hover:text-white"}`}>
                          <FontAwesomeIcon icon={faPhone} className="text-[8px]" />
                          {num}
                          {ni === 0 && <span className="text-[7px] opacity-60">P</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </td>

                {/* State (hidden on mobile) */}
                <td className="px-2 py-1.5 hidden md:table-cell text-gray-500 max-w-[80px] truncate">
                  {contact.state ?? "—"}
                </td>

                {/* Status */}
                <td className="px-2 py-1.5">
                  <button onClick={() => onStatus(contact)} title="Change status">
                    <StatusBadge label={contact.status} />
                  </button>
                </td>

                {/* Current Situation (hidden on xs) */}
                <td className="px-2 py-1.5 hidden sm:table-cell max-w-[140px]">
                  <button
                    onClick={() => onSituation(contact)}
                    title="Add/edit current situation"
                    className="text-left w-full group">
                    {contact.currentSituation ? (
                      <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 line-clamp-2 block">
                        {contact.currentSituation}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-300 italic group-hover:text-amber-400 transition-colors">
                        + add note
                      </span>
                    )}
                  </button>
                </td>

                {/* Assignee */}
                <td className="px-2 py-1.5 hidden sm:table-cell max-w-[100px] truncate">
                  {contact.to ? (
                    <span className="text-[10px] text-gray-700 font-medium">
                      {employeesMap[contact.to] || "Unknown"}
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-400 italic">Unassigned</span>
                  )}
                </td>

                {/* Course */}
                <td className="px-2 py-1.5 hidden sm:table-cell max-w-[100px]">
                  <button onClick={() => onCourse(contact)} title="Change course"
                    className="text-[10px] text-indigo-600 hover:underline truncate block max-w-full">
                    {contact.course ?? <span className="text-gray-300 italic">set</span>}
                  </button>
                </td>

                {/* Remark */}
                <td className="px-2 py-1.5 hidden lg:table-cell max-w-[140px]">
                  <button onClick={() => onRemark(contact)} title="Edit remarks"
                    className="text-left w-full group">
                    {contact.remark?.length ? (
                      <span className="text-[10px] text-gray-600 line-clamp-1 block">{contact.remark[0]}</span>
                    ) : (
                      <span className="text-[10px] text-gray-300 italic group-hover:text-blue-400 transition-colors">+ remark</span>
                    )}
                  </button>
                </td>

                {/* Last called */}
                <td className="px-2 py-1.5 hidden md:table-cell whitespace-nowrap">
                  {lastCalled ? (
                    <div>
                      <p className="text-[10px] text-gray-600">{fmtDT(lastCalled).date}</p>
                      <p className="text-[9px] text-gray-400">{fmtDT(lastCalled).time}</p>
                    </div>
                  ) : (
                    <span className="text-gray-300 text-[10px]">—</span>
                  )}
                </td>

                {/* Created At (extracted from ObjectId) */}
                {showCreatedAt && (() => {
                  const c = fmtCreatedAt(contact._id);
                  return (
                    <td className="px-2 py-1.5 hidden md:table-cell whitespace-nowrap">
                      <div>
                        <p className="text-[10px] text-gray-600">{c.date}</p>
                        <p className="text-[9px] text-indigo-400">{c.time}</p>
                      </div>
                    </td>
                  );
                })()}

{/* Location */}
{canViewIP && (
  <td className="px-2 py-1.5 text-xs">
  {contact?.callHistory?.[0]?.location?.city
  ? `${contact.callHistory[0].location.city}, ${contact.callHistory[0].location.region}, ${contact.callHistory[0].location.country}`
  : "—"} : (
      <span className="text-gray-300">—</span>
    )
  </td>
)}

                {/* Actions */}
                <td className="px-2 py-1.5">
                  <div className="flex items-center gap-0.5">
                    <button title="Call" onClick={() => onCall(contact)}
                      className="w-6 h-6 rounded-md bg-green-50 hover:bg-green-500 text-green-600 hover:text-white
                        transition-colors flex items-center justify-center">
                      <FontAwesomeIcon icon={faPhone} className="text-[9px]" />
                    </button>
                    <button title="Call history" onClick={() => onHistory(contact)}
                      className="w-6 h-6 rounded-md bg-blue-50 hover:bg-blue-500 text-blue-600 hover:text-white
                        transition-colors flex items-center justify-center">
                      <FontAwesomeIcon icon={faHistory} className="text-[9px]" />
                    </button>
                    <button title="View" onClick={() => onView(contact)}
                      className="w-6 h-6 rounded-md bg-indigo-50 hover:bg-indigo-500 text-indigo-600 hover:text-white
                        transition-colors flex items-center justify-center">
                      <FontAwesomeIcon icon={faEye} className="text-[9px]" />
                    </button>
                    <button title="Current situation" onClick={() => onSituation(contact)}
                      className="w-6 h-6 rounded-md bg-amber-50 hover:bg-amber-500 text-amber-600 hover:text-white
                        transition-colors flex items-center justify-center sm:hidden">
                      <FontAwesomeIcon icon={faStickyNote} className="text-[9px]" />
                    </button>
                    <button title="Set Reminder" onClick={() => onReminder?.(contact)}
                      className="w-6 h-6 rounded-md bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white
                        transition-colors flex items-center justify-center">
                      <FontAwesomeIcon icon={faBell} className="text-[9px]" />
                    </button>
                    {isAdmin && (
                      <button title="Delete" onClick={() => onDelete(contact)}
                        className="w-6 h-6 rounded-md bg-red-50 hover:bg-red-500 text-red-500 hover:text-white
                          transition-colors flex items-center justify-center">
                        <FontAwesomeIcon icon={faTrashCan} className="text-[9px]" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// ─── REMINDER MODAL ───────────────────────────────────────────
const ReminderModal = ({ show, onClose, contact, employeeId }: any) => {
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");
  const [loading, setLoading] = useState(false);

  if (!show || !contact) return null;

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        employeeId: employeeId,
        message,
        time,
        targetId: contact._id,
        type: "lead"
      };
      await apiClient.post("/api/reminders/set", payload);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to set reminder");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-5 relative">
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
          <FontAwesomeIcon icon={faTimes} />
        </button>
        <h3 className="font-bold text-lg text-gray-800 mb-4">Set Call Reminder</h3>
        <p className="text-xs text-gray-500 mb-4">Set a reminder to follow up with <strong>{contact.name}</strong>.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Message / Note</label>
            <input type="text" required value={message} onChange={e => setMessage(e.target.value)}
              placeholder="E.g., Follow up regarding admission"
              className="w-full text-sm border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Date & Time</label>
            <input type="datetime-local" required value={time} onChange={e => setTime(e.target.value)}
              className="w-full text-sm border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          </div>
          <div className="pt-2">
            <button type="submit" disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-lg text-sm transition">
              {loading ? "Setting..." : "Set Reminder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════ */
const DatabasePageContent = () => {
  const router = useRouter();
  const { role, employeeId } = useEmployeeContext();

  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  const canViewIP = isAdmin;

  const scrollRef   = useRef<number>(0);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  /* ── State ── */
  const [database,         setDatabase]         = useState<any>(null);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery,      setSearchQuery]      = useState("");
  const [statusFilter,     setStatusFilter]     = useState("ALL");
  const [loading,          setLoading]          = useState(true);
  const [dataLoading,      setDataLoading]      = useState(false);
  const [selectedItem,     setSelectedItem]     = useState<Contact | null>(null);

  const [showModal,        setShowModal]        = useState(false);
  const [showStatusModal,  setShowStatusModal]  = useState(false);
  const [showCallModal,    setShowCallModal]    = useState(false);
  const [showCourseModal,  setShowCourseModal]  = useState(false);
  const [showRemarkModal,  setShowRemarkModal]  = useState(false);
  const [showCallHistory,  setShowCallHistory]  = useState(false);
  const [showSituation,    setShowSituation]    = useState(false);
  const [showReminderModal,setShowReminderModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [showImportEmployeeModal, setShowImportEmployeeModal] = useState(false);
  const [historyContact,   setHistoryContact]   = useState<Contact | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importDataTemp, setImportDataTemp] = useState<any[]>([]);
  const importDataRef = useRef<any[]>([]);

  const [totalStatus,   setTotalStatus]   = useState<any>({});
  const [totalCount,    setTotalCount]    = useState(0);
  const [totalAllCount, setTotalAllCount] = useState(0);
  const [nextYearCount, setNextYearCount] = useState(0);    // point 13

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit,      setPageLimit]      = useState(10);
  const [totalPages,     setTotalPages]     = useState(1);
  const [selectedCalled, setSelectedCalled] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [selectedCreatedDate, setSelectedCreatedDate] = useState("");   // NEW – ObjectId-based date filter
  const [employeesMap, setEmployeesMap] = useState<Record<string, string>>({});

  useEffect(() => {
    apiClient.get("/api/employees").then((res) => {
      const map: Record<string, string> = {};
      const data = Array.isArray(res.data) ? res.data : (res.data?.employees || []);
      data.forEach((e: any) => {
        map[e._id] = e.basicField?.name || "Unknown";
      });
      setEmployeesMap(map);
    }).catch(err => console.error("Failed to load employees for map:", err));
  }, []);

  // Point 12 – bookmark
  const [bookmarkGlobalIdx, setBookmarkGlobalIdx] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const saved = localStorage.getItem(`bookmark-all-leads`);
    return saved ? Number(saved) : null;
  });

  /* ── Fetch ── */
  const fetchData = useCallback(
    async (
      page       = currentPage,
      status     = statusFilter,
      search     = searchQuery,
      calledF    = selectedCalled,
      assignF    = selectedAssignee,
      createdDate = selectedCreatedDate,
    ) => {
      setDataLoading(true);
      try {
        // Build URL — employees only see leads assigned to them
        let url = `/api/database/student-database?page=${page}&limit=${pageLimit}&status=${status}&searchTerm=${search}&called=${calledF}`;
        
        if (assignF === "UNASSIGNED") {
          url += `&assigned=UNASSIGNED`;
        } else if (assignF) {
          url += `&assignId=${assignF}`;
        }

        // Filter by creation date using ObjectId timestamp range
        if (createdDate) {
          url += `&createdDate=${createdDate}`;
        }

        if (!isAdmin && employeeId) {
          url += `&employeeId=${employeeId}`;
        }
        const res = await apiClient.get(url);
        setTotalStatus(res?.data?.totalStatusCount ?? {});
        setTotalAllCount(res?.data?.totalCount ?? 0);
        setTotalCount(res?.data?.totalCount ?? 0);
        setFilteredContacts(res?.data?.students ?? []);
        setTotalPages(res?.data?.totalPages ?? 1);
        setNextYearCount(res?.data?.totalStatusCount?.["NEXT YEAR"] ?? 0);
      } catch (e) { console.error("Fetch failed", e); }
      finally { setDataLoading(false); setLoading(false); }
    },
    [pageLimit, isAdmin, employeeId]
  );

  // Removed database fetch since we are not inside a specific database
  useEffect(() => {
    // Wait for employeeId to be available for non-admin users
    if (!isAdmin && !employeeId) return;
    const t = setTimeout(() => fetchData(currentPage, statusFilter, searchQuery, selectedCalled, selectedAssignee, selectedCreatedDate), 400);
    return () => clearTimeout(t);
  }, [pageLimit, currentPage, selectedCalled, selectedAssignee, selectedCreatedDate, employeeId, isAdmin]);

  /* ── Bookmark persistence ── */
  const handleSetBookmark = (globalIdx: number) => {
    const val = globalIdx < 0 ? null : globalIdx;
    setBookmarkGlobalIdx(val);
    if (val === null) localStorage.removeItem(`bookmark-all-leads`);
    else localStorage.setItem(`bookmark-all-leads`, String(val));
  };

  /* ── Scroll ── */
  const saveScroll    = () => { scrollRef.current = window.scrollY; };
  const restoreScroll = () => { requestAnimationFrame(() => window.scrollTo({ top: scrollRef.current, behavior: "instant" })); };

  /* ── Search ── */
  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { changePage(1); fetchData(1, statusFilter, q, selectedCalled); }, 400);
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    if (!selectedItem) return;
    try { await apiClient.delete(`/api/database/student-database?id=${selectedItem._id}`); setShowModal(false); }
    catch { console.error("Delete failed"); }
    finally { fetchData(currentPage, statusFilter, searchQuery, selectedCalled); }
  };

  /* ── Call — records WHICH number was dialled (point 7) ── */
 const handleCalling = async (number: string) => {
  if (!selectedItem) return;
  saveScroll();

  const now = new Date();                    // ← Current real time (browser's local)
  const newRecord: CallRecord = {
    number,
    timestamp: now.toISOString(),            // ← Always store as UTC ISO (Z)
  };

  // Update both legacy + new structured history
  const calledAt = [now.toISOString(), ...(selectedItem.calledAt ?? [])];
  const callHistory = [newRecord, ...(selectedItem.callHistory ?? [])];

  window.open(`tel:${number}`);

  try {
    await apiClient.put(`/api/database/student-database?id=${selectedItem._id}`, {
      ...selectedItem,
      calledAt,
      callHistory,
      // Optional: also store a separate lastCalledAt if needed
    });

    setShowCallModal(false);
    await fetchData(currentPage, statusFilter, searchQuery, selectedCalled);
  } catch (err) {
    console.error("Call update failed", err);
  } finally {
    restoreScroll();
  }
};

  /* ── Status — point 2: stable order, only status changes ── */
  const handleStatus = async (status: string) => {
    if (!selectedItem) return;
    saveScroll();
    const ist = new Date(Date.now() + 5.5 * 3600000);
    try {
      const res = await apiClient.put(`/api/database/student-database?id=${selectedItem._id}`,
        { ...selectedItem, status, statusUpdatedAt: ist.toISOString() });
      if (res.status === 200) {
        setShowStatusModal(false);
        await fetchData(currentPage, statusFilter, searchQuery, selectedCalled);
      }
    } catch { console.error("Status update failed"); }
    finally { restoreScroll(); }
  };

  /* ── Course ── */
  const handleCourse = async (course: string) => {
    if (!selectedItem) return;
    saveScroll();
    try {
      const res = await apiClient.put(`/api/database/student-database?id=${selectedItem._id}`, { ...selectedItem, course });
      if (res.status === 200) { setShowCourseModal(false); await fetchData(currentPage, statusFilter, searchQuery, selectedCalled); }
    } catch { console.error("Course update failed"); }
    finally { restoreScroll(); }
  };

  /* ── Remark ── */
  const handleRemark = async (remark: string[], remarkUpdatedAt?: string[]) => {
    if (!selectedItem) return;
    saveScroll();
    try {
      const res = await apiClient.put(`/api/database/student-database?id=${selectedItem._id}`,
        { ...selectedItem, remark, remarkUpdatedAt });
      if (res.status === 200) { setShowRemarkModal(false); await fetchData(currentPage, statusFilter, searchQuery, selectedCalled); }
    } catch { console.error("Remark update failed"); }
    finally { restoreScroll(); }
  };

  /* ── Current Situation (point 8/9) ── */
  const handleSituation = async (situation: string) => {
    if (!selectedItem) return;
    saveScroll();
    try {
      const res = await apiClient.put(`/api/database/student-database?id=${selectedItem._id}`,
        { ...selectedItem, currentSituation: situation });
      if (res.status === 200) { setShowSituation(false); await fetchData(currentPage, statusFilter, searchQuery, selectedCalled); }
    } catch { console.error("Situation update failed"); }
    finally { restoreScroll(); }
  };

  /* ── Filter / export helpers ── */
  const handleStatusFilter = (s: string) => { setStatusFilter(s); changePage(1); fetchData(1, s, searchQuery, selectedCalled); };

  const handleExport = async () => {
    try {
      const res = await fetch(`/api/database/student-database/export?status=${statusFilter}`, { method: "POST" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url  = window.URL.createObjectURL(blob);
      const a    = document.createElement("a"); a.href = url; a.download = `leads-all.xlsx`; a.click();
      window.URL.revokeObjectURL(url);
    } catch { console.error("Export failed"); }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.endsWith(".csv")) {
      Papa.parse(file, {
        header: true, skipEmptyLines: true,
        complete: (r: any) => {
          const h = r.meta.fields || [];
          const data = r.data.filter((row: any) => Object.values(row).some((v) => v !== null && v !== ""))
            .map((row: any) => { const c: any = {}; h.forEach((k: string) => (c[k] = row[k] ?? "")); return c; });
          setImportDataTemp(data);
          importDataRef.current = data;
          setShowImportEmployeeModal(true);
        },
      });
    } else if (file.name.endsWith(".xlsx")) {
      
    // ---------------- EXCEL ---------------

      const reader = new FileReader();
      reader.onload = (ev: any) => {
        const wb = XLSX.read(ev.target.result, { type: "binary" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });
        const headers = data[0] || [];
        const parsed = data.slice(1).filter((r) => r.some((c) => c !== undefined && c !== ""))
          .map((r) => { const o: any = {}; headers.forEach((h: any, i: number) => (o[h] = r[i] ?? "")); return o; });
        setImportDataTemp(parsed);
        importDataRef.current = parsed;
        setShowImportEmployeeModal(true);
      };
      reader.readAsBinaryString(file);
    }
    e.target.value = "";
  };

  const handleImportWithEmployees = (selectedEmps: { id: string; name: string }[]) => {
    const data = [...importDataRef.current];
    importDataRef.current = [];
    setImportDataTemp([]);
    if (selectedEmps.length > 0) {
      data.forEach((contact, index) => {
        const empIndex = index % selectedEmps.length;
        contact.to = selectedEmps[empIndex].id;
      });
    }
    importContacts(data);
  };

  const importContacts = async (data: any[]) => {
    setLoading(true);
    const payload = data.map((c) => ({ ...c }));
    for (let i = 0; i < payload.length; i += 1000) {
      try { await apiClient.post(`/api/database/student-database/import`, payload.slice(i, i + 1000)); }
      catch (err) { console.error("Import chunk failed", err); }
    }
    setLoading(false);
    fetchData(currentPage, statusFilter, searchQuery, selectedCalled);
  };

  const handleSelectId = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]);
  };

  const handleSelectAll = (selectAll: boolean) => {
    if (selectAll) {
      setSelectedIds(filteredContacts.map((c) => c._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleEmployeeAssign = async (employeeId: string, employeeName: string) => {
    try {
      const payload = {
        to: employeeId,
        ids: selectedIds,
        assignedAt: new Date().toISOString()
      };
      const res = await fetch(`/api/database/student-database/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowEmployeeModal(false);
        setSelectedIds([]);
        fetchData(currentPage, statusFilter, searchQuery, selectedCalled);
        alert("Leads assigned successfully!");
      } else {
        alert("Failed to assign leads");
      }
    } catch (e) {
      console.error(e);
      alert("Error assigning leads");
    }
  };

  const handleBulkDelete = async () => {
    try {
      const res = await fetch(`/api/database/student-database/bulk-delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds })
      });
      if (res.ok) {
        setShowBulkDeleteModal(false);
        setSelectedIds([]);
        fetchData(currentPage, statusFilter, searchQuery, selectedCalled);
      } else {
        alert("Failed to delete leads");
      }
    } catch (e) {
      console.error(e);
      alert("Error deleting leads");
    }
  };

  const handleDownload = async () => {
    const url = "https://europassimmigration.s3.us-east-1.amazonaws.com/excelSheet/example.xlsx";
    try {
      const res = await fetch(url); const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = blobUrl; a.download = "sample-sheet.xlsx";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch { console.error("Download failed"); }
  };

  const handlePageChange = (page: number) => {
    if (page !== currentPage) { changePage(page); fetchData(page, statusFilter, searchQuery, selectedCalled); }
  };

  /* ── Modal openers ── */
  const open = (setter: (v: boolean) => void, item: Contact) => { setSelectedItem(item); setter(true); };

  /* ── Derived ── */
  const calledCount  = totalStatus?.["TOTAL CALLS"] ?? 0;
  const getGlobalIdx = (local: number) => (currentPage - 1) * pageLimit + local + 1;

  if (loading) return <Loader />;

  /* ═══════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════ */
  return (
    <div className="flex flex-col bg-slate-50 h-[calc(100vh-64px)] overflow-y-auto">

      {/* ── Sticky Header ── */}
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-2 sm:px-3 py-2 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button onClick={() => router.back()}
              className="flex-shrink-0 w-7 h-7 rounded-lg bg-gray-100 hover:bg-blue-50 text-gray-500 hover:text-blue-600 transition-colors flex items-center justify-center">
              <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[13px] sm:text-sm font-bold text-gray-800 truncate leading-tight">
                All Leads
              </h1>
              <p className="text-[10px] text-gray-400 leading-none hidden sm:block">Lead Database</p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <label className="cursor-pointer inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors">
              <FontAwesomeIcon icon={faFileImport} className="text-[10px]" />
              <span>Import</span>
              <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} className="hidden" />
            </label>
            {role === "ADMIN" && (
              <button onClick={handleExport}
                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors">
                <FontAwesomeIcon icon={faFileExport} className="text-[10px]" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}
            <button onClick={handleDownload}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-[11px] font-semibold transition-colors">
              <FontAwesomeIcon icon={faDownload} className="text-[10px]" />
              <span className="hidden sm:inline">Sample</span>
            </button>
            {selectedIds.length > 0 && (
              <>
                {isAdmin && (
                  <button onClick={() => setShowEmployeeModal(true)}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors">
                    <FontAwesomeIcon icon={faUsers} className="text-[10px]" />
                    <span className="hidden sm:inline">Assign ({selectedIds.length})</span>
                  </button>
                )}
                {isAdmin && (
                  <button onClick={() => setShowBulkDeleteModal(true)}
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors">
                    <FontAwesomeIcon icon={faTrashCan} className="text-[10px]" />
                    <span className="hidden sm:inline">Delete ({selectedIds.length})</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 px-2 sm:px-3 pt-2 pb-4 space-y-2 overflow-x-hidden">

        {/* ── Stats cards ── */}
        <div className="grid grid-cols-4 gap-1.5">
          <div className="bg-white rounded-lg border border-gray-200 px-2 py-1.5 shadow-sm">
            <p className="text-[9px] sm:text-[10px] text-gray-400 leading-none">Total</p>
            <p className="text-sm sm:text-base font-bold text-gray-800 truncate">{totalAllCount.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-blue-100 px-2 py-1.5 shadow-sm">
            <p className="text-[9px] sm:text-[10px] text-gray-400 leading-none">Called</p>
            <p className="text-sm sm:text-base font-bold text-blue-600 truncate">{calledCount.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-emerald-100 px-2 py-1.5 shadow-sm">
            <p className="text-[9px] sm:text-[10px] text-gray-400 leading-none">Converted</p>
            <p className="text-sm sm:text-base font-bold text-emerald-600 truncate">{(totalStatus?.["CONVERTED"] ?? 0).toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 px-2 py-1.5 shadow-sm">
            <p className="text-[9px] sm:text-[10px] text-gray-400 leading-none mb-0.5">Progress</p>
            <ProgressBar called={calledCount} total={totalAllCount} />
          </div>
        </div>

        {/* ── Next Year panel (point 13) ── */}
        {nextYearCount > 0 && (
          <NextYearPanel count={nextYearCount} total={totalAllCount} />
        )}

        {/* ── Bookmark indicator (point 12) ── */}
        {bookmarkGlobalIdx && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            <FontAwesomeIcon icon={faBookmark} className="text-amber-500 text-xs shrink-0" />
            <p className="text-[11px] text-amber-700 font-medium flex-1">
              Progress bookmark at <strong>#{bookmarkGlobalIdx}</strong> — scroll to that row or filter to resume.
            </p>
            <button onClick={() => handleSetBookmark(-1)}
              className="text-[10px] text-amber-500 hover:text-red-500 transition-colors shrink-0">
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
        )}

        {/* ── Search + filter ── */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm px-2 sm:px-3 py-2 space-y-2">
          <div className="flex gap-1.5">
            <div className="relative flex-1 min-w-0">
              <FontAwesomeIcon icon={faSearch}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none" />
              <input type="text" value={searchQuery} onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search name or number across all pages…"
                className="w-full pl-6 pr-6 py-1.5 border border-gray-300 rounded-md text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500" />
              {searchQuery && (
                <button onClick={() => handleSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500">
                  <FontAwesomeIcon icon={faTimes} className="text-[10px]" />
                </button>
              )}
            </div>
            <div className="relative flex-shrink-0 w-28 sm:w-36">
              <select className="w-full appearance-none border border-gray-300 rounded-md pl-2 pr-6 py-1.5 text-[11px] sm:text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedCalled} onChange={(e) => setSelectedCalled(e.target.value)}>
                <option value="">All Leads</option>
                {calledOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <FontAwesomeIcon icon={faChevronDown}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-[9px] pointer-events-none" />
              {selectedCalled && (
                <button onClick={() => setSelectedCalled("")}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 text-[10px]">✕</button>
              )}
            </div>
            
            {isAdmin && (
              <div className="relative flex-shrink-0 w-32 sm:w-40">
                <select className="w-full appearance-none border border-gray-300 rounded-md pl-2 pr-6 py-1.5 text-[11px] sm:text-[12px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={selectedAssignee} onChange={(e) => setSelectedAssignee(e.target.value)}>
                  <option value="">All Assignees</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  {Object.entries(employeesMap).map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
                <FontAwesomeIcon icon={faChevronDown}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-[9px] pointer-events-none" />
                {selectedAssignee && (
                  <button onClick={() => setSelectedAssignee("")}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 text-[10px]">✕</button>
                )}
              </div>
            )}

            {/* Created-date picker — filters by ObjectId timestamp */}
            <div className="relative flex-shrink-0">
              <input
                type="date"
                value={selectedCreatedDate}
                onChange={(e) => {
                  setSelectedCreatedDate(e.target.value);
                  changePage(1);
                  fetchData(1, statusFilter, searchQuery, selectedCalled, selectedAssignee, e.target.value);
                }}
                title="Filter by lead creation date"
                className="border border-indigo-300 rounded-md px-2 py-1.5 text-[11px] sm:text-[12px] focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700 bg-indigo-50"
              />
              {selectedCreatedDate && (
                <button
                  onClick={() => {
                    setSelectedCreatedDate("");
                    changePage(1);
                    fetchData(1, statusFilter, searchQuery, selectedCalled, selectedAssignee, "");
                  }}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] flex items-center justify-center"
                  title="Clear date filter"
                >✕</button>
              )}
            </div>
          </div>

          {/* Status pills — single row scroll */}
          <div className="flex gap-1 overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {statusOptions.map((opt) => {
              const count    = opt.label === "ALL" ? totalAllCount : (totalStatus?.[opt.label] ?? 0);
              const isActive = statusFilter === opt.label;
              return (
                <button key={opt.label} onClick={() => handleStatusFilter(opt.label)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold border whitespace-nowrap flex-shrink-0 transition-all active:scale-95"
                  style={{
                    background:  isActive ? opt.color : opt.bg,
                    color:       isActive ? "#fff" : opt.color,
                    borderColor: opt.color,
                    boxShadow:   isActive ? `0 0 0 2px ${opt.color}44` : "none",
                  }}>
                  {opt.label}
                  <span className="text-[9px] font-bold px-0.5 rounded-sm"
                    style={{ background: isActive ? "rgba(255,255,255,0.25)" : opt.color, color: "#fff" }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Table card ── */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden relative">

          {dataLoading && (
            <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
              <div className="flex items-center gap-1.5 bg-white rounded-lg shadow-md px-3 py-1.5 text-xs text-gray-600">
                <svg className="animate-spin h-3 w-3 text-blue-600" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Loading…
              </div>
            </div>
          )}

          {/* Meta row */}
          <div className="px-2 sm:px-3 py-1.5 border-b border-gray-100 flex items-center justify-between gap-2">
            <p className="text-[11px] text-gray-500 truncate">
              <span className="font-semibold text-gray-700">
                #{(currentPage - 1) * pageLimit + 1}–#{Math.min(currentPage * pageLimit, totalAllCount)}
              </span>{" "}
              of <span className="font-semibold text-gray-700">{totalCount.toLocaleString()}</span>
              {statusFilter !== "ALL" && <span className="text-blue-500 hidden sm:inline"> · {statusFilter}</span>}
              {bookmarkGlobalIdx && (
                <span className="text-amber-500 ml-1">
                  · 🔖 #{bookmarkGlobalIdx}
                </span>
              )}
            </p>
            <div className="flex items-center gap-1 flex-shrink-0">
              <FontAwesomeIcon icon={faUsers} className="text-gray-400 text-[9px]" />
              <span className="text-[11px] text-gray-500 whitespace-nowrap">{currentPage}/{totalPages}</span>
            </div>
          </div>

          {/* Inline table */}
          <InlineTable
            data={filteredContacts}
            canViewIP={canViewIP}
            showCreatedAt={true}
            indexOffset={(currentPage - 1) * pageLimit}
            bookmarkGlobalIdx={bookmarkGlobalIdx}
            onSetBookmark={handleSetBookmark}
            onCall={(contact) => { setSelectedItem(contact); setShowCallModal(true); }}
            onHistory={(contact) => { setHistoryContact(contact); setShowCallHistory(true); }}
            onView={(contact) => router.push(`/leadSystem/database/${contact.databaseId || 'all'}/${contact._id}`)}
            onDelete={(contact) => open(setShowModal, contact)}
            onStatus={(contact) => open(setShowStatusModal, contact)}
            onCourse={(contact) => open(setShowCourseModal, contact)}
            onRemark={(contact) => open(setShowRemarkModal, contact)}
            onSituation={(contact) => open(setShowSituation, contact)}
            onReminder={(contact) => open(setShowReminderModal, contact)}
            selectedIds={selectedIds}
            onSelectId={handleSelectId}
            onSelectAll={handleSelectAll}
            employeesMap={employeesMap}
            isAdmin={isAdmin}
          />

          {/* Pagination */}
          <div className="px-2 sm:px-3 py-2 border-t border-gray-100">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              onPageLimitChange={(limit) => { setPageLimit(limit); changePage(1); }}
              pageLimit={pageLimit}
            />
          </div>
        </div>

        <div className="h-2" />
      </main>

      {/* ── Modals ── */}
      {showCallHistory && historyContact && (
        <CallHistoryModal
          contact={historyContact}
          onClose={() => setShowCallHistory(false)}
          onCall={handleCalling}
        />
      )}

      {showSituation && selectedItem && (
        <SituationModal
          contact={selectedItem}
          onClose={() => setShowSituation(false)}
          onSave={handleSituation}
        />
      )}

      {showReminderModal && selectedItem && (
        <ReminderModal
          show={showReminderModal}
          onClose={() => setShowReminderModal(false)}
          contact={selectedItem}
          employeeId={employeeId}
        />
      )}

      <DeleteModal   show={showModal}       onClose={() => setShowModal(false)}       onDelete={handleDelete} />
      <DeleteModal   show={showBulkDeleteModal} onClose={() => setShowBulkDeleteModal(false)} onDelete={handleBulkDelete} />
      <CourseModal   show={showCourseModal} onClose={() => setShowCourseModal(false)}
                     //@ts-ignore
                     onCourseChange={handleCourse} />
      <DbStatusModal show={showStatusModal} onClose={() => setShowStatusModal(false)}
                     //@ts-ignore
                     onStatusChange={handleStatus} />
      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
        initialDates={selectedItem?.remarkUpdatedAt}
        initialValues={selectedItem?.remark}
      />
      <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
      />
      <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        handleEmployee={handleEmployeeAssign}
      />
      <MultiEmployeeListModal
        show={showImportEmployeeModal}
        onClose={() => {
          setShowImportEmployeeModal(false);
          // If they cancel employee selection, we import them unassigned
          if (importDataRef.current.length > 0) {
            importContacts([...importDataRef.current]);
            importDataRef.current = [];
            setImportDataTemp([]);
          }
        }}
        handleEmployees={handleImportWithEmployees}
      />
    </div>
  );
};

const DatabasePage = () => (
  <Suspense fallback={<Loader />}>
    <DatabasePageContent />
  </Suspense>
);

export default DatabasePage;