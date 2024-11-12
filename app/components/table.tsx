"use client";
import React, { useState } from "react";

// Define the type for the item data structure
interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor: string; // Key of the data item, can be a nested path like 'user.name'
  type?: "text" | "date" | "dateTime"; // New types for date and dateTime
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode; // To allow custom action buttons
}
const getNestedValue = (item: Item, accessor: string, type?: string): any => {
  const value = accessor.split(".").reduce((acc, key) => acc && acc[key], item);

  if ((type === "date" || type === "dateTime") && typeof value === "string") {
    const dateObj = new Date(value);

    if (isNaN(dateObj.getTime())) {
      return "-"; // Return a placeholder if the date is invalid
    }

    if (type === "date") {
      const day = String(dateObj.getDate()).padStart(2, "0");
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const year = dateObj.getFullYear();
      return `${day}-${month}-${year}`; // Format as DD-MM-YYYY
    } else if (type === "dateTime") {
      const day = String(dateObj.getDate()).padStart(2, "0");
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const year = dateObj.getFullYear();
      let hours = dateObj.getUTCHours();
      const minutes = dateObj.getUTCMinutes().toString().padStart(2, "0");
      const period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12; // Convert to 12-hour format and handle midnight as 12
      return `${day}-${month}-${year}, ${hours}:${minutes} ${period}`; // Format as DD-MM-YYYY, HH:mm AM/PM
    }
  }

  return value ?? "-";
};

const Table: React.FC<TableProps> = ({ data, columns, actions }) => {
  const [currentPage, setCurrentPage] = useState(1); // Track the current page
  const itemsPerPage = 10; // Number of items per page, you can adjust this value

  const reversedData = Array.isArray(data) ? [...data].reverse() : [];

  // Calculate the total number of pages
  const totalPages = Math.ceil(reversedData.length / itemsPerPage);

  // Slice the reversed data based on the current page
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = reversedData.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Handle page change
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

  return (
    <div className="mx-auto p-4">
      <table className="min-w-full bg-white border-collapse">
        <thead>
          <tr className="text-left border-b text-deepblue">
            {/* Serial Number Header */}
            <th className="py-2 px-4">Sl No.</th>
            {columns.map((col) => (
              <th key={col.accessor} className="py-2 px-4">
                {col.header}
              </th>
            ))}
            {actions && <th className="py-2 px-4">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {paginatedData.map((item, index) => (
            <tr key={item.id} className="border-b">
              {/* Serial Number Cell */}
              <td className="py-2 px-4">{startIndex + index + 1}.</td>
              {columns.map((col) => (
                <td key={col.accessor} className="py-2 px-4">
                  {getNestedValue(item, col.accessor, col.type)}
                </td>
              ))}
              {actions && (
                <td className="py-2 px-4 flex space-x-4">{actions(item)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination Controls */}
      {data?.length > 10 && (
        <div className="flex justify-between items-center mt-4">
          <button
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
            className={`px-4 py-2 bg-deepblue text-white rounded-md ${
              currentPage === 1
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-parrotgreen"
            }`}
          >
            Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
            className={`px-4 py-2 bg-deepblue text-white rounded-md ${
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
