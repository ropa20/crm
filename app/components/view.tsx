import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";

// Define the type for individual field data
interface Field {
  label: string;
  value: string | number; // Value can be string or number
}

// Define props type for the component
interface ViewProps {
  item: Record<string, any>; // Accept any data structure
  fields: Field[]; // Define fields to display
  handleEdit?: (item: any) => void; // Optional edit handler
}

const View: React.FC<ViewProps> = ({ item, fields, handleEdit }) => {
  return (
    <div className="mt-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header with Edit Button */}
      <div className="flex justify-end mb-6">
        <button
          className="text-blue-500 hover:text-blue-700"
          onClick={() => handleEdit?.(item)} // Call handleEdit with item if provided
        >
          <FontAwesomeIcon icon={faEdit} className="mr-2" />
          Edit
        </button>
      </div>

      {/* Details Section */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {fields.map((field, index) => (
          <div className="flex flex-col my-2" key={index}>
            <label className="text-gray-400 font-medium my-2">
              {field.label}
            </label>
            <p className="text-deepblue">{item[field.value]}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default View;
