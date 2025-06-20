"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faDownload } from "@fortawesome/free-solid-svg-icons";
import apiClient from "../utils/apiClient";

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
    | "file";
  hideOnMobile?: boolean;
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode;
  onStatusChangeClick?: (item: Item) => void;
  onCourseChangeClick?: (item: Item) => void;
  onRemarkChangeClick?: (item: Item) => void;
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

const getNestedValue = (item: any, accessor: string, type?: string): any => {
  const regex = /([^[.\]]+)|\[(\d+)\]/g;
  const tokens: string[] = [];
  let match;
  while ((match = regex.exec(accessor)) !== null) {
    if (match[1]) tokens.push(match[1]);
    if (match[2]) tokens.push(match[2]);
  }
  const value = tokens.reduce((acc, key) => acc && acc[key], item);
  if ((type === "date" || type === "dateTime") && typeof value === "string") {
    const dateObj = new Date(value);
    if (isNaN(dateObj.getTime())) return "-";
    const ISTOffset = 5.5 * 60 * 60 * 1000;
    const ISTDate = new Date(dateObj.getTime() + ISTOffset);
    if (type === "date") {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(ISTDate);
    }
    const day = String(dateObj.getUTCDate()).padStart(2, "0");
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
    const year = dateObj.getUTCFullYear();
    let hours = dateObj.getUTCHours();
    const minutes = dateObj.getUTCMinutes().toString().padStart(2, "0");
    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${day}-${month}-${year}, ${hours}:${minutes} ${period}`;
  }
  return value ?? "-";
};

const Table: React.FC<TableProps> = ({
  data,
  columns,
  actions,
  onStatusChangeClick,
  onCourseChangeClick,
  onRemarkChangeClick,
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

  const [employeeMap, setEmployeeMap] = useState<Record<string,string>>({});

  useEffect(() => {
    apiClient
      .get<Array<{ _id: string | null; basicField: { name: string } }>>("/api/employees")
      .then((res) => {
        const list = Array.isArray(res.data)
          ? res.data
          : // @ts-ignore
            res.data.employees ?? [];

        const map: Record<string, string> = {};
        list
          // filter out any with null or empty id
          .filter((emp : any) => typeof emp._id === "string" && emp._id.length > 0)
          .forEach((emp : any) => {
            map[emp._id!] = emp.basicField?.name ?? "";
          });

        setEmployeeMap(map);
      })
      .catch((err) => console.error("Failed to load employees:", err));
  }, []);

  const totalPages = Math.ceil(data?.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageData = data?.slice(startIndex, startIndex + itemsPerPage);

  const goPrev = () => setCurrentPage((p) => Math.max(1, p - 1));
  const goNext = () => setCurrentPage((p) => Math.min(totalPages, p + 1));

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
    };
    return map[status] || "bg-gray-300 text-gray-700";
  };

  const getCourseClass = (course: string) => {
    const map: Record<string, string> = {
      BACHELORS: "bg-green-300 text-green-900",
      MASTERS: "bg-yellow-300 text-yellow-900",
      MBA: "bg-red-300 text-red-900",
      MBBS: "bg-blue-300 text-blue-900",
      MEDICAL: "bg-purple-300 text-purple-900",
      "SPOKEN ENGLISH": "bg-indigo-300 text-indigo-900",
      "IELTS COURSE": "bg-pink-300 text-pink-900",
      "TESTAS COURSE": "bg-teal-300 text-teal-900",
      "GERMAN LANGUAGE COURSE": "bg-orange-300 text-orange-900",
      "WORKING VISA": "bg-red-200 text-red-800",
    };
    return map[course] || "bg-gray-300 text-gray-700";
  };

  const handleDownload = async (url: string, name: string) => {
    try {
      const resp = await fetch(`/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(name)}`);
      if (!resp.ok) throw new Error("Download failed");
      const blob = await resp.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error(e);
    }
  };

  const openPDF = (url: string) => {
    const w = window.open(url, "_blank");
    if (!w) console.error("Popup blocked");
  };

  return (
    <div className="overflow-x-auto">
      {data?.length === 0 ? (
        <div className="text-center p-8">
          <img src="/nodata.jpg" alt="No Data" className="mx-auto w-48" />
        </div>
      ) : (
        <>          
          <table className="min-w-full border-collapse hidden sm:table">
            <thead className="bg-deepblue text-white">
              <tr>
                {checkboxEnabled && (
                  <th>
                    <input type="checkbox" onChange={(e) => handleSelectAll?.(e.target.checked)} checked={pageData?.length > 0 && selectedRows?.length === pageData?.length} />
                  </th>
                )}
                <th className="p-2 text-sm">#</th>
                {columns?.map((col) => (
                  <th key={col.accessor} className="p-2 text-sm text-left">
                    {col.header}
                  </th>
                ))}
                {actions && <th className="p-2 text-sm" />}
              </tr>
            </thead>
            <tbody>
              {pageData?.map((item, i) => (
                <tr key={item._id || i} className={i % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                  {checkboxEnabled && (
                    <td className="p-2 text-sm">
                      <input type="checkbox" onChange={(e) => handleRowSelect?.(e.target.checked, item._id)} checked={selectedRows.includes(item._id)} />
                    </td>
                  )}
                  <td className="p-2 text-sm">{db ? db * itemsPerPage + i + 1 : startIndex + i + 1}</td>
                  {columns?.map((col) => {
                    const raw = getNestedValue(item, col.accessor, col.type);
                    const val = col.type === "employeeId"
                    ? employeeMap[raw as string] ?? (raw as string)
                    : raw;
                    const commonProps = { onClick: () => handleView?.(item), className: "p-2 text-sm" };
                    switch (col.type) {
                      case "status":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <button className={`${getStatusClass(raw)} p-1 rounded`} onClick={(e) => { e.stopPropagation(); onStatusChangeClick?.(item); }}>
                              {val === "-" ? "UPDATE" : val}
                            </button>
                          </td>
                        );
                      case "transfer":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <button className="p-1 bg-red-200 text-red-800 rounded" onClick={() => onEmployeeSelect?.(item)}>
                              {val?.length > 2 ? val : "Transfer"}
                            </button>
                          </td>
                        );
                      case "course":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <button className={`${getCourseClass(raw)} p-1 rounded`} onClick={(e) => { e.stopPropagation(); onCourseChangeClick?.(item); }}>
                              {val === "-" ? "UPDATE" : val}
                            </button>
                          </td>
                        );
                      case "remark":
                      case "comment": {
                        const arr = Array.isArray(raw) ? raw.filter(Boolean) : [];
                        return (
                          <td key={col.accessor} {...commonProps}>
                            {arr.length ? (
                              <>
                                <div>{arr[0]}</div>
                                <button className="underline" onClick={(e) => { e.stopPropagation(); onRemarkChangeClick?.(item); }}>
                                  {col.type === "remark" ? "Add/Edit Remark" : "Add/Edit Comment"}
                                </button>
                              </>
                            ) : (
                              <button className="underline" onClick={(e) => { e.stopPropagation(); onRemarkChangeClick?.(item); }}>
                                {col.type === "remark" ? "ADD REMARK" : "ADD COMMENT"}
                              </button>
                            )}
                          </td>
                        );
                      }
                      case "boolean":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <div className={`w-3 h-3 rounded-full ${raw ? "bg-green-500" : "bg-red-500"}`} />
                          </td>
                        );
                      case "link":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <a href={val} target="_blank" rel="noopener noreferrer">
                              {val}
                            </a>
                          </td>
                        );
                      case "file":
                        return (
                          <td key={col.accessor} {...commonProps}>
                            <button onClick={() => openPDF(val)}>
                              <FontAwesomeIcon icon={faEye} />
                            </button>
                          </td>
                        );
                      default:
                        //@ts-ignore
                        return <td className="text-sm" key={col.accessor} {...commonProps}>{val}</td>;
                    }
                  })}
                  {actions && <td className="flex p-2 items-center text-sm gap-1">{actions(item)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          {pagination !== "manual" && totalPages > 1 && (
            <div className="flex justify-between p-4">
              <button onClick={goPrev} disabled={currentPage === 1} className="px-3 py-1 bg-gray-200 rounded">Previous</button>
              <div>Page {currentPage} / {totalPages}</div>
              <button onClick={goNext} disabled={currentPage === totalPages} className="px-3 py-1 bg-gray-200 rounded">Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Table;
