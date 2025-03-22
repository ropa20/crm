import React, { useState, useEffect } from "react";
import { formatDateTime } from "../utils/helperFunc";

interface RemarkModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (remarks: string[], remarkUpdatedAt?: string[]) => void;
  initialValues?: string[];
  initialDates?: string[];
}

const RemarkModal: React.FC<RemarkModalProps> = ({
  show,
  onClose,
  onSave,
  initialValues = [],
  initialDates = [],
}) => {
  if (!show) return null;

  const [remarks, setRemarks] = useState<string[]>([]);
  const [remarkUpdatedAt, setRemarkUpdatedAt] = useState<string[]>([]);

  useEffect(() => {
    const sanitizedRemarks = initialValues?.filter(Boolean) || [];
    const sanitizedDates = initialDates && initialDates.length === sanitizedRemarks.length
      ? initialDates
      : sanitizedRemarks.map(() => "");
    setRemarks(sanitizedRemarks);
    setRemarkUpdatedAt(sanitizedDates);
  }, [initialValues, initialDates, show]);

  const getISTTimestamp = () => {
    const now = new Date();
    return new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString();
  };

  const handleEdit = (index: number, newValue: string) => {
    setRemarks((prev) => {
      const updated = [...prev];
      updated[index] = newValue;
      return updated;
    });
    setRemarkUpdatedAt((prev) => {
      const updatedDates = [...prev];
      if (updatedDates[index] !== undefined) {
        updatedDates[index] = getISTTimestamp();
      }
      return updatedDates;
    });
  };

  const handleDelete = (index: number) => {
    setRemarks((prev) => prev.filter((_, i) => i !== index));
    setRemarkUpdatedAt((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddAnother = () => {
    setRemarks((prev) => ["", ...prev]);
    setRemarkUpdatedAt((prev) => initialDates ? [getISTTimestamp(), ...prev] : [...prev]);
  };

  const handleSave = () => {
    onSave([...remarks], initialDates ? [...remarkUpdatedAt] : undefined);
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center overflow-y-auto h-screen">
      <div className="bg-white rounded-lg p-6 w-96 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-center mb-4">Remark</h2>
        {remarks.length > 0 ? (
          <ul className="mb-4">
            {remarks.map((rem, index) => (
              <li key={index} className="flex items-center justify-between border-b py-2">
                <div className="flex flex-col flex-grow">
                  <input
                    type="text"
                    value={rem}
                    onChange={(e) => handleEdit(index, e.target.value)}
                    className="border border-gray-300 rounded-lg px-2 py-1 focus:ring focus:ring-blue-400 focus:outline-none"
                  />
                  <span className="text-xs text-gray-500">
                    {remarkUpdatedAt[index] ? formatDateTime(remarkUpdatedAt[index]) : ""}
                  </span>
                </div>
                <button
                  type="button"
                  className="text-red-500 ml-2"
                  onClick={() => handleDelete(index)}
                >
                  ❌
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-gray-500">No remarks available.</p>
        )}

        <button
          type="button"
          className="underline text-blue-600 text-sm mb-4"
          onClick={handleAddAnother}
        >
          + Add Another Remark
        </button>

        <div className="flex justify-between mt-4">
          <button
            type="button"
            className="bg-indigo-900 text-white py-2 px-4 rounded-lg"
            onClick={handleSave}
          >
            Save
          </button>
          <button
            type="button"
            className="bg-gray-200 text-gray-700 py-2 px-4 rounded-lg"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default RemarkModal;
