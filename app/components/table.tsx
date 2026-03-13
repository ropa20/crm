"use client";

import React, { useEffect, useState } from "react";
import apiClient from "../utils/apiClient";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faCheckCircle,
  faCircle,
  faTasks,
  faChevronLeft,
  faChevronRight,
  faInbox,
} from "@fortawesome/free-solid-svg-icons";

/* ─────────────────────────────────────────────── types ── */
interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor?: string;
  type?:
    | "text"
    | "date"
    | "dateTime"
    | "status"
    | "transfer"
    | "course"
    | "remark"
    | "comment"
    | "link"
    | "priority"
    | "employee"
    | "employeeId"
    | "boolean"
    | "file"
    | "subtasks"
    | "change-reason"
    | "custom"
    | "phone";

  render?: (value: any, item: Item, column?: Column) => React.ReactNode;
  hideOnMobile?: boolean;
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode;
  onStatusChangeClick?: (item: Item) => void;
  onCourseChangeClick?: (item: Item) => void;
  onRemarkChangeClick?: (item: Item) => void;
  onSubtaskManageClick?: (item: Item) => void;
  handleView?: (item: Item) => void;
  onEmployeeSelect?: (item: Item) => void;
  handleRowSelect?: (checked: boolean, id: string) => void;
  handleSelectAll?: (checked: boolean) => void;
  db?: number;
  pagination?: string;
  itemsPerPage?: number;
  checkboxEnabled?: boolean;
  selectedRows?: string[];
}

/* ─────────────────────────────────────────── helpers ── */
const getNestedValue = (item: any, accessor?: string): any => {
  if (!accessor || !item) return item;

  // supports: a.b.c , a[0] , a.b[0].c
  const tokens = accessor.match(/[^.[\]]+/g);

  return tokens?.reduce((value: any, key: string) => {
    if (value == null) return null;
    return value[key];
  }, item);
};

export function formatDateIST(dateString?: string) {
  if (!dateString) return "—";

  const date = new Date(dateString);

  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleString("en-IN", {
    month: "short",
    timeZone: "UTC",
  });
  const year = date.getUTCFullYear();

  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

/* ── status pill config ── */
const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-slate-100 text-slate-600 border-slate-200",
  CONVERTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "PAYMENT MODE": "bg-emerald-100 text-emerald-800 border-emerald-300",
  DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PROGRESS: "bg-amber-50 text-amber-700 border-amber-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  REVIEW: "bg-violet-50 text-violet-700 border-violet-200",
  INTERESTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "NOT INTERESTED": "bg-rose-50 text-rose-600 border-rose-200",
  DNP: "bg-orange-50 text-orange-700 border-orange-200",
  "FOLLOW UP": "bg-red-50 text-red-600 border-red-200",
  "SWITCH OFF": "bg-sky-50 text-sky-700 border-sky-200",
  "CALL DISCONNECTED": "bg-purple-50 text-purple-700 border-purple-200",
  OTHERS: "bg-teal-50 text-teal-700 border-teal-200",
  OVERDUE: "bg-red-50 text-red-700 border-red-300",
  BLOCKED: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_DOT: Record<string, string> = {
  PENDING: "bg-slate-400",
  CONVERTED: "bg-emerald-500",
  "PAYMENT MODE": "bg-emerald-600",
  DONE: "bg-emerald-500",
  PROGRESS: "bg-amber-400",
  IN_PROGRESS: "bg-blue-500",
  REVIEW: "bg-violet-500",
  INTERESTED: "bg-emerald-500",
  "NOT INTERESTED": "bg-rose-500",
  DNP: "bg-orange-500",
  "FOLLOW UP": "bg-red-400",
  "SWITCH OFF": "bg-sky-500",
  "CALL DISCONNECTED": "bg-purple-500",
  OTHERS: "bg-teal-500",
  OVERDUE: "bg-red-600",
  BLOCKED: "bg-rose-600",
  "NEXT YEAR": "bg-blue-200",
};

const getStatusStyle = (status: string) =>
  STATUS_STYLES[status] ?? "bg-gray-50 text-gray-600 border-gray-200";

const getStatusDot = (status: string) => STATUS_DOT[status] ?? "bg-gray-400";

/* ── priority badge ── */
const PRIORITY_STYLES: Record<string, string> = {
  HIGH: "bg-rose-50 text-rose-600 border-rose-200",
  MEDIUM: "bg-amber-50 text-amber-600 border-amber-200",
  LOW: "bg-emerald-50 text-emerald-600 border-emerald-200",
};

/* ── Avatar ── */
const Avatar = ({ name }: { name: string }) => {
  const initials = (name || "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const palette = [
    "from-cyan-400 to-blue-500",
    "from-violet-400 to-purple-500",
    "from-emerald-400 to-teal-500",
    "from-amber-400 to-orange-500",
    "from-rose-400 to-pink-500",
  ];
  const grad = palette[(initials.charCodeAt(0) || 0) % palette.length];
  return (
    <div
      className={`w-7 h-7 rounded-lg bg-gradient-to-br ${grad} flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 shadow-sm`}
    >
      {initials}
    </div>
  );
};

/* ── Empty state ── */
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
      <FontAwesomeIcon icon={faInbox} className="text-slate-400 text-2xl" />
    </div>
    <p className="text-slate-600 font-semibold text-base">No records found</p>
    <p className="text-slate-400 text-sm mt-1">
      Try adjusting your filters or add new data
    </p>
  </div>
);

/* ══════════════════════════════════════════════ Table ══ */
const Table: React.FC<TableProps> = ({
  data,
  columns,
  actions,
  onStatusChangeClick,
  onCourseChangeClick,
  onRemarkChangeClick,
  onSubtaskManageClick,
  handleView,
  onEmployeeSelect,
  handleRowSelect,
  handleSelectAll,
  db,
  pagination = "auto",
  itemsPerPage = 10,
  checkboxEnabled = false,
  selectedRows = [],
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [employeeMap, setEmployeeMap] = useState<Record<string, string>>({});

  useEffect(() => {
    apiClient
      .get<Array<{ _id: string; basicField: { name: string } }>>(
        "/api/employees",
      )
      .then((res) => {
        const list = Array.isArray(res.data)
          ? res.data
          : ((res.data as any)?.employees ?? []);
        const map: Record<string, string> = {};
        list
          .filter((emp: any) => emp._id)
          .forEach((emp: any) => {
            map[emp._id] = emp.basicField?.name || "Unknown";
          });
        setEmployeeMap(map);
      })
      .catch(() => {});
  }, []);

  const totalPages = Math.ceil((data?.length || 0) / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageData =
    pagination === "manual"
      ? data
      : data?.slice(startIndex, startIndex + itemsPerPage) || [];

  /* ── cell renderer ── */
  const renderCell = (item: Item, col: Column) => {
    const rawValue = getNestedValue(item, col.accessor);

    /* custom render */
    if (col.type === "custom" && typeof col.render === "function") {
      return col.render(rawValue, item, col);
    }

    /* subtasks */
    if (col.type === "subtasks") {
      const subtasks = Array.isArray(rawValue) ? rawValue : [];
      if (!subtasks.length)
        return <span className="text-slate-300 text-sm">—</span>;

      const completed = subtasks.filter((st: any) => !!st?.completed).length;
      const total = subtasks.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      const hasOverdue = subtasks.some(
        (st: any) =>
          !st.completed && st.dueDate && new Date(st.dueDate) < new Date(),
      );

      const barColor = hasOverdue
        ? "bg-red-500"
        : pct === 100
          ? "bg-emerald-500"
          : pct >= 50
            ? "bg-blue-500"
            : pct > 0
              ? "bg-amber-400"
              : "bg-slate-200";

      return (
        <div
          className="flex items-center gap-2"
          title={`${completed}/${total} • ${pct}%`}
        >
          <span className="text-xs font-semibold text-slate-500">
            {completed}/{total}
          </span>
          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${barColor} transition-all duration-500`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs text-slate-400">{pct}%</span>
        </div>
      );
    }

    /* employee id */
    if (col.type === "employeeId") {
      const employeeId = rawValue;
      const name =
        typeof employeeId === "string"
          ? (employeeMap[employeeId] ?? employeeId)
          : null;

      if (onEmployeeSelect) {
        return (
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition hover:opacity-80 ${
              name
                ? "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onEmployeeSelect(item);
            }}
          >
            {name ? <Avatar name={name} /> : null}
            {name && name.length > 2 ? name : "Assign"}
          </button>
        );
      }

      return (
        <div className="flex items-center gap-2">
          {name ? <Avatar name={name} /> : null}
          <span className="text-sm text-slate-700 font-medium">
            {name || "Unassigned"}
          </span>
        </div>
      );
    }

    if (col.accessor === "employee.assignedAt") {
      const value =
        rawValue instanceof Date ? rawValue.toISOString() : rawValue;
      return (
        <span className="text-xs text-slate-500">{formatDateIST(value)}</span>
      );
    }

    if (col.accessor === "by.employeeName") {
      return (
        <span className="text-sm text-slate-600">{rawValue || "System"}</span>
      );
    }

    switch (col.type) {
      case "phone": {
        let numbers: string[] = [];

        if (Array.isArray(rawValue)) {
          numbers = rawValue
            .map((p: any) => (typeof p === "string" ? p : p?.number))
            .filter(Boolean);
        }

        // backward compatibility
        if (!numbers.length && item?.phoneNumber) {
          numbers = [item.phoneNumber];
        }

        if (!numbers.length)
          return <span className="text-slate-300 text-sm">—</span>;

        const primary = numbers[0];
        const others = numbers.slice(1);

        return (
          <div className="flex flex-col gap-0.5">
            <button className="text-blue-600 text-sm text-left font-medium">
              📞 {primary}
            </button>

            {others.length > 0 && (
              <span className="text-xs text-slate-400">
                {others.join(" · ")}
              </span>
            )}
          </div>
        );
      }
      case "status": {
        const statusText = rawValue || "UPDATE";
        return (
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition hover:opacity-80 ${getStatusStyle(statusText)}`}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChangeClick?.(item);
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${getStatusDot(statusText)}`}
            />
            {statusText}
          </button>
        );
      }
      case "remark":
      case "comment": {
        const arr = Array.isArray(rawValue) ? rawValue.filter(Boolean) : [];
        return arr?.length ? (
          <>
            <div>{arr[0]}</div>
            <button
              className="underline"
              onClick={(e) => {
                e.stopPropagation();
                onRemarkChangeClick?.(item);
              }}
            >
              {col.type === "remark" ? "Add/Edit Remark" : "Add/Edit Comment"}
            </button>
          </>
        ) : (
          <button
            className="underline text-xs"
            onClick={(e) => {
              e.stopPropagation();
              onRemarkChangeClick?.(item);
            }}
          >
            {col.type === "remark" ? "ADD REMARK" : "ADD COMMENT"}
          </button>
        );
      }
      case "course": {
        const courseText = rawValue || "UPDATE";
        return (
          <button
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition hover:opacity-80 ${getStatusStyle(courseText)}`}
            onClick={(e) => {
              e.stopPropagation();
              onCourseChangeClick?.(item);
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${getStatusDot(courseText)}`}
            />
            {courseText}
          </button>
        );
      }

      case "priority": {
        const p = (rawValue || "MEDIUM").toUpperCase();
        const style = PRIORITY_STYLES[p] ?? PRIORITY_STYLES.MEDIUM;
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${style}`}
          >
            {p === "HIGH" ? "↑" : p === "LOW" ? "↓" : "→"}{" "}
            {p.charAt(0) + p.slice(1).toLowerCase()}
          </span>
        );
      }

      case "employee": {
        const empName = item?.employee?.name || rawValue || null;
        if (onEmployeeSelect) {
          return (
            <button
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition hover:opacity-80 ${
                empName
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onEmployeeSelect(item);
              }}
            >
              {empName ? <Avatar name={empName} /> : null}
              {empName || "Assign"}
            </button>
          );
        }
        if (empName) {
          return (
            <div className="flex items-center gap-2">
              <Avatar name={empName} />
              <span className="text-sm text-slate-700 font-medium">
                {empName}
              </span>
            </div>
          );
        }
        return <span className="text-slate-400 text-sm">Unassigned</span>;
      }

      case "change-reason": {
        if (col.accessor === "deadlineChanges") {
          const changes = Array.isArray(rawValue) ? rawValue : [];
          if (!changes.length)
            return <span className="text-slate-300 text-sm">—</span>;
          const latest = changes[changes.length - 1] || {};
          const reason =
            typeof latest.reason === "string"
              ? latest.reason.trim()
              : "No reason";
          return (
            <div
              className="max-w-[200px] truncate px-2 py-1 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100 cursor-help"
              title={`From: ${latest.oldDate || "—"} → ${latest.newDate || "—"}\nReason: ${reason}`}
            >
              {reason}
            </div>
          );
        }
        const reason = typeof rawValue === "string" ? rawValue.trim() : "";
        if (!reason) return <span className="text-slate-300 text-sm">—</span>;
        return (
          <div
            className="max-w-[200px] truncate px-2 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100 cursor-help"
            title={reason}
          >
            {reason}
          </div>
        );
      }

      case "date":
        return rawValue ? (
          <span className="text-xs text-slate-500 font-medium">
            {new Date(rawValue).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        ) : (
          <span className="text-slate-300 text-sm">—</span>
        );

      case "dateTime":
        return (
          <span className="text-xs text-slate-500">
            {formatDateIST(rawValue)}
          </span>
        );

      case "boolean":
        return (
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${rawValue ? "text-emerald-600" : "text-slate-400"}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${rawValue ? "bg-emerald-500" : "bg-slate-300"}`}
            />
            {rawValue ? "Yes" : "No"}
          </span>
        );

      default:
        if (rawValue == null || rawValue === "")
          return <span className="text-slate-300">—</span>;
        return (
          <span className="text-sm text-slate-700">{String(rawValue)}</span>
        );
    }
  };

  /* ── pagination ── */
  const showPagination = pagination !== "manual" && totalPages > 1;
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 7) },
    (_, i) => {
      if (totalPages <= 7) return i + 1;
      if (currentPage <= 4) return i + 1;
      if (currentPage >= totalPages - 3) return totalPages - 6 + i;
      return currentPage - 3 + i;
    },
  );

  return (
    <div className="w-full">
      {!data || data.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* ── Desktop Table ── */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {checkboxEnabled && (
                    <th className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 accent-blue-600 cursor-pointer"
                        onChange={(e) => handleSelectAll?.(e.target.checked)}
                        checked={
                          pageData.length > 0 &&
                          selectedRows.length === pageData.length
                        }
                      />
                    </th>
                  )}
                  <th className="px-4 py-3 text-left">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      #
                    </span>
                  </th>
                  {columns.map((col) => (
                    <th
                      key={col.header}
                      className={`px-4 py-3 text-left ${col.hideOnMobile ? "hidden sm:table-cell" : ""}`}
                    >
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                        {col.header}
                      </span>
                    </th>
                  ))}
                  {actions && <th className="px-4 py-3 w-24" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {pageData.map((item, idx) => {
                  const rowNum =
                    db != null
                      ? db * itemsPerPage + idx + 1
                      : startIndex + idx + 1;
                  const isSelected = selectedRows.includes(item._id);
                  return (
                    <tr
                      key={item._id || idx}
                      onClick={() => handleView?.(item)}
                      className={`
                        group transition-all duration-150 cursor-pointer
                        ${isSelected ? "bg-blue-50/60" : "bg-white hover:bg-slate-50/80"}
                        border-b border-slate-50
                      `}
                    >
                      {checkboxEnabled && (
                        <td
                          className="px-4 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 accent-blue-600 cursor-pointer"
                            onChange={(e) =>
                              handleRowSelect?.(e.target.checked, item._id)
                            }
                            checked={isSelected}
                          />
                        </td>
                      )}
                      {/* Row number */}
                      <td className="px-4 py-3">
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">
                          {rowNum}
                        </span>
                      </td>
                      {/* Data cells */}
                      {columns.map((col) => (
                        <td
                          key={col.header}
                          className={`px-4 py-3 ${col.hideOnMobile ? "hidden sm:table-cell" : ""}`}
                        >
                          {renderCell(item, col)}
                        </td>
                      ))}
                      {/* Actions */}
                      {actions && (
                        <td
                          className="px-4 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                            {actions(item)}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ── */}
          <div className="sm:hidden space-y-3 p-1">
            {pageData.map((item, idx) => {
              const rowNum =
                db != null ? db * itemsPerPage + idx + 1 : startIndex + idx + 1;
              return (
                <div
                  key={item._id || idx}
                  onClick={() => handleView?.(item)}
                  className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 cursor-pointer hover:shadow-md hover:border-blue-100 transition-all duration-200"
                >
                  {/* Card header */}
                  <div className="flex items-center justify-between mb-3">
                    {checkboxEnabled && (
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 accent-blue-600 cursor-pointer"
                        onChange={(e) => {
                          e.stopPropagation();
                          handleRowSelect?.(e.target.checked, item._id);
                        }}
                        checked={selectedRows.includes(item._id)}
                      />
                    )}
                    <span className="text-xs font-bold text-slate-400">
                      #{rowNum}
                    </span>
                    {actions && (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {actions(item)}
                      </div>
                    )}
                  </div>

                  {/* Card fields */}
                  <div className="space-y-2.5">
                    {columns.map((col) => {
                      if (col.hideOnMobile) return null;
                      return (
                        <div
                          key={col.header}
                          className="flex items-start justify-between gap-3"
                        >
                          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex-shrink-0 pt-0.5">
                            {col.header}
                          </span>
                          <div className="text-right flex-1 min-w-0">
                            {renderCell(item, col)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Pagination ── */}
          {showPagination && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
              <span className="text-xs text-slate-400 font-medium">
                Showing {startIndex + 1}–
                {Math.min(startIndex + itemsPerPage, data.length)} of{" "}
                {data.length}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-white hover:text-blue-600 hover:shadow-sm disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-transparent hover:border-slate-200"
                >
                  <FontAwesomeIcon
                    icon={faChevronLeft}
                    className="text-[10px]"
                  />
                </button>

                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    onClick={() => setCurrentPage(n)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                      currentPage === n
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-200"
                        : "text-slate-500 hover:bg-white hover:text-blue-600 hover:shadow-sm border border-transparent hover:border-slate-200"
                    }`}
                  >
                    {n}
                  </button>
                ))}

                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-white hover:text-blue-600 hover:shadow-sm disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-transparent hover:border-slate-200"
                >
                  <FontAwesomeIcon
                    icon={faChevronRight}
                    className="text-[10px]"
                  />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Table;
