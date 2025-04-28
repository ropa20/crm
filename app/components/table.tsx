"use client";
import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faDownload, faD } from "@fortawesome/free-solid-svg-icons";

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
    | "boolean"
    | "file";
  hideOnMobile?: boolean;
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode;
  onStatusChangeClick?: (item: Item) => void; // Added prop to handle the modal trigger
  onCourseChangeClick?: (item: Item) => void;
  onRemarkChangeClick?: (item: Item) => void; // Added remarkChange prop
  handleView?: (item: Item) => void;
  onEmployeeSelect?: (item: Item) => void;
  handleRowSelect?:() => void;
  handleSelectAll?:() => void;
  db?: any;
  pagination?: string;
  itemsPerPage?: number;
  checkboxEnabled? : boolean, 
  selectedRows ? : [];
}

const getNestedValue = (item: any, accessor: string, type?: string): any => {
  // Split the accessor into tokens (supporting dot notation and bracket notation)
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
    if (isNaN(dateObj.getTime())) {
      return "-";
    }

    // Convert UTC time to IST (UTC +5:30)
    const IST_OFFSET = 5.5 * 60 * 60 * 1000;
    const ISTDate = new Date(dateObj.getTime() + IST_OFFSET);

    if (type === "date") {
      const formatter = new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      });
      return formatter.format(ISTDate);
    } else if (type === "dateTime") {
      const day = String(dateObj.getUTCDate()).padStart(2, "0");
      const month = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
      const year = dateObj.getUTCFullYear();

      // Convert the time to IST
      let hours = dateObj.getUTCHours(); // Get UTC hours
      const minutes = dateObj.getUTCMinutes().toString().padStart(2, "0");
      const period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      const formattedDate = `${day}-${month}-${year}`;
      return `${formattedDate}, ${hours}:${minutes} ${period}`;
    }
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
  pagination,
  itemsPerPage,
  checkboxEnabled = false, 
  selectedRows
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  const reversedData = Array.isArray(data) ? [...data] : []; //not reversing

  const totalPages = Math.ceil(reversedData.length / (itemsPerPage || 10));

  const startIndex = (currentPage - 1) * (itemsPerPage || 10);

  const paginatedData = reversedData.slice(
    startIndex,
    startIndex + (itemsPerPage || 10)
  );

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-red-500 text-white hover:bg-red-700";
      case "CONVERTED":
        return "bg-parrotgreen text-deepblue hover:bg-green-100";
      case "PAYMENT MODE":
        return "bg-green-800 text-white hover:bg-green-400";
      case "DONE":
        return "bg-green-500 text-white hover:bg-green-700";
      case "PROGRESS":
        return "bg-orange-400 text-white hover:bg-orange-700";
      case "INTERESTED":
        return "bg-green-500 text-green-900 hover:bg-green-700";
      case "NOT INTERESTED":
        return "bg-red-500 text-red-900 hover:bg-red-700";
      case "DNP":
        return "bg-orange-400 text-orange-900 hover:bg-orange-600";
      case "FOLLOW UP":
        return "bg-red-200 text-bloodred hover:bg-red-400";
      case "SWITCH OFF":
        return "bg-blue-400 text-deepblue hover:bg-blue-600";
      case "CALL DISCONNECTED":
        return "bg-purple-400 text-purple-900 hover:bg-purple-600";
      case "OTHERS":
        return "bg-teal-400 text-teal-900 hover:bg-teal-600";
      default:
        return "bg-gray-300 text-gray-700 hover:bg-gray-500";
    }
  };

  const getCourseClass = (course: string) => {
    switch (course) {
      case "BACHELORS":
        return "bg-green-300 text-green-900 hover:bg-green-500";
      case "MASTERS":
        return "bg-yellow-300 text-yellow-900 hover:bg-yellow-500";
      case "MBA":
        return "bg-red-300 text-red-900 hover:bg-red-500";
      case "MBBS":
        return "bg-blue-300 text-blue-900 hover:bg-blue-500";
      case "MEDICAL":
        return "bg-purple-300 text-purple-900 hover:bg-purple-500";
      case "SPOKEN ENGLISH":
        return "bg-indigo-300 text-indigo-900 hover:bg-indigo-500";
      case "IELTS COURSE":
        return "bg-pink-300 text-pink-900 hover:bg-pink-500";
      case "TESTAS COURSE":
        return "bg-teal-300 text-teal-900 hover:bg-teal-500";
      case "GERMAN LANGUAGE COURSE":
        return "bg-orange-300 text-orange-900 hover:bg-orange-500";
      case "WORKING VISA":
        return "bg-red-200 text-red-800 hover:bg-red-400";
      default:
        return "bg-gray-300 text-gray-700 hover:bg-gray-500";
    }
  };  

  const handleDownload = async (fileUrl: string, filename: string) => {
    try {
      const proxyUrl = `/api/download?url=${encodeURIComponent(fileUrl)}&filename=${encodeURIComponent(filename)}`;
      const response = await fetch(proxyUrl);
  
      if (!response.ok) throw new Error("Failed to download");
  
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
    }
  };   

  const openPDF = (url: string) => {
    const pdfWindow = window.open(url, "_blank");
    if (!pdfWindow) {
      console.error("Failed to open PDF in a new window.");
    }
  };


  return (
    <div className="mx-auto lg:p-2 overflow-x-auto">
      {data?.length > 0 ? (
        <>
        <table className="min-w-full bg-white border-collapse hidden sm:table">
          <thead className="bg-gradient-to-r from-blue-900 to-deepblue text-white">
            <tr className="text-left border-b text-white">
              {checkboxEnabled && (
                <th className="py-2 px-2 sm:px-4 text-sm sm:text-base">
                  <input
                    type="checkbox"
                    //@ts-ignore
                    onChange={(e : any) => handleSelectAll(e.target.checked)}
                    checked={
                      paginatedData.length > 0 &&
                      selectedRows?.length === paginatedData.length
                    }
                  />Select All
                </th>
              )}
              <th className="py-2 px-2 sm:px-4 text-sm sm:text-base">Sl No.</th>
              {columns.map((col) => (
                <th
                  key={col.accessor}
                  className="py-2 px-2 sm:px-4 text-sm sm:text-base"
                >
                  {col.header}
                </th>
              ))}
              {actions && (
                <th className="py-2 px-2 sm:px-4 text-sm sm:text-base"></th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item, index) => (
              <tr
                key={item.id}
                className={`${
                  index % 2 === 0 ? "bg-gray-50" : "bg-white"
                } border-b cursor-pointer hover:text-green-700`}
              >
              {checkboxEnabled && (
              <td className="py-2 px-2 sm:px-4 text-sm">
                {/* Individual Row Checkbox */}
                <input
                  type="checkbox"
                  onChange={(e) =>
                    //@ts-ignore
                    handleRowSelect(e.target.checked, item._id)
                  }
                  //@ts-ignore
                  checked={selectedRows.includes(item?._id)}
                />
              </td>
              )}
                <td className="py-2 px-2 sm:px-4 text-sm">
                  {db ? db * (itemsPerPage || 10) + index + 1 : startIndex + index + 1}
                </td>
                {columns.map((col) => {
                  const value = getNestedValue(item, col.accessor, col.type);
                  const renderColumnContent = () => {
                    if (col.type === "status" && onStatusChangeClick) {
                      return (
                        <button
                          className={`px-2 sm:px-4 py-1 sm:py-1 rounded-md text-deepblue text-[12px] ${getStatusClass(
                            value
                          )}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onStatusChangeClick(item);
                          }}
                        >
                          {value === "-" ? "UPDATE" : value}
                        </button>
                      );
                    }
                    if (col.type === "transfer" && onEmployeeSelect) {
                      return (
                        <button
                          className="px-2 py-1 bg-red-200 rounded-md text-red-800 hover:bg-red-800 hover:text-red-200 text-[12px]"
                          onClick={() => onEmployeeSelect(item)}
                        >
                          {value.length > 2 ? value : "Transfer"}
                        </button>
                      );
                    }
                    if (col.type === "course" && onCourseChangeClick) {
                      return (
                        <button
                          className={`px-2 sm:px-4 py-1 sm:py-1 rounded-md text-deepblue text-[12px] ${getCourseClass(
                            value
                          )}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onCourseChangeClick(item);
                          }}
                        >
                          {value === "-" ? "UPDATE" : value}
                        </button>
                      );
                    }
                    if (col.type === "employee" && onEmployeeSelect) {
                      return (
                        <button
                          className="px-2 py-1 bg-gradient-to-r from-green-500 to-green-700 rounded-md text-white text-[12px]"
                          onClick={() => onEmployeeSelect(item)}
                        >
                          {value.length > 2 ? value : "Assign"}
                        </button>
                      );
                    }
                    if ((col.type === "remark" || col.type === "comment") && onRemarkChangeClick) {
                      return (
                        <div className="text-deepblue">
                          {/* Ensure value is an array and filter out null values */}
                          {Array.isArray(value) && value.filter(Boolean).length > 0 ? (
                            <>
                              <ul>
                                <li className="mb-1">{value.filter(Boolean)[0]}</li> {/* Show only the first remark */}
                              </ul>
                              {/* Show "Add Another" button if value exists */}
                              <button
                                className="underline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemarkChangeClick(item);
                                }}
                              >
                                {col.type === "remark" ? "Add Another/Edit Remark" : "Add Another/Edit Comment"}
                              </button>
                            </>
                          ) : (
                            // If no remarks/comments exist, show "ADD REMARK" or "ADD COMMENT"
                            <button
                              className="underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemarkChangeClick(item);
                              }}
                            >
                              {col.type === "remark" ? "ADD REMARK" : "ADD COMMENT"}
                            </button>
                          )}
                        </div>
                      );
                    }                                               
                    if (col.type === "boolean") {
                      return (
                        <div className="flex items-center">
                          {value === true ? (
                            <div className="w-3 h-3 rounded-full bg-green-500" title="True" />
                          ) : (
                            <div className="w-3 h-3 rounded-full bg-red-500" title="False" />
                          )}
                        </div>
                      );
                    }                                     
                    if (col.type === "link") {
                      return (
                        <a
                          href={value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 underline hover:text-blue-700"
                        >
                          {value}
                        </a>
                      );
                    }
                    if (col.type === "priority") {
                      return (
                        <div className="flex items-center space-x-2">
                          <div
                            className={`w-4 h-4 rounded-full ${
                              value === "HIGH" || value === "PENDING" ? "bg-red-500" : value === "MEDIUM" || value === "PROGRESS" ? "bg-yellow-500" : "bg-green-500"
                            }`}
                            title={value}
                          ></div>
                          <span className="capitalize">{value}</span>
                        </div>
                      );
                    }                    
                    if (col.type === "file") {
                      return (
                        <div className="flex items-center space-x-4">
                          <button
                            onClick={() => openPDF(value)}
                            className="relative z-10 text-blue-500 hover:text-blue-700 flex items-center"
                          >
                            <FontAwesomeIcon icon={faEye} />
                          </button>
                        </div>
                      );
                    }
                    return value;
                  };
                  return (
                    <td
                      key={col.accessor}
                      className="py-2 px-2 sm:px-4 text-sm relative"
                      onClick={() => handleView && handleView(item)}
                    >
                      {renderColumnContent()}
                    </td>
                  );
                })}
                {actions && (
                  <td className="w-full py-2 px-2 sm:px-4 flex items-center justify-center sm:space-x-4 text-xs sm:text-base">
                    {actions(item)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
          {/* Mobile View Box Structure */}
          <div className="sm:hidden">
            {checkboxEnabled && (
                <th className="py-2 px-2 sm:px-4 text-sm sm:text-base flex items-center">
                  <input
                    type="checkbox"
                    //@ts-ignore
                    onChange={(e : any) => handleSelectAll(e.target.checked)}
                    checked={
                      paginatedData.length > 0 &&
                      selectedRows?.length === paginatedData.length
                    }
                  />Select All
                </th>
              )}
            {paginatedData.map((item, index) => (
              <div
                key={item.id}
                className={`bg-white shadow-md rounded-lg p-4 mb-4`}
              >
                <div className="mb-2">
                {checkboxEnabled && (
                  <td className="py-2 text-sm">
                    {/* Individual Row Checkbox */}
                    <input
                      type="checkbox"
                      onChange={(e) =>
                        //@ts-ignore
                        handleRowSelect(e.target.checked, item._id)
                      }
                      //@ts-ignore
                      checked={selectedRows.includes(item?._id)}
                    /><strong>Sl No.: </strong>
                      {startIndex + index + 1}
                  </td>
                 )}
                </div>
                {columns.map((col) => {
                  const value = getNestedValue(item, col.accessor, col.type);

                  const renderContent = () => {
                    if (col.type === "status" && onStatusChangeClick) {
                      return (
                        <button
                          className={`px-2 py-1 rounded-md text-deepblue text-[12px] ${getStatusClass(
                            value
                          )}`}
                          onClick={() => onStatusChangeClick(item)}
                        >
                          {value === "-" ? "UPDATE" : value}
                        </button>
                      );
                    }
                    if (col.type === "course" && onCourseChangeClick) {
                      return (
                        <button
                          className={`px-2 py-1 rounded-md text-deepblue text-[12px] ${getCourseClass(
                            value
                          )}`}
                          onClick={() => onCourseChangeClick(item)}
                        >
                          {value === "-" ? "UPDATE" : value}
                        </button>
                      );
                    }
                    if (col.type === "employee" && onEmployeeSelect) {
                      return (
                        <button
                          className="px-2 py-1 bg-gradient-to-r from-green-500 to-green-700 rounded-md text-white text-[12px]"
                          onClick={() => onEmployeeSelect(item)}
                        >
                          {value.length > 2 ? value : "Assign"}
                        </button>
                      );
                    }
                    if ((col.type === "remark" || col.type === "comment") && onRemarkChangeClick) {
                      return (
                        <div className="text-deepblue">
                          {/* Ensure value is an array and filter out null values */}
                          {Array.isArray(value) && value.filter(Boolean).length > 0 ? (
                            <>
                              <ul>
                                <li className="mb-1">{value.filter(Boolean)[0]}</li> {/* Show only the first remark */}
                              </ul>
                              {/* Show "Add Another" button if value exists */}
                              <button
                                className="underline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemarkChangeClick(item);
                                }}
                              >
                                {col.type === "remark" ? "Add Another/Edit Remark" : "Add Another/Edit Comment"}
                              </button>
                            </>
                          ) : (
                            // If no remarks/comments exist, show "ADD REMARK" or "ADD COMMENT"
                            <button
                              className="underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemarkChangeClick(item);
                              }}
                            >
                              {col.type === "remark" ? "ADD REMARK" : "ADD COMMENT"}
                            </button>
                          )}
                        </div>
                      );
                    }   
                    if (col.type === "link") {
                      return (
                        <a
                          href={value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 underline hover:text-blue-700"
                        >
                          {value}
                        </a>
                      );
                    }
                    // Default case
                    return value;
                  };
                  return (
                    <div
                      key={col.accessor}
                      className={`mb-2 ${col?.hideOnMobile ? "hidden" : ""}`}
                      onClick={() => handleView && handleView(item)}
                    >
                      <strong>{col.header}: </strong>
                      {renderContent()}
                    </div>
                  );
                })}
                {actions && (
                  <div className="mt-4 flex gap-5 py-2">{actions(item)}</div>
                )}
              </div>
            ))}
          </div>
          {/* Pagination Controls */}
          {pagination !== "manual" && data?.length > 10 && (
            <div className="flex justify-between py-4">
              <button
                onClick={goToPreviousPage}
                className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
              >
                Previous
              </button>
              <div>
                Page {currentPage} of {totalPages}
              </div>
              <button
                onClick={goToNextPage}
                className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-lg shadow-lg max-w-xl mx-auto">
        <img src="/nodata.jpg" className="w-full h-92 object-contain" alt="No Data" />
        </div>
      )}
    </div>
  );
};

export default Table;