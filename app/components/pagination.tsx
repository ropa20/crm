"use client";

import React from "react";
import { motion } from "framer-motion";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageLimitChange?: (limit: number) => void;
  pageLimit?: number;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  onPageLimitChange,
  pageLimit = 10,// Default limit if not provided
}) => {
  if (totalPages <= 1) return null;

  // Generate visible page numbers with ellipsis
  const getPageRange = () => {
    const range: (number | string)[] = [];
    const delta = 2; // how many pages to show on each side

    // Always show page 1
    range.push(1);

    // Ellipsis after 1
    if (currentPage > delta + 2) {
      range.push("…");
    }

    // Pages around current
    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    // Ellipsis before last
    if (currentPage < totalPages - delta - 1) {
      range.push("…");
    }

    // Always show last page
    if (totalPages > 1) {
      range.push(totalPages);
    }

    return range;
  };

  const pages = getPageRange();

  return (
    <div className="pt-2">
      {/* Main pagination controls */}
      <div className="flex items-center justify-center gap-1 flex-wrap">
        {/* Previous */}
        <motion.button
          whileHover={{ scale: currentPage > 1 ? 1.05 : 1 }}
          whileTap={{ scale: 0.97 }}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors
            ${currentPage === 1 
              ? "bg-gray-200 text-gray-500 cursor-not-allowed" 
              : "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:brightness-110"}`}
        >
          Previous
        </motion.button>

        {/* Page numbers */}
        {pages.map((page, idx) => {
          if (page === "…") {
            return (
              <span
                key={`ellipsis-${idx}`}
                className="px-3 py-1.5 text-gray-600 text-sm"
              >
                …
              </span>
            );
          }

          const isActive = currentPage === page;

          return (
            <motion.button
              key={page}
              whileHover={{ scale: isActive ? 1 : 1.05 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onPageChange(Number(page))}
              className={`min-w-[32px] py-1.5 px-2 rounded text-sm font-medium transition-colors
                ${isActive 
                  ? "bg-deepblue text-white shadow-md" 
                  : "bg-gray-200 text-gray-800 hover:bg-blue-100"}`}
            >
              {page}
            </motion.button>
          );
        })}

        {/* Next */}
        <motion.button
          whileHover={{ scale: currentPage < totalPages ? 1.05 : 1 }}
          whileTap={{ scale: 0.97 }}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={`px-3 py-1.5 rounded text-sm font-medium transition-colors
            ${currentPage === totalPages 
              ? "bg-gray-200 text-gray-500 cursor-not-allowed" 
              : "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:brightness-110"}`}
        >
          Next
        </motion.button>
      </div>

      {/* Items per page selector */}
      {onPageLimitChange && (
        <div className="flex items-center justify-center gap-2 mt-3 text-sm text-gray-700">
          <label>Items per page:</label>
          <select
            value={pageLimit}
            onChange={(e) => onPageLimitChange(Number(e.target.value))}
            className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {[10, 20, 50, 75, 100, 125, 200, 500].map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

export default Pagination;