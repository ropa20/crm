"use client";
import React, { useState } from "react";

interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor: string;
  type?: "text" | "date" | "dateTime" | "status" | "course" | "remark" | "link"; // Added remark type
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode;
  onStatusChangeClick?: (item: Item) => void; // Added prop to handle the modal trigger
  onCourseChangeClick?: (item: Item) => void;
  onRemarkChangeClick?: (item: Item) => void; // Added remarkChange prop
  handleView?: (item: Item) => void;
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

  return (
    <div className="mx-auto lg:p-2 overflow-x-auto">
      <table className="min-w-full bg-white border-collapse">
        <thead className="bg-gradient-to-r from-blue-900 to-deepblue text-white">
          <tr className="text-left border-b text-white">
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
              } border-b cursor-pointer hover:text-bloodred`}
            >
              <td className="py-2 px-2 sm:px-4 text-sm">
                {startIndex + index + 1}
              </td>
              {columns.map((col) => (
                <td
                  key={col.accessor}
                  className="py-2 px-2 sm:px-4 text-sm"
                  onClick={() => handleView && handleView(item)}
                >
                  {col.type === "status" && onStatusChangeClick ? (
                    <button
                      className={`px-2 sm:px-4 py-1 sm:py-1 rounded-md text-deepblue text-[12px] ${getStatusClass(
                        getNestedValue(item, col.accessor, col.type)
                      )}`}
                      onClick={() => onStatusChangeClick(item)}
                    >
                      {getNestedValue(item, col.accessor, col.type) === "-"
                        ? "UPDATE"
                        : getNestedValue(item, col.accessor, col.type)}
                    </button>
                  ) : col.type === "course" && onCourseChangeClick ? (
                    <button
                      className={`px-2 sm:px-4 py-1 sm:py-1 rounded-md text-deepblue text-[12px] ${getCourseClass(
                        getNestedValue(item, col.accessor, col.type)
                      )}`}
                      onClick={() => onCourseChangeClick(item)}
                    >
                      {getNestedValue(item, col.accessor, col.type) === "-"
                        ? "UPDATE"
                        : getNestedValue(item, col.accessor, col.type)}
                    </button>
                  ) : col.type === "remark" && onRemarkChangeClick ? (
                    <button
                      className="text-deepblue underline"
                      onClick={() => onRemarkChangeClick(item)}
                    >
                      {getNestedValue(item, col.accessor, col.type) === "-"
                        ? "ADD REMARK"
                        : getNestedValue(item, col.accessor, col.type)}
                    </button>
                  ) : col.type === "link" ? (
                    <a
                      href={getNestedValue(item, col.accessor, col.type)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 underline hover:text-blue-700"
                    >
                      {getNestedValue(item, col.accessor, col.type)}
                    </a>
                  ) : (
                    getNestedValue(item, col.accessor, col.type)
                  )}
                </td>
              ))}

              {actions && (
                <td className="py-2 px-2 sm:px-4 flex items-center justify-center sm:space-x-4 text-xs sm:text-base items-center">
                  {actions(item)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {data.length > 10 && (
        <div className="flex flex-row sm:flex-row justify-between items-center mt-2 lg:mt-4 space-y-2 sm:space-y-0">
          <button
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
            className={`px-4 py-2 bg-deepblue text-white rounded-md text-sm sm:text-base ${
              currentPage === 1
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-parrotgreen"
            }`}
          >
            Previous
          </button>
          <span className="text-sm sm:text-base">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            className={`px-4 py-2 bg-deepblue text-white rounded-md text-sm sm:text-base ${
              currentPage === totalPages
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-parrotgreen"
            }`}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Table;
