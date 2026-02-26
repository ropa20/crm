"use client";

import React, { useState, useEffect } from "react";
import apiClient from "../utils/apiClient";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faCheckCircle, faCircle } from "@fortawesome/free-solid-svg-icons";

interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor: string;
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
    | "custom";
  
  render?: (value: any, item: Item) => React.ReactNode;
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

const getNestedValue = (item: any, accessor: string): any => {
  if (!accessor || !item) return null;

  const parts = accessor.split(".");
  let value = item;

  for (const part of parts) {
    if (value == null) return null;
    value = value[part];
  }

  return value;
};

export function formatDateIST(dateString?: string) {
  if (!dateString) return "—";

  const date = new Date(dateString);

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

const getStatusClass = (status: string) => {
  const map: Record<string, string> = {
    PENDING: "bg-red-500 text-white",
    CONVERTED: "bg-green-500 text-white",
    "PAYMENT MODE": "bg-green-800 text-white",
    DONE: "bg-green-500 text-white",
    PROGRESS: "bg-orange-400 text-white",
    INTERESTED: "bg-green-500 text-green-900",
    "NOT INTERESTED": "bg-red-500 text-red-900",
    DNP: "bg-orange-400 text-orange-900",
    "FOLLOW UP": "bg-red-200 text-red-800",
    "SWITCH OFF": "bg-blue-400 text-blue-900",
    "CALL DISCONNECTED": "bg-purple-400 text-purple-900",
    OTHERS: "bg-teal-400 text-teal-900",
    OVERDUE: "bg-red-600 text-white font-bold",
  };
  return map[status] || "bg-gray-300 text-gray-700";
};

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
      .get<Array<{ _id: string; basicField: { name: string } }>>("/api/employees")
      .then((res) => {

        //@ts-ignore
        const list = Array.isArray(res.data) ? res.data : res.data.employees ?? [];
        const map: Record<string, string> = {};
        list
          .filter((emp: any) => emp._id && typeof emp._id === "string")
          .forEach((emp: any) => {
            map[emp._id] = emp.basicField?.name || "Unknown";
          });
        setEmployeeMap(map);
      })
      .catch((err) => console.error("Failed to load employees:", err));
  }, []);

  const totalPages = Math.ceil((data?.length || 0) / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageData = data?.slice(startIndex, startIndex + itemsPerPage) || [];

  const goPrev = () => setCurrentPage((p) => Math.max(1, p - 1));
  const goNext = () => setCurrentPage((p) => Math.min(totalPages, p + 1));

  // Render cell helper
  const renderCell = (item: Item, col: Column) => {
    const rawValue = getNestedValue(item, col.accessor);

     // ✅ Custom renderer
  if (col.type === "custom" && typeof col.render === "function") {
    return col.render(rawValue, item);
  }

    // Subtasks column - status + count + percentage (no Manage button)
    if (col.type === "subtasks") {
      const subtasks = Array.isArray(rawValue) ? rawValue : [];

      if (subtasks.length === 0) {
        return <span className="text-gray-400 text-sm">—</span>;
      }

      const now = new Date();

      const total = subtasks.length;
      const completed = subtasks.filter((st: any) => st?.completed === true).length;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

      // Check for any overdue subtask
      const hasOverdue = subtasks.some((st: any) => {
        if (!st?.dueDate || st.completed) return false;
        return new Date(st.dueDate) < now;
      });

      let status = "PENDING";
      let statusClass = "bg-gray-200 text-gray-800";

      if (hasOverdue) {
        status = "OVERDUE";
        statusClass = "bg-red-600 text-white font-bold";
      } else if (completed === total) {
        status = "DONE";
        statusClass = "bg-green-500 text-white";
      } else if (completed > 0) {
        status = "PROGRESS";
        statusClass = "bg-orange-400 text-white";
      }

      return (
        <div className="flex flex-col items-center gap-1 min-w-[90px]">
          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusClass}`}>
            {status}
          </span>
          <span className="text-xs text-gray-600">
            {completed}/{total} • {percentage}%
          </span>
        </div>
      );
    }

    // employeeId column
    if (col.accessor === "employeeId") {
      const name = rawValue || "Unassigned";
      if (onEmployeeSelect) {
        return (
          <button
            className="px-3 py-1.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-full text-xs font-medium hover:from-green-600 hover:to-green-700"
            onClick={(e) => {
              e.stopPropagation();
              onEmployeeSelect(item);
            }}
          >
            {name}
          </button>
        );
      }
      return <span className="text-sm">{name}</span>;
    }

    if (col.accessor === "employee.assignedAt") {
      const value = rawValue instanceof Date ? rawValue.toISOString() : rawValue;
      return <span className="text-sm">{formatDateIST(value)}</span>;
    }

    if (col.accessor === "by.employeeName") {
      return <span className="text-sm">{rawValue || "System"}</span>;
    }

    switch (col.type) {
      case "status":
        const statusText = rawValue || "UPDATE";
        return (
          <button
            className={`${getStatusClass(statusText)} px-3 py-1.5 rounded-full text-xs font-medium`}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChangeClick?.(item);
            }}
          >
            {statusText}
          </button>
        );

      case "employee": {
        const empName = item?.employee?.name || rawValue || null;
        if (onEmployeeSelect) {
          return (
            <button
              className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                empName
                  ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
                  : "bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onEmployeeSelect(item);
              }}
            >
              {empName || "Assign"}
            </button>
          );
        }
        return <span className="text-sm">{empName || "Unassigned"}</span>;
      }


      // Inside renderCell function, add this case:
case "change-reason": {
  // Deadline Changes (array of objects)
  if (col.accessor === "deadlineChanges") {
    const changes = Array.isArray(rawValue) ? rawValue : [];

    if (changes.length === 0) {
      return <span className="text-gray-400 text-sm">—</span>;
    }

    // Get latest change safely
    const latest = changes[changes.length - 1] || {};
    const reason = typeof latest.reason === "string" ? latest.reason.trim() : "No reason provided";

    return (
      <div
        className="max-w-[220px] truncate px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-800 border border-indigo-200 cursor-help"
        title={
          `Latest change:\n` +
          `From: ${latest.oldDate || "—"} → ${latest.newDate || "—"}\n` +
          `Reason: ${reason}\n` +
          `By: ${latest.changedBy || "—"}\n` +
          `On: ${latest.changedAt ? new Date(latest.changedAt).toLocaleString() : "—"}`
        }
      >
        {reason}
      </div>
    );
  }

  // Reopen Reason (simple string)
  const reason = typeof rawValue === "string" && rawValue.trim() ? rawValue.trim() : "";

  if (!reason) {
    return <span className="text-gray-400 text-sm">—</span>;
  }

  return (
    <div
      className="max-w-[220px] truncate px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 cursor-help"
      title={reason}
    >
      {reason}
    </div>
  );
}

      case "dateTime":
        return <span className="text-sm">{formatDateIST(rawValue)}</span>;

      default:
        return <span className="text-sm">{rawValue ?? "—"}</span>;
    }
  };

  return (
    <div className="mx-auto lg:p-2 overflow-x-auto">
      {data?.length === 0 ? (
        <div className="rounded-lg shadow-lg max-w-xl mx-auto">
          <img src="/nodata.jpg" alt="No Data" className="w-full h-92 object-contain" />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <table className="min-w-full bg-white border-collapse hidden sm:table">
            <thead className="bg-gradient-to-r from-blue-900 to-deepblue text-white">
              <tr>
                {checkboxEnabled && (
                  <th className="p-3">
                    <input
                      type="checkbox"
                      onChange={(e) => handleSelectAll?.(e.target.checked)}
                      checked={pageData.length > 0 && selectedRows.length === pageData.length}
                    />
                  </th>
                )}
                <th className="p-3 text-sm">#</th>
                {columns.map((col) => (
                  <th key={col.accessor} className="p-3 text-sm text-left">
                    {col.header}
                  </th>
                ))}
                {actions && <th className="p-3 text-sm"></th>}
              </tr>
            </thead>
            <tbody>
              {pageData.map((item, idx) => (
                <tr
                  key={item._id || idx}
                  className={`${
                    idx % 2 === 0 ? "bg-gray-50" : "bg-white"
                  } border-b cursor-pointer hover:bg-indigo-50 transition-colors`}
                  onClick={() => handleView?.(item)}
                >
                  {checkboxEnabled && (
                    <td className="p-3">
                      <input
                        type="checkbox"
                        onChange={(e) => handleRowSelect?.(e.target.checked, item._id)}
                        checked={selectedRows.includes(item._id)}
                      />
                    </td>
                  )}
                  <td className="p-3 text-sm font-medium text-gray-600">
                    {db ? db * itemsPerPage + idx + 1 : startIndex + idx + 1}
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.accessor}
                      className={`p-3 text-sm ${col.hideOnMobile ? "hidden sm:table-cell" : ""}`}
                    >
                      {renderCell(item, col)}
                    </td>
                  ))}
                  {actions && (
                    <td className="p-3 flex gap-3" onClick={(e) => e.stopPropagation()}>
                      {actions(item)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile Cards */}
          <div className="sm:hidden space-y-4">
            {pageData.map((item, idx) => (
              <div
                key={item._id || idx}
                className="bg-white shadow-md rounded-xl p-5 cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleView?.(item)}
              >
                {checkboxEnabled && (
                  <div className="flex items-center gap-3 mb-3">
                    <input
                      type="checkbox"
                      onChange={(e) => handleRowSelect?.(e.target.checked, item._id)}
                      checked={selectedRows.includes(item._id)}
                    />
                    <span className="font-semibold text-gray-700">
                      #{db ? db * itemsPerPage + idx + 1 : startIndex + idx + 1}
                    </span>
                  </div>
                )}

                {columns.map((col) => {
                  if (col.hideOnMobile) return null;
                  const cellContent = renderCell(item, col);

                  return (
                    <div key={col.accessor} className="mb-3 flex justify-between items-start">
                      <span className="font-medium text-gray-700">{col.header}:</span>
                      <div className="text-right">{cellContent}</div>
                    </div>
                  );
                })}

                {actions && (
                  <div className="mt-4 flex gap-3 justify-end" onClick={(e) => e.stopPropagation()}>
                    {actions(item)}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination !== "manual" && totalPages > 1 && (
            <div className="flex justify-between items-center p-4 bg-white mt-4 rounded-lg shadow-sm">
              <button
                onClick={goPrev}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg disabled:opacity-50 hover:bg-gray-200 transition"
              >
                Previous
              </button>
              <span className="text-sm font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={goNext}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg disabled:opacity-50 hover:bg-gray-200 transition"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Table;