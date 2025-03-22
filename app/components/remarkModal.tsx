import React, { useState, useEffect } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { formatDateTime } from "../utils/helperFunc";

interface RemarkModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (remarks: string[], remarkUpdatedAt: string[]) => void;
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

  // State for the remarks list and corresponding dates
  const [remarks, setRemarks] = useState<string[]>(initialValues);
  const [remarkUpdatedAt, setRemarkUpdatedAt] = useState<string[]>(initialDates);
  // Separate state for the new remark when the list is empty
  const [remark, setRemark] = useState("");

  // Refresh state when modal opens
  useEffect(() => {
    setRemarks(initialValues);
    setRemarkUpdatedAt(initialDates);
  }, [initialValues, initialDates, show]);

  const handleEdit = (index: number, newValue: string) => {
    setRemarks((prev) => {
      const updated = [...prev];
      updated[index] = newValue;
      return updated;
    });
  };

  const handleDelete = (index: number) => {
    setRemarks((prev) => prev.filter((_, i) => i !== index));
    setRemarkUpdatedAt((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddAnother = () => {
    setRemarks((prev) => [...prev, ""]);
    const now = new Date();
    // Convert to IST by adding 5.5 hours
    const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    setRemarkUpdatedAt((prev) => [...prev, istDate.toISOString()]);
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-lg font-semibold text-center mb-4">Remark</h2>
        <Formik
          initialValues={{ name: "" }}
          validationSchema={Yup.object({
            name: Yup.string().required("Remark is required"),
          })}
          onSubmit={(values, { resetForm }) => {
            if (!values.name.trim()) return;
            // When Formik submits, we add the new remark to the list.
            const newRemark = values.name.trim();
            const now = new Date();
            const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
            const newDateStr = istDate.toISOString();

            // Compute new arrays
            const newRemarks = [...remarks, newRemark];
            const newRemarkDates = [...remarkUpdatedAt, newDateStr];

            setRemarks(newRemarks);
            setRemarkUpdatedAt(newRemarkDates);
            resetForm();
            // Call onSave with reversed arrays so the latest remark is first
            onSave([...newRemarks].reverse(), [...newRemarkDates].reverse());
          }}
        >
          {({ errors, touched }) => (
            <Form>
              {remarks.length > 0 ? (
                <ul className="mb-4">
                  {remarks.map((rem, index) => (
                    <li
                      key={index}
                      className="flex items-center justify-between border-b py-2"
                    >
                      <div className="flex flex-col flex-grow">
                        <input
                          type="text"
                          value={rem}
                          onChange={(e) => handleEdit(index, e.target.value)}
                          className="border border-gray-300 rounded-lg px-2 py-1 focus:ring focus:ring-deepblue focus:outline-none"
                        />
                        <span className="text-xs text-gray-500 ml-2">
                          {remarkUpdatedAt[index]
                            ? formatDateTime(remarkUpdatedAt[index])
                            : ""}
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
                // If no remarks exist, show a plain input field bound to the 'remark' state.
                <div className="flex flex-col mb-4">
                  <label className="text-sm font-semibold text-deepblue">
                    Remark
                  </label>
                  <input
                    type="text"
                    value={remark}
                    onChange={(e) => setRemark(e.target.value)}
                    placeholder="Remark"
                    className="border border-gray-300 rounded-lg px-4 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col space-y-2">
                {remarks.length > 0 && (
                  <button
                    type="button"
                    className="underline text-blue-600 text-sm"
                    onClick={handleAddAnother}
                  >
                    + Add Another Remark
                  </button>
                )}
              </div>

              <div className="flex justify-between mt-4">
                <button
                  type="button"
                  className="bg-indigo-900 text-white py-2 px-4 rounded-lg"
                  onClick={() => {
                    // If no remarks exist and the separate input has a value, add it first
                    let finalRemarks = remarks;
                    let finalDates = remarkUpdatedAt;
                    if (remarks.length === 0 && remark.trim() !== "") {
                      const now = new Date();
                      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
                      finalRemarks = [remark.trim()];
                      finalDates = [istDate.toISOString()];
                    }
                    // Save with reversed arrays so that latest is first
                    onSave([...finalRemarks].reverse(), [...finalDates].reverse());
                  }}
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
            </Form>
          )}
        </Formik>
      </div>
    </div>
  );
};

export default RemarkModal;
