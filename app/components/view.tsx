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
  value: string;
  type?: "text" | "number" | "file" | "select" | "boolean" | "array" | "link" | "semester" | "invoice" | "lor" | "lom" | "sop"| "textarea"| "dateTime"| "dateArray"| "objArray" ;
}

interface ViewProps {
  item: Record<string, any>;
  fields: Field[];
  handleEdit?: (item: any) => void;
  multiple?: string;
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

const View: React.FC<ViewProps> = ({ item, fields, handleEdit, multiple }) => {
 
  const handleDownload = async (fileUrl: string, filename: string) => {
    try {
      const proxyUrl = `/api/download?url=${encodeURIComponent(fileUrl)}&filename=${encodeURIComponent(filename)}`;
      const response = await fetch(proxyUrl);
  
      if (!response.ok) throw new Error("Failed to download");
  
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
    }
  };  

  // Function to open the PDF in a new window
  const openPDF = (url: string) => {
    const pdfWindow = window.open(url, "_blank");
    if (!pdfWindow) {
      console.error("Failed to open PDF in a new window.");
    }
  };
  const isValidDate = (dateString: string): boolean => {
    // Strict check: Only allow valid ISO/standard date formats
    const date = new Date(dateString);
    return !isNaN(date?.getTime()) && dateString?.trim() !== "" && dateString?.includes("-");
  };
  
  const formatDateTime = (dateTime: string) => {
    if (!isValidDate(dateTime)) {
      return dateTime; // Return original string if it's NOT a valid date
    }  
    const date = new Date(dateTime);
    const options: Intl.DateTimeFormatOptions = {
      weekday: "short",  // e.g., "Fri"
      day: "numeric",    // e.g., "15"
      month: "short",    // e.g., "Jan"
      year: "numeric",   // e.g., "2025"
      hour: "2-digit",   // e.g., "11"
      minute: "2-digit", // e.g., "36"
      hour12: true,      // e.g., "AM"
      timeZone: "UTC"    // Prevent timezone conversion
    };
  
    return date.toLocaleString("en-IN", options);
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
          .filter(
            (field) =>
              field.type !== "file" &&
              field.type !== "lom" &&
              field.type !== "sop" &&
              field.type !== "lor" &&
              field.type !== "invoice"
          )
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
                      <FontAwesomeIcon icon={faCheck} className="text-green-500" />
                    ) : (
                      <FontAwesomeIcon icon={faTimes} className="text-red-500" />
                    )}
                  </p>
                ) : field.type === "array" ? (
                  <p className="text-deepblue md:font-medium font-xs">
                    {Array.isArray(fieldValue) ? fieldValue.join(", ") : "N/A"}
                  </p>
                ) : field.type === "objArray" ? (
                  <div className="text-deepblue md:font-medium space-y-2">
                    {Array.isArray(fieldValue) && fieldValue.length > 0 ? (
                      fieldValue.map((reminder, idx) => (
                        <div
                          key={idx}
                          className="p-3 border border-gray-300 rounded-lg shadow-sm bg-gray-50"
                        >
                          <p className="font-semibold">🔔 Reminder {idx + 1}</p>
                          <p>
                            <span className="font-semibold">Message:</span>{" "}
                            {reminder.message || "N/A"}
                          </p>
                          <p>
                            <span className="font-semibold">Time:</span>{" "}
                            🕒 {reminder.time ? reminder.time.replace("T", ", ") : "N/A"}
                          </p>
                          {/* <p>
                            <span className="font-semibold">Employee ID:</span>{" "}
                            {reminder.employeeId || "N/A"}
                          </p> */}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500">No reminders available.</p>
                    )}
                  </div>
                ) : field.type === "link" ? (
                  <a
                    href={fieldValue}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline hover:text-blue-700"
                  >
                    {fieldValue || "Open Link"}
                  </a>
                ) : field.type === "dateTime" ? (
                  <p className="text-deepblue md:font-medium">
                    {fieldValue ? formatDateTime(fieldValue) : "N/A"}
                  </p>
                ) : field.type === "dateArray" ? (
                  <div className="text-deepblue md:font-medium">
                    {Array.isArray(fieldValue) && fieldValue.length > 0 ? (
                      (() => {
                        const reversedRemarks = [...fieldValue].reverse();
                        const remarkUpdatedAtArr = getNestedObjectValue(
                          item,
                          "remarkUpdatedAt"
                        );
                        const reversedRemarkUpdatedAt = Array.isArray(remarkUpdatedAtArr)
                          ? [...remarkUpdatedAtArr].reverse()
                          : [];
                        return reversedRemarks.map((remark, idx) => {
                          const remarkUpdatedDate =
                            reversedRemarkUpdatedAt.length > idx
                              ? formatDateTime(reversedRemarkUpdatedAt[idx])
                              : "";
                          return (
                            <p key={idx}>
                              <span className="font-bold">{idx + 1}.</span>{" "}
                              {formatDateTime(remark)}
                              <span className="ml-2 text-gray-500">
                                {field.value === "remark" && remarkUpdatedDate}
                              </span>
                            </p>
                          );
                        });
                      })()
                    ) : null}
                  </div>
                ) : field.type === "semester" ? (
                  <div className="text-deepblue md:font-medium">
                    {item &&
                      Object.keys(item)
                        .filter((key) => key.startsWith("semester"))
                        .map((semesterKey, semesterIndex) => (
                          <p key={semesterIndex} className="font-xs my-1">
                            <span className="font-semibold">
                              Semester {semesterIndex + 1}:
                            </span>{" "}
                            {item[semesterKey] || "N/A"}
                          </p>
                        ))}
                  </div>
                ) : field.type === "textarea" ? (
                  <p className="text-deepblue md:font-medium font-xs whitespace-pre-wrap max-h-60 border border-gray-300 rounded-lg p-4">
                    {fieldValue || "N/A"}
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
        {/* General file fields */}
        {fields
          .filter((field) => field.type === "file") // Filter for file type fields
          .map((field, index) => {
            const fileUrl = getNestedObjectValue(item, field.value);
            return (
              fileUrl?.length > 0 && (
                <div className="flex flex-col my-2" key={index}>
                  <label className="text-gray-400 md:font-medium font-sm my-2">
                    {field.label}
                  </label>
                  {fileUrl.endsWith(".pdf") ? (
                    <div className="flex flex-col items-center">
                      <img
                        src="\dummy.png" // Replace with actual dummy image path
                        alt="Dummy PDF Thumbnail"
                        className="h-auto md:w-[100px] w-[100px] mb-2"
                      />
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
                    <>
                      <img
                        src={fileUrl}
                        alt={field.label}
                        className="w-[200px] md:h-auto h-auto mb-2"
                      />
                      <div className="flex space-x-4 mt-2">
                        <button
                          onClick={() => openPDF(fileUrl)}
                          className="text-blue-500 hover:text-blue-700 flex items-center"
                        >
                          <FontAwesomeIcon icon={faEye} className="mr-2" />
                          View File
                        </button>
                        <button
                          onClick={() => handleDownload(fileUrl, field.label)}
                          className="text-blue-500 hover:text-blue-700 flex items-center"
                        >
                          <FontAwesomeIcon icon={faDownload} className="mr-2" />
                          Download
                        </button>
                      </div>
                    </>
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

