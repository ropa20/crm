"use client";

import React, { useEffect, useState } from "react";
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
  faExclamationTriangle,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
import SearchableSelect from "./searchableSelect";
import apiClient from "../utils/apiClient";

interface Subtask {
  text: string;
  completed: boolean;
  priority: "HIGH" | "MEDIUM" | "LOW";
}

interface EmployeeOption {
  label: string;
  value: string;
}

interface TaskModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (
    name: string,
    desc?: string,
    priority?: string,
    imageUrl?: string,           // kept for backward compatibility (first attachment)
    deadline?: string,
    subtasks?: Subtask[],
    assignedTo?: { id: string; name: string },
    attachments?: string[]       // ← new: all attachments
  ) => void;
  name: string;
  defaultValue?: string;
  defaultDesc?: string;
  defaultPriority?: "HIGH" | "MEDIUM" | "LOW";
  defaultImg?: string;
  defaultAttachments?: string[];
  defaultDeadline?: string;
  defaultSubtasks?: Subtask[];
  defaultAssignedTo?: { id: string; name: string };
}

const TaskModal: React.FC<TaskModalProps> = ({
  show,
  onClose,
  onSave,
  name,
  defaultValue = "",
  defaultDesc = "",
  defaultPriority = "MEDIUM",
  defaultImg = "",
  defaultAttachments = [],
  defaultDeadline = "",
  defaultSubtasks = [],
  defaultAssignedTo,
}) => {
  const [loadingUpload, setLoadingUpload] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>(
    defaultImg ? [defaultImg] : []
  );
  const [dragActive, setDragActive] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  const formikRef = React.useRef<any>(null);

  useEffect(() => {
    if (show) {
      fetchEmployees();
    }
  }, [show]);

  const fetchEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const resp = await apiClient.get<any[]>("/api/employees");
      const list = (resp.data || []).map((e: any) => ({
        label: e.basicField?.name || e.basicField?.email || "Unknown",
        value: e._id,
      }));
      setEmployees(list.filter(Boolean));
    } catch (err) {
      console.error("Failed to load employees:", err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    if (show) {
      formikRef.current?.resetForm({
        values: {
          name: defaultValue,
          desc: defaultDesc,
          priority: defaultPriority,
          attachments: defaultImg ? [defaultImg] : [],
          deadline: defaultDeadline || "",
          subtasks: defaultSubtasks,
          newSubtaskText: "",
          assignedTo: defaultAssignedTo?.id || "",
        },
      });
      setPreviewUrls(defaultImg ? [defaultImg] : []);
    }
  }, [show, defaultValue, defaultDesc, defaultPriority, defaultImg, defaultAttachments, defaultDeadline, defaultSubtasks, defaultAssignedTo, ]);

  if (!show) return null;

  const isImage = (url: string) => /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(url);
  const isPdf = (url: string) => /\.pdf$/i.test(url);

  const handleFiles = async (files: FileList, setFieldValue: any, currentAttachments: string[] = []) => {
    if (!files.length) return;

    setLoadingUpload(true);

    const uploadedUrls: string[] = [];

    try {
      for (const file of Array.from(files)) {
        const folder = file.type.startsWith("image/") ? "images" : "files";

        const signRes = await fetch("/api/auth/sign_s3", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            fileType: file.type,
            folderName: folder,
          }),
        });

        if (!signRes.ok) throw new Error(`Failed to get signed URL for ${file.name}`);

        const { uploadURL, fileURL } = await signRes.json();

        await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });

        uploadedUrls.push(fileURL);
      }

      const newAttachments = [...currentAttachments, ...uploadedUrls];
      setFieldValue("attachments", newAttachments);
      setPreviewUrls(newAttachments);
    } catch (err) {
      console.error("Upload error:", err);
      alert("One or more files failed to upload.");
    } finally {
      setLoadingUpload(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent, setFieldValue: any, values: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      handleFiles(e.dataTransfer.files, setFieldValue, values.attachments);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="bg-white rounded-2xl shadow-xl max-w-4xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-3.5 border-b border-deepblue bg-indigo-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-deepblue">
                  {defaultValue ? `Edit ${name}` : `Create New ${name}`}
                </h2>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <FontAwesomeIcon icon={faTimes} className="text-xl" />
                </button>
              </div>
            </div>

            <Formik
              innerRef={formikRef}
              initialValues={{
                name: defaultValue,
                desc: defaultDesc,
                priority: defaultPriority,
                attachments: defaultImg ? [defaultImg] : [],
                deadline: defaultDeadline || "",
                subtasks: defaultSubtasks,
                newSubtaskText: "",
                assignedTo: defaultAssignedTo?.id || "",
              }}
              validationSchema={Yup.object({
                name: Yup.string().required(`${name} title is required`),
                desc: Yup.string().max(500),
                priority: Yup.string().oneOf(["HIGH", "MEDIUM", "LOW"]),
                deadline: Yup.date().required("Due date is required").nullable(),
                attachments: Yup.array().of(Yup.string().url()),
                assignedTo: Yup.string().nullable(),
              })}
              onSubmit={(values) => {
                const selectedEmp = employees.find((emp) => emp.value === values.assignedTo);

                onSave(
                  values.name.trim(),
                  values.desc?.trim() || undefined,
                  values.priority,
                  values.attachments?.[0],           // ← for backward compatibility
                  values.deadline || undefined,
                  values.subtasks.length > 0 ? values.subtasks : undefined,
                  selectedEmp ? { id: selectedEmp.value, name: selectedEmp.label } : undefined,
                  values.attachments?.length ? values.attachments : undefined   // ← main new field
                );
                onClose();
              }}
            >
              {({ values, setFieldValue, isSubmitting }) => (
                <Form className="p-5 space-y-5">
                  {/* Title + Description */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-bold text-black mb-1">
                        {name} Title <span className="text-red-500">*</span>
                      </label>
                      <Field
                        name="name"
                        placeholder={`e.g., Design Q4 Landing Page`}
                        className="w-full px-4 py-2.5 border border-deepblue rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 outline-none transition-all shadow-sm"
                      />
                      <ErrorMessage name="name" component="div" className="mt-1 text-sm text-red-600" />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-black mb-1">
                        Description
                      </label>
                      <Field
                        as="textarea"
                        name="desc"
                        rows={3}
                        placeholder="Add details, notes, or requirements..."
                        className="w-full px-4 py-2.5 border border-deepblue rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 outline-none transition-all shadow-sm resize-none"
                      />
                      <ErrorMessage name="desc" component="div" className="mt-1 text-sm text-red-600" />
                    </div>
                  </div>

                  {/* Assigned To + Priority */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-bold text-black mb-1 flex items-center gap-2">
                        <FontAwesomeIcon icon={faUserTie} className="text-blue-600" />
                        Assigned To
                      </label>
                      {loadingEmployees ? (
                        <div className="text-sm text-gray-500">Loading...</div>
                      ) : (
                        <SearchableSelect
                          options={employees}
                          value={values.assignedTo}
                          onChange={(val: any) => setFieldValue("assignedTo", val)}
                          placeholder="Select employee..."
                          //@ts-ignore
                          isClearable
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-black mb-1 flex items-center gap-2">
                        <FontAwesomeIcon icon={faExclamationTriangle} className="text-amber-600" />
                        Priority
                      </label>
                      <div className="flex flex-nowrap items-center gap-2">
                        {[
                          { value: "HIGH", label: "High", color: "bg-red-100 hover:bg-red-200 text-red-700 border-red-300" },
                          { value: "MEDIUM", label: "Medium", color: "bg-amber-100 hover:bg-amber-200 text-amber-700 border-amber-300" },
                          { value: "LOW", label: "Low", color: "bg-emerald-100 hover:bg-emerald-200 text-emerald-700 border-emerald-300" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setFieldValue("priority", opt.value)}
                            className={`px-4 py-1.5 text-sm font-medium rounded-full border transition-all flex-shrink-0 ${
                              values.priority === opt.value
                                ? `${opt.color} ring-2 ring-offset-2 ring-offset-white ring-${opt.color.split("-")[0]}-400/50 shadow-sm`
                                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Due Date + Attachments */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Due Date – NOW REQUIRED */}
                    <div>
                      <label className="block text-sm font-bold text-black mb-1 flex items-center gap-2">
                        <FontAwesomeIcon icon={faCalendarAlt} className="text-indigo-600" />
                        Due Date <span className="text-red-500">*</span>
                      </label>
                      <Field
                        type="date"
                        name="deadline"
                        className="w-full px-4 py-2.5 border border-deepblue rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 outline-none shadow-sm"
                      />
                      <ErrorMessage name="deadline" component="div" className="mt-1 text-sm text-red-600" />
                    </div>

                    {/* Attachment */}
                    <div>
                      <label className="block text-sm font-bold text-black mb-1">
                        Attachments
                      </label>
                      <div
                        className={`border-2 border-dashed rounded-xl p-3 text-center transition-all min-h-[80px] flex flex-col items-center justify-center cursor-pointer ${
                          dragActive
                            ? "border-indigo-500 bg-indigo-50/70"
                            : "border-deepblue hover:border-indigo-400 bg-gray-50/70"
                        }`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={(e) => handleDrop(e, setFieldValue, values)}
                        onClick={() => document.getElementById("file-upload")?.click()}
                      >
                        <input
                          id="file-upload"
                          type="file"
                          multiple
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => e.target.files && handleFiles(e.target.files, setFieldValue, values.attachments)}
                        />

                        {previewUrls.length > 0 ? (
                          <div className="flex flex-wrap gap-2 justify-center w-full">
                            {previewUrls.map((url, i) => (
                              <div key={i} className="relative group">
                                {isImage(url) ? (
                                  <img
                                    src={url}
                                    alt="preview"
                                    className="h-14 w-14 object-cover rounded border shadow-sm"
                                  />
                                ) : isPdf(url) ? (
                                  <div className="h-14 w-14 flex items-center justify-center border rounded bg-red-50 shadow-sm">
                                    <FontAwesomeIcon icon={faFilePdf} className="text-red-500 text-xl" />
                                  </div>
                                ) : (
                                  <div className="h-14 w-14 flex items-center justify-center border rounded bg-gray-50 shadow-sm">
                                    <FontAwesomeIcon icon={faImage} className="text-gray-400 text-xl" />
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = previewUrls.filter((_, idx) => idx !== i);
                                    setPreviewUrls(updated);
                                    setFieldValue("attachments", updated);
                                  }}
                                  className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity shadow"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-gray-500 text-xs">
                            <FontAwesomeIcon icon={faUpload} className="text-indigo-500 mr-1.5" />
                            Drop files or <span className="text-indigo-600 font-medium">browse</span>
                          </div>
                        )}

                        {loadingUpload && (
                          <div className="text-indigo-600 text-xs mt-2 animate-pulse">
                            Uploading...
                          </div>
                        )}
                      </div>
                      <Field type="hidden" name="attachments" />
                    </div>
                  </div>

                  {/* Subtasks – remains unchanged */}
                  <div className="space-y-3">
                    <label className="block text-sm font-bold text-black">Subtasks</label>

                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {values.subtasks?.map((subtask, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 bg-gray-50 p-2.5 rounded-lg border border-gray-100 group hover:bg-gray-100 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={subtask.completed}
                            onChange={() => {
                              const newSubtasks = [...values.subtasks];
                              newSubtasks[index] = { ...subtask, completed: !subtask.completed };
                              setFieldValue("subtasks", newSubtasks);
                            }}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />

                          <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
                            <span
                              className={`text-sm flex-1 truncate ${
                                subtask.completed ? "line-through text-gray-500" : "text-gray-900"
                              }`}
                            >
                              {subtask.text}
                            </span>

                            <div className="flex flex-nowrap items-center gap-1 shrink-0">
                              {[
                                { value: "HIGH", label: "High", color: "bg-red-100 text-red-700 border-red-300" },
                                { value: "MEDIUM", label: "Medium", color: "bg-amber-100 text-amber-700 border-amber-300" },
                                { value: "LOW", label: "Low", color: "bg-emerald-100 text-emerald-700 border-emerald-300" },
                              ].map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    const newSubtasks = [...values.subtasks];
                                    newSubtasks[index] = { ...subtask, priority: opt.value as "HIGH" | "MEDIUM" | "LOW" };
                                    setFieldValue("subtasks", newSubtasks);
                                  }}
                                  className={`px-3 py-1 text-xs font-medium rounded-full border transition-all flex-shrink-0 ${
                                    subtask.priority === opt.value
                                      ? `${opt.color} ring-1 ring-offset-1 ring-offset-white ring-${opt.color.split("-")[0]}-300/60`
                                      : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const newSubtasks = values.subtasks.filter((_, i) => i !== index);
                              setFieldValue("subtasks", newSubtasks);
                            }}
                            className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <FontAwesomeIcon icon={faTimes} className="text-sm" />
                          </button>
                        </div>
                      ))}

                      {(!values.subtasks || values.subtasks.length === 0) && (
                        <div className="text-center text-xs text-gray-500 py-4 bg-gray-50/50 rounded-lg border border-dashed border-gray-300">
                          No subtasks yet
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3">
                      <Field
                        name="newSubtaskText"
                        placeholder="Add a subtask..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 outline-none transition-all text-sm"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          if (values.newSubtaskText?.trim()) {
                            const newSubtask: Subtask = {
                              text: values.newSubtaskText.trim(),
                              completed: false,
                              priority: "MEDIUM",
                            };
                            setFieldValue("subtasks", [...(values.subtasks || []), newSubtask]);
                            setFieldValue("newSubtaskText", "");
                          }
                        }}
                        disabled={!values.newSubtaskText?.trim()}
                        className="px-4 py-2 bg-deepblue text-white text-sm font-medium rounded-xl hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2 text-gray-700 font-medium rounded-xl border border-gray-300 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || loadingUpload}
                      className={`px-6 py-2 font-bold rounded-xl text-white min-w-[120px] transition-all shadow-sm ${
                        isSubmitting || loadingUpload ? "bg-gray-400 cursor-not-allowed" : "bg-deepblue hover:bg-indigo-700"
                      }`}
                    >
                      {defaultValue ? "Update Task" : "Create Task"}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TaskModal;