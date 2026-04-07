/* eslint-disable @next/next/no-img-element */
"use client";
import React from "react";

interface CourseModalProps {
  show: boolean;
  onClose: () => void;
  onCourseChange: (item: string) => void;
}

const courseOptions = [
  {
    label: "ENGINEERING INDIA",
    value: "ENGINEERING_INDIA",
    className: "bg-blue-500 hover:bg-blue-600 focus:ring-blue-300",
  },
  {
    label: "ENGINEERING ABROAD",
    value: "ENGINEERING_ABROAD",
    className: "bg-indigo-500 hover:bg-indigo-600 focus:ring-indigo-300",
  },
  {
    label: "MBBS INDIA",
    value: "MBBS_INDIA",
    className: "bg-green-500 hover:bg-green-600 focus:ring-green-300",
  },
  {
    label: "MBBS ABROAD",
    value: "MBBS_ABROAD",
    className: "bg-teal-500 hover:bg-teal-600 focus:ring-teal-300",
  },
  {
    label: "IELTS",
    value: "IELTS",
    className: "bg-pink-500 hover:bg-pink-600 focus:ring-pink-300",
  },
  {
    label: "GERMAN",
    value: "GERMAN",
    className: "bg-orange-500 hover:bg-orange-600 focus:ring-orange-300",
  },
   {
    label: "IIT",
    value: "IIT",
    className: "bg-blue-500 hover:bg-blue-600 focus:ring-blue-300",
  },
   {
    label: "MBA",
    value: "MBA",
    className: "bg-purple-500 hover:bg-blue-600 focus:ring-blue-300",
  },

   {
    label: "NEET",
    value: "NEET",
    className: "bg-red-500 hover:bg-blue-600 focus:ring-blue-300",
  },
  {
    label: "OTHER",
    value: "OTHER",
    className: "bg-gray-500 hover:bg-gray-600 focus:ring-gray-300",
  },
];

const CourseModal: React.FC<CourseModalProps> = ({
  show,
  onClose,
  onCourseChange,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-4 w-full max-w-xs md:max-w-md shadow-lg max-h-[80vh] overflow-y-auto">
        <h2 className="text-base font-semibold text-center mb-4 text-gray-800">
          Course looking for:
        </h2>

        {/* Course Options - 1 Column on Mobile, 2 Columns on Desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
          {courseOptions.map((option, index) => (
            <button
              key={index}
              className={`w-full py-2 rounded-md text-white text-sm font-medium focus:outline-none focus:ring-2 transition-all duration-200 ${option.className}`}
              onClick={() => onCourseChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Cancel Button */}
        <button
          type="button"
          className="w-full py-2 rounded-md bg-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-400 focus:outline-none focus:ring-2 transition-all duration-200"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default CourseModal;
