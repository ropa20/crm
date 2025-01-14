import React from "react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const handlePreviousPage = () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  };

  return (
    <div className="flex items-center justify-center py-4">
      <button
        onClick={handlePreviousPage}
        className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
        disabled={currentPage === 1}
      >
        Previous
      </button>
      <div className="flex space-x-2 mx-4 overflow-x-auto">
        {Array.from({ length: totalPages }, (_, index) => (
          <button
            key={index}
            onClick={() => onPageChange(index + 1)}
            className={`py-1 px-3 rounded ${
              currentPage === index + 1
                ? "bg-deepblue text-white"
                : "bg-gray-200 text-gray-800"
            } hover:bg-blue-500`}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <button
        onClick={handleNextPage}
        className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
        disabled={currentPage === totalPages}
      >
        Next
      </button>
    </div>
  );
};

export default Pagination;
