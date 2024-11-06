"use client";
import React, { useState } from "react";

// Define the type for the item data structure
interface Item {
  [key: string]: any;
}

interface Column {
  header: string;
  accessor: string; // Key of the data item, can be a nested path like 'user.name'
}

interface TableProps {
  data: Item[];
  columns: Column[];
  actions?: (item: Item) => React.ReactNode; // To allow custom action buttons
}

// Helper function to get nested values
const getNestedValue = (item: Item, accessor: string): any => {
  return accessor.split(".").reduce((acc, key) => acc && acc[key], item);
};

const Table: React.FC<TableProps> = ({ data, columns, actions }) => {
  const [currentPage, setCurrentPage] = useState(1); // Track the current page
  const itemsPerPage = 12; // Number of items per page, you can adjust this value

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
            {columns.map((col) => (
              <th key={col.accessor} className="py-2 px-4">
                {col.header}
              </th>
            ))}
            {actions && <th className="py-2 px-4">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {paginatedData.map((item) => (
            <tr key={item.id} className="border-b">
              {columns.map((col) => (
                <td key={col.accessor} className="py-2 px-4">
                  {getNestedValue(item, col.accessor) ?? "-"}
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
    </div>
  );
};

export default Table;
