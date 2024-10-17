import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";

interface Field {
  label: string;
  value: string;
  type?: "text" | "number" | "file";
}

interface ViewProps {
  item: Record<string, any>;
  fields: Field[];
  handleEdit?: (item: any) => void;
}

const View: React.FC<ViewProps> = ({ item, fields, handleEdit }) => {
  return (
    <div className="mt-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header with Edit Button */}
      <div className="flex justify-end mb-6">
        <button
          className="text-blue-500 hover:text-blue-700"
          onClick={() => handleEdit?.(item)}
        >
          <FontAwesomeIcon icon={faEdit} className="mr-2" />
          Edit
        </button>
      </div>

      {/* Details Section */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {/* Render all non-file fields first */}
        {fields
          .filter((field) => field.type !== "file")
          .map((field, index) => (
            <div className="flex flex-col my-2" key={index}>
              <label className="text-gray-400 font-medium my-2">
                {field.label}
              </label>
              <p className="text-deepblue">{item[field.value]}</p>
            </div>
          ))}
      </div>

      {/* Render all file fields (images) at the bottom */}
      <div className="grid grid-cols-3 gap-2 mt-6">
        {fields
          .filter((field) => field.type === "file")
          .map((field, index) => (
            <div className="flex flex-col my-2" key={index}>
              <label className="text-gray-400 font-medium my-2">
                {field.label}
              </label>
              <img
                src={item[field.value]}
                alt={field.label}
                className="w-full h-auto"
              />
            </div>
          ))}
      </div>
    </div>
  );
};

export default View;
