// components/SubtaskManager.tsx
"use client";

import React, { useState } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faUpload,
  faFilePdf,
  faImage,
  faCalendarAlt,
  faPlus,
  faTrashCan,
  faCheckCircle,
  faCircle,
  faListCheck,
} from "@fortawesome/free-solid-svg-icons";
import apiClient from "../utils/apiClient"; // adjust path

interface Subtask {
  _id?: string;
  title: string;
  description?: string;
  deadline?: string | null;
  attachment?: string | null;
  isCompleted: boolean;
  completedAt?: string | null;
  order?: number;
}

interface SubtaskManagerProps {
  taskId: string;
  taskName: string;
  subtasks: Subtask[];
  onUpdate: (updatedSubtasks: Subtask[]) => void;
  onClose: () => void;
  readOnly?: boolean;
}

const SubtaskManager: React.FC<SubtaskManagerProps> = ({
  taskId,
  taskName,
  subtasks,
  onUpdate,
  onClose,
  readOnly = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const progress = subtasks.length
    ? Math.round((subtasks.filter((s) => s.isCompleted).length / subtasks.length) * 100)
    : 0;

  const handleToggleComplete = async (index: number) => {
    if (readOnly || loading) return;
    setLoading(true);

    const updated = [...subtasks];
    updated[index] = {
      ...updated[index],
      isCompleted: !updated[index].isCompleted,
      completedAt: !updated[index].isCompleted ? new Date().toISOString() : null,
    };

    try {
      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });
      onUpdate(updated);
    } catch (err) {
      console.error(err);
      alert("Failed to update subtask.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubtask = async (index: number) => {
    if (readOnly || loading) return;
    if (!window.confirm("Delete this subtask?")) return;

    setLoading(true);
    const updated = subtasks.filter((_, i) => i !== index);

    try {
      await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });
      onUpdate(updated);
    } catch (err) {
      console.error(err);
      alert("Failed to delete subtask.");
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File, setFieldValue: any) => {
    if (!file) return;
    setLoading(true);

    const folder = file.type.startsWith("image/") ? "images" : "files";

    try {
      const signRes = await fetch("/api/auth/sign_s3", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type,
          folderName: folder,
        }),
      });

      if (!signRes.ok) throw new Error("Failed to get signed URL");

      const { uploadURL, fileURL } = await signRes.json();

      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      setFieldValue("attachment", fileURL);
      setPreviewUrl(fileURL);
    } catch (err) {
      console.error(err);
      alert("File upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent, setFieldValue: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleFile(e.dataTransfer.files[0], setFieldValue);
    }
  };

  const isImage = (url: string) => /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(url);
  const isPdf = (url: string) => /\.pdf$/i.test(url);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden" // same as Create Task modal
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header - identical to Create Task modal */}
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-blue-50">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                Subtasks for: {taskName}
              </h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-800 transition-colors"
              >
                <FontAwesomeIcon icon={faTimes} className="text-xl" />
              </button>
            </div>
          </div>

          {/* Progress Bar - compact */}
          <div className="px-6 pt-4 pb-2">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700 flex items-center gap-2">
                <FontAwesomeIcon icon={faListCheck} className="text-indigo-600" />
                Progress
              </span>
              <span className="font-bold text-indigo-600">{progress}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
                className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
              />
            </div>
          </div>

          {/* Existing Subtasks - scrollable if many */}
          <div className="px-6 pb-4 max-h-[35vh] overflow-y-auto border-b border-gray-100">
            <AnimatePresence>
              {subtasks.length === 0 ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-6 text-gray-500 italic"
                >
                  No subtasks yet. Create one below.
                </motion.p>
              ) : (
                subtasks.map((subtask, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200 hover:border-indigo-300 transition-all group mb-3"
                  >
                    <button
                      disabled={readOnly || loading}
                      onClick={() => handleToggleComplete(index)}
                      className="mt-1 text-2xl focus:outline-none transition-transform hover:scale-110"
                    >
                      <FontAwesomeIcon
                        icon={subtask.isCompleted ? faCheckCircle : faCircle}
                        className={
                          subtask.isCompleted
                            ? "text-green-500"
                            : "text-gray-300 group-hover:text-indigo-400"
                        }
                      />
                    </button>

                    <div className="flex-1">
                      <p className={`font-medium ${subtask.isCompleted ? "line-through text-gray-500" : "text-gray-800"}`}>
                        {subtask.title}
                      </p>
                      {subtask.description && (
                        <p className="text-sm text-gray-600 mt-1">{subtask.description}</p>
                      )}
                      {subtask.deadline && (
                        <p className="text-xs text-gray-500 mt-1">
                          Deadline: {new Date(subtask.deadline).toLocaleDateString()}
                        </p>
                      )}
                      {subtask.attachment && (
                        <a
                          href={subtask.attachment}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-indigo-600 hover:underline mt-1 block"
                        >
                          View Attachment
                        </a>
                      )}
                    </div>

                    {!readOnly && (
                      <button
                        onClick={() => handleDeleteSubtask(index)}
                        className="text-red-400 hover:text-red-600 opacity-70 hover:opacity-100 transition-opacity p-2"
                        disabled={loading}
                      >
                        <FontAwesomeIcon icon={faTrashCan} />
                      </button>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Add Subtask Form - matches Create Task modal layout exactly */}
          <Formik
            initialValues={{
              title: "",
              description: "",
              deadline: "",
              attachment: "",
            }}
            validationSchema={Yup.object({
              title: Yup.string().required("Subtask title is required"),
              description: Yup.string().max(500),
              deadline: Yup.date().nullable(),
            })}
            onSubmit={async (values, { resetForm }) => {
              setLoading(true);
              const newSubtask: Subtask = {
                title: values.title.trim(),
                description: values.description?.trim(),
                deadline: values.deadline ? values.deadline : null,
                attachment: values.attachment || null,
                isCompleted: false,
                completedAt: null,
                order: subtasks.length,
              };

              const updated = [...subtasks, newSubtask];

              try {
                await apiClient.put(`/api/tasks?id=${taskId}`, { subtasks: updated });
                onUpdate(updated);
                resetForm();
                setPreviewUrl("");
              } catch (err) {
                console.error(err);
                alert("Failed to add subtask.");
              } finally {
                setLoading(false);
              }
            }}
          >
            {({ setFieldValue, values, isSubmitting }) => (
              <Form className="p-6 space-y-5">
                {/* Title + Description side-by-side (like your first image) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Subtask Title <span className="text-red-500">*</span>
                    </label>
                    <Field
                      name="title"
                      placeholder="e.g. Design homepage banner"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all shadow-sm"
                    />
                    <ErrorMessage name="title" component="div" className="mt-1 text-sm text-red-600" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Description
                    </label>
                    <Field
                      as="textarea"
                      name="description"
                      rows={3}
                      placeholder="Details or notes for this subtask..."
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all shadow-sm resize-none"
                    />
                  </div>
                </div>

                {/* Deadline + Attachment */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-2">
                      <FontAwesomeIcon icon={faCalendarAlt} className="text-indigo-600" />
                      Deadline
                    </label>
                    <Field
                      type="date"
                      name="deadline"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Attachment (optional)
                    </label>
                    <div
                      className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                        dragActive
                          ? "border-indigo-500 bg-indigo-50/60"
                          : "border-gray-200 hover:border-indigo-400 bg-gray-50"
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={(e) => handleDrop(e, setFieldValue)}
                    >
                      <input
                        id="subtask-file-upload"
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0], setFieldValue)}
                      />

                      {previewUrl ? (
                        <div className="flex flex-col items-center gap-2">
                          {isImage(previewUrl) ? (
                            <img src={previewUrl} alt="preview" className="max-h-20 rounded shadow-sm" />
                          ) : isPdf(previewUrl) ? (
                            <FontAwesomeIcon icon={faFilePdf} className="text-red-500 text-4xl" />
                          ) : (
                            <FontAwesomeIcon icon={faImage} className="text-gray-400 text-4xl" />
                          )}
                          <div className="flex gap-4 text-sm">
                            <label
                              htmlFor="subtask-file-upload"
                              className="text-indigo-600 hover:text-indigo-800 cursor-pointer font-medium"
                            >
                              Change
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewUrl("");
                                setFieldValue("attachment", "");
                              }}
                              className="text-red-600 hover:text-red-800"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <FontAwesomeIcon icon={faUpload} className="text-indigo-500 text-3xl mb-2" />
                          <p className="text-gray-600">
                            <span className="font-medium text-indigo-600">Click to upload</span> or drag & drop
                          </p>
                          <p className="text-xs text-gray-500 mt-1">PNG, JPG, PDF</p>
                        </>
                      )}
                    </div>
                    <Field type="hidden" name="attachment" />
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex justify-end gap-4 pt-5 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-2.5 text-gray-700 font-medium rounded-xl border border-gray-300 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || loading}
                    className={`px-6 py-2.5 font-medium rounded-xl text-white min-w-[140px] transition-all flex items-center justify-center gap-2 ${
                      isSubmitting || loading
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-gradient-to-r from-indigo-800 to-deepblue shadow-md"
                    }`}
                  >
                    Add Subtask
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SubtaskManager;