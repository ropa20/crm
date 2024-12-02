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
    | "course"
    | "remark"
    | "link"
    | "employee"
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
}

const getNestedValue = (item: Item, accessor: string, type?: string): any => {
  const value = accessor.split(".").reduce((acc, key) => acc && acc[key], item);

  if ((type === "date" || type === "dateTime") && typeof value === "string") {
    const dateObj = new Date(value);

    if (isNaN(dateObj.getTime())) {
      return "-";
    }

    if (type === "date") {
      const day = String(dateObj.getDate()).padStart(2, "0");
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const year = dateObj.getFullYear();
      return `${day}-${month}-${year}`;
    } else if (type === "dateTime") {
      const day = String(dateObj.getDate()).padStart(2, "0");
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const year = dateObj.getFullYear();
      let hours = dateObj.getUTCHours();
      const minutes = dateObj.getUTCMinutes().toString().padStart(2, "0");
      const period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      return `${day}-${month}-${year}, ${hours}:${minutes} ${period}`;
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
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const reversedData = Array.isArray(data) ? [...data].reverse() : [];

  const totalPages = Math.ceil(reversedData.length / itemsPerPage);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = reversedData.slice(
    startIndex,
    startIndex + itemsPerPage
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
        return "bg-yellow-500 text-white hover:bg-yellow-700";
      case "CONTACTED":
        return "bg-green-500 text-white hover:bg-green-700";
      case "SPAM":
        return "bg-red-500 text-white hover:bg-red-700";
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
        return "bg-purple-400 text-purple-700 hover:bg-purple-600";
      case "OTHERS":
      default:
        return "bg-gray-300 text-gray-700 hover:bg-gray-500";
    }
  };

  const getCourseClass = (course: string) => {
    switch (course) {
      case "UG":
        return "bg-green-300 text-green-900 hover:bg-green-500";
      case "PG":
        return "bg-yellow-300 text-red-900 hover:bg-yellow-500";
      default:
        return "bg-gray-300 text-gray-700 hover:bg-gray-500";
    }
  };
  console.log(
    getNestedValue(data[0], "employeeId", "employee") === "-"
      ? "UPDATE"
      : getNestedValue(data[0], "employeeId", "employee")
  );
  const handleDownload = async (url: string, label: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = label;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading the file", error);
    }
  };
  // Function to open the PDF in a new window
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
                <th className="py-2 px-2 sm:px-4 text-sm sm:text-base">
                  Sl No.
                </th>
                {columns.map((col) => (
                  <th
                    key={col.accessor}
                    className={`py-2 px-2 sm:px-4 text-sm sm:text-base`}
                  >
                    {col.header}
                  </th>
                ))}
                {actions && (
                  <th className={`py-2 px-2 sm:px-4 text-sm sm:text-base`}></th>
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
                  <td className="py-2 px-2 sm:px-4 text-sm">
                    {startIndex + index + 1}
                  </td>
                  {columns.map((col) => {
                    const value = getNestedValue(item, col.accessor, col.type);
                    console.log(
                      getNestedValue(item, "employee.name", "employee").length
                    );

                    const renderColumnContent = () => {
                      if (col.type === "status" && onStatusChangeClick) {
                        return (
                          <button
                            className={`px-2 sm:px-4 py-1 sm:py-1 rounded-md text-deepblue text-[12px] ${getStatusClass(
                              value
                            )}`}
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row-level click
                              onStatusChangeClick(item);
                            }}
                          >
                            {value === "-" ? "UPDATE" : value}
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
                              e.stopPropagation(); // Prevent row-level click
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
                            className="px-2 py-1 bg-deepblue rounded-md text-white text-[12px]"
                            onClick={() => onEmployeeSelect(item)}
                          >
                            {value.length > 2 ? value : "Assign"}
                          </button>
                        );
                      }
                      if (col.type === "remark" && onRemarkChangeClick) {
                        return (
                          <button
                            className="text-deepblue underline"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row-level click
                              onRemarkChangeClick(item);
                            }}
                          >
                            {value === "-" ? "ADD REMARK" : value}
                          </button>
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
                      if (col.type === "file") {
                        return (
                          <div className="flex items-center space-x-4">
                            {/* View Icon */}
                            <button
                              onClick={() => openPDF(value)}
                              className="relative z-10 text-blue-500 hover:text-blue-700 flex items-center"
                            >
                              <FontAwesomeIcon icon={faEye} />
                            </button>

                            {/* Download Icon */}
                            {/* <a
                              href={value} // File link
                              onClick={() => handleDownload(value, col.header)}
                              className="relative z-10 text-green-500 underline hover:text-green-700 flex items-center space-x-1"
                            >
                              <FontAwesomeIcon icon={faDownload} />
                            </a> */}
                          </div>
                        );
                      }

                      // Default content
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
                    <td className="w-full py-2 px-2 sm:px-4 flex items-center justify-center sm:space-x-4 text-xs sm:text-base items-center">
                      {actions(item)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {/* Mobile View Box Structure */}
          <div className="sm:hidden">
            {paginatedData.map((item, index) => (
              <div
                key={item.id}
                className={`bg-white shadow-md rounded-lg p-4 mb-4`}
                onClick={() => handleView && handleView(item)}
              >
                <div className="mb-2">
                  <strong>Sl No.: </strong>
                  {startIndex + index + 1}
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
                          className="px-2 py-1 rounded-md text-deepblue text-[12px]"
                          onClick={() => onEmployeeSelect(item)}
                        >
                          {value ? "UPDATE" : value}
                        </button>
                      );
                    }

                    if (col.type === "remark" && onRemarkChangeClick) {
                      return (
                        <button
                          className="text-deepblue underline"
                          onClick={() => onRemarkChangeClick(item)}
                        >
                          {value === "-" ? "ADD REMARK" : value}
                        </button>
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
                    >
                      <strong>{col.header}: </strong>
                      {renderContent()}
                    </div>
                  );
                })}

                {actions && (
                  <div className="mt-4 flex gap-5">{actions(item)}</div>
                )}
              </div>
            ))}
          </div>
          {/* Pagination Controls */}
          {data?.length > 10 && (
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
        <div className="rounded-lg shadow-lg">
          <img src="/nodata.jpg" className="w-screen md:h-auto" h-auto />
        </div>
      )}
    </div>
  );
};

export default Table;
