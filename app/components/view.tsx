"use client";
import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faDownload,
  faCheck,
  faTimes,
  faEye,
} from "@fortawesome/free-solid-svg-icons";

interface Field {
  label: string;
  value: string; // Should match the field name in `item`, e.g., "basic.name"
  type?: "text" | "number" | "file" | "select" | "boolean" | "array" | "link" | "semester";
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

  // Function to open the PDF in a new window
  const openPDF = (url: string) => {
    const pdfWindow = window.open(url, "_blank");
    if (!pdfWindow) {
      console.error("Failed to open PDF in a new window.");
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
            <p className="text-deepblue md:font-medium">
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
              {Array.isArray(fieldValue) ? fieldValue.join(", ") : "N/A"}
            </p>
          ) : field.type === "link" ? (
            <a
              href={fieldValue}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 underline hover:text-blue-700"
            >
              {fieldValue || "Open Link"}
            </a>
          ) : field.type === "semester" ? (
            <div className="text-deepblue md:font-medium">
              {Object.keys(item)
                .filter((key) => key.startsWith("semester"))
                .map((semesterKey, semesterIndex) => (
                  <p key={semesterIndex} className="font-xs my-1">
                    <span className="font-semibold">Semester {semesterIndex + 1}: </span>
                    {item[semesterKey] || "N/A"}
                  </p>
                ))}
            </div>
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
                  {/* Check if file is a PDF */}
                  {fileUrl.endsWith(".pdf") ? (
                    <div className="flex flex-col items-center">
                      {/* Dummy Image */}
                      <img
                        src="\dummy.png" // Replace with actual dummy image path
                        alt="Dummy PDF Thumbnail"
                        className="h-auto md:w-[100px] w-[100px] mb-2"
                      />
                      {/* View PDF and Download buttons */}
                      <div className="flex space-x-4 mt-2">
                        <button
                          onClick={() => openPDF(fileUrl)}
                          className="text-blue-500 hover:text-blue-700 flex items-center"
                        >
                          <FontAwesomeIcon icon={faEye} className="mr-2" />
                          View PDF
                        </button>
                        <button
                          onClick={() => handleDownload(fileUrl, field.label)}
                          className="text-blue-500 hover:text-blue-700 flex items-center"
                        >
                          <FontAwesomeIcon icon={faDownload} className="mr-2" />
                          Download
                        </button>
                      </div>
                    </div>
                  ) : (
                    <><img
                        src={fileUrl}
                        alt={field.label}
                        className="w-[200px] md:h-auto h-auto mb-2" /><div className="flex space-x-4 mt-2">
                          <button
                            onClick={() => openPDF(fileUrl)}
                            className="text-blue-500 hover:text-blue-700 flex items-center"
                          >
                            <FontAwesomeIcon icon={faEye} className="mr-2" />
                            View PDF
                          </button>
                          <button
                            onClick={() => handleDownload(fileUrl, field.label)}
                            className="text-blue-500 hover:text-blue-700 flex items-center"
                          >
                            <FontAwesomeIcon icon={faDownload} className="mr-2" />
                            Download
                          </button>
                        </div></>
                  )}
                </div>
              )
            );
          })}
      </div>
    </div>
  );
};

export default View;
