"use client";
import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faDownload,
  faCheck,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";

interface Field {
  label: string;
  value: string; // Should match the field name in `item`, e.g., "basic.name"
  type?: "text" | "number" | "file" | "select" | "boolean" | "array";
}

interface ViewProps {
  item: Record<string, any>;
  fields: Field[];
  handleEdit?: (item: any) => void;
}

// Helper function to retrieve nested values
const getNestedObjectValue = (obj: any, path: string) => {
  if (!path || typeof path !== "string") return undefined;
  return path
    .split(".")
    .reduce(
      (acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined),
      obj
    );
};

const View: React.FC<ViewProps> = ({ item, fields, handleEdit }) => {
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

  return (
    <div className="mt-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
      <div className="flex justify-end mb-6">
        {handleEdit && (
          <button
            className="text-blue-500 hover:text-blue-700"
            onClick={() => handleEdit(item)}
          >
            <FontAwesomeIcon icon={faEdit} className="mr-2" />
            Edit
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-3 grid-cols-1 gap-2 md:mb-6">
        {fields
          .filter((field) => field.type !== "file")
          .map((field, index) => {
            const fieldValue = getNestedObjectValue(item, field.value);
            return (
              <div className="flex flex-col md:my-2" key={index}>
                <label className="text-gray-400 md:font-medium font-[10px] md:my-2 my-1">
                  {field.label}
                </label>
                {field.type === "boolean" ? (
                  <p className="text-deepblue md:font-medium font:">
                    {fieldValue ? (
                      <FontAwesomeIcon
                        icon={faCheck}
                        className="text-green-500"
                      />
                    ) : (
                      <FontAwesomeIcon
                        icon={faTimes}
                        className="text-red-500"
                      />
                    )}
                  </p>
                ) : field.type === "array" ? (
                  <p className="text-deepblue md:font-medium font-xs">
                    {Array.isArray(fieldValue)
                      ? fieldValue.join(", ") // Join the array values with commas
                      : "N/A"}
                  </p>
                ) : (
                  <p className="text-deepblue md:font-medium font-[10px]">
                    {fieldValue || "N/A"}
                  </p>
                )}
              </div>
            );
          })}
      </div>

      <div className="grid md:grid-cols-3 grid-cols-1 gap-2 mt-6">
        {fields
          .filter((field) => field.type === "file")
          .map((field, index) => {
            const fileUrl = getNestedObjectValue(item, field.value);
            return (
              fileUrl?.length > 0 && (
                <div className="flex flex-col my-2" key={index}>
                  <label className="text-gray-400 md:font-medium font-sm my-2">
                    {field.label}
                  </label>
                  <img
                    src={fileUrl}
                    alt={field.label}
                    className="w-full md:h-[250px] h-[250px] mb-2"
                  />
                  <button
                    onClick={() => handleDownload(fileUrl, field.label)}
                    className="text-blue-500 hover:text-blue-700 flex items-center"
                  >
                    <FontAwesomeIcon icon={faDownload} className="mr-2" />
                    Download
                  </button>
                </div>
              )
            );
          })}
      </div>
    </div>
  );
};

export default View;
