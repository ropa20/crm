"use client";

import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faFilePdf,
  faFile,
  faImage,
  faCheckCircle,
  faTimesCircle,
  faExclamationTriangle,
  faDownload,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "@/app/components/loader";
import { formatDateTime } from "@/app/utils/helperFunc";
import apiClient from "@/app/utils/apiClient";

const TaskViewPage = () => {
  const params = useParams();
  const { id } = params;
  const router = useRouter();

  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchTask = async (id: any) => {
    try {
      const response = await apiClient.get(`/api/tasks?id=${id}`);
      setTask(response.data);
    } catch (error) {
      console.error("Error fetching task data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchTask(id);
    }
  }, [id]);

  if (loading) return <Loader />;

  if (!task) {
    return (
      <div className="container mx-auto mt-8 px-4 lg:px-8">
        <button
          className="flex items-center text-deepblue hover:text-indigo-700 mb-6 font-medium"
          onClick={() => router.back()}
        >
          <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
          Back
        </button>
        <div className="text-center text-gray-500 py-12 text-lg">Task not found</div>
      </div>
    );
  }

  // ────────────────────────────────────────────────
  // Support both old single file & new multiple attachments
  // ────────────────────────────────────────────────
  const attachments: string[] =
    task.attachments && Array.isArray(task.attachments) && task.attachments.length > 0
      ? task.attachments
      : task.img || task.image || task.file
      ? [task.img || task.image || task.file]
      : [];

  const isImage = (url: string) => /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(url);
  const isPdf = (url: string) => /\.pdf$/i.test(url);

  const subtaskProgress = task.subtasks?.length
    ? Math.round(
        (task.subtasks.filter((s: any) => s.completed).length / task.subtasks.length) * 100
      )
    : 0;

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto bg-gray-50 py-10 px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-20">
      <div className="max-w-screen-2xl mx-auto">
        {/* Back Button */}
        <button
          className="flex items-center text-deepblue hover:text-indigo-700 mb-6 lg:mb-8 font-medium transition"
          onClick={() => router.back()}
        >
          <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
          Back to Tasks
        </button>

        {/* Main Card */}
        <div className="bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 px-6 py-9 sm:px-10 lg:px-14 border-b">
            <h1 className="text-3xl sm:text-4xl font-bold text-deepblue mb-3">
              {task.name || "Untitled Task"}
            </h1>
            <p className="text-gray-600 text-base lg:text-lg">
              {task.desc || "No description provided."}
            </p>
          </div>

          {/* Content */}
          <div className="p-6 sm:p-8 lg:p-10 xl:p-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 xl:gap-10">
              {/* Priority */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Priority</h3>
                <div className="mt-2">
                  {task.priority === "HIGH" && (
                    <span className="inline-flex px-5 py-2 rounded-full bg-red-100 text-red-700 font-medium text-sm">
                      High
                    </span>
                  )}
                  {task.priority === "MEDIUM" && (
                    <span className="inline-flex px-5 py-2 rounded-full bg-amber-100 text-amber-700 font-medium text-sm">
                      Medium
                    </span>
                  )}
                  {task.priority === "LOW" && (
                    <span className="inline-flex px-5 py-2 rounded-full bg-emerald-100 text-emerald-700 font-medium text-sm">
                      Low
                    </span>
                  )}
                </div>
              </div>

              {/* Status */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Status</h3>
                <div className="mt-2">
                  <span
                    className={`inline-flex px-5 py-2 rounded-full font-medium text-sm ${
                      task.status === "OVERDUE"
                        ? "bg-red-100 text-red-800 animate-pulse font-semibold"
                        : task.status === "BLOCKED"
                        ? "bg-rose-100 text-rose-800 font-bold"
                        : task.status === "DONE"
                        ? "bg-emerald-100 text-emerald-800"
                        : task.status === "PENDING"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {task.status?.replace("_", " ") || "N/A"}
                  </span>
                </div>
              </div>

              {/* Progress */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Progress</h3>
                <div className="mt-3 flex items-center gap-4">
                  <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        subtaskProgress === 100
                          ? "bg-green-500"
                          : subtaskProgress > 0
                          ? "bg-blue-500"
                          : "bg-gray-400"
                      }`}
                      style={{ width: `${subtaskProgress}%` }}
                    />
                  </div>
                  <span className="text-base font-semibold text-gray-700 whitespace-nowrap">
                    {subtaskProgress}%
                  </span>
                </div>
              </div>

              {/* Assigned By */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Assigned By</h3>
                <p className="mt-2 text-gray-800 font-medium text-base">
                  {task.by?.employeeName || "System"}
                </p>
              </div>

              {/* Assigned To */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Assigned To</h3>
                <p className="mt-2 text-gray-800 font-medium text-base">
                  {task.employee?.name || "Unassigned"}
                </p>
              </div>

              {/* Assigned At */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Assigned At</h3>
                <p className="mt-2 text-gray-700 text-base">
                  {formatDateTime(task.employee?.assignedAt) || "N/A"}
                </p>
              </div>

              {/* Due Date */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">Due Date</h3>
                <p className="mt-2 text-gray-700 text-base flex items-center gap-2">
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-IN") : "No due date"}
                  {task.status === "OVERDUE" && (
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-600 text-lg" />
                  )}
                </p>
              </div>

              {/* Status Updated At */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                  Status Updated
                </h3>
                <p className="mt-2 text-gray-700 text-base">
                  {formatDateTime(task.statusUpdatedAt) || "N/A"}
                </p>
              </div>

              {/* Blocked Reason */}
              {task.blockedReason && (
                <div className="md:col-span-2 lg:col-span-3">
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                    Blocked Reason
                  </h3>
                  <p className="mt-2.5 text-rose-700 bg-rose-50 p-4 rounded-xl border border-rose-200 text-base leading-relaxed">
                    {task.blockedReason}
                  </p>
                </div>
              )}

              {/* Reopen Reason */}
              {task.reopenReason && (
                <div className="md:col-span-2 lg:col-span-3">
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                    Reopen Reason
                  </h3>
                  <p className="mt-2.5 text-indigo-700 bg-indigo-50 p-4 rounded-xl border border-indigo-200 text-base leading-relaxed">
                    {task.reopenReason}
                  </p>
                </div>
              )}

              {/* Deadline Change History */}
              {task.deadlineChanges?.length > 0 && (
                <div className="md:col-span-2 lg:col-span-3">
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                    Deadline Changes
                  </h3>
                  <div className="space-y-3">
                    {task.deadlineChanges.map((change: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-base"
                      >
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="font-semibold text-gray-800">
                            {change.oldDate} → {change.newDate}
                          </span>
                          <span className="text-sm text-gray-500">
                            {formatDateTime(change.changedAt)}
                          </span>
                        </div>
                        <p className="text-gray-700">Reason: {change.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subtasks */}
              {task.subtasks?.length > 0 && (
                <div className="md:col-span-2 lg:col-span-3">
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                    Subtasks ({task.subtasks.filter((s: any) => s.completed).length}/{task.subtasks.length})
                  </h3>
                  <div className="space-y-3">
                    {task.subtasks.map((sub: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 text-base"
                      >
                        <div className="flex items-center gap-3">
                          {sub.completed ? (
                            <FontAwesomeIcon icon={faCheckCircle} className="text-green-500 text-xl" />
                          ) : (
                            <FontAwesomeIcon icon={faTimesCircle} className="text-gray-400 text-xl" />
                          )}
                          <span className={sub.completed ? "line-through text-gray-600" : "text-gray-900"}>
                            {sub.text}
                          </span>
                        </div>
                        {sub.priority && (
                          <span
                            className={`text-sm px-3 py-1.5 rounded-full ${
                              sub.priority === "HIGH"
                                ? "bg-red-100 text-red-700"
                                : sub.priority === "MEDIUM"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {sub.priority}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Remarks */}
              {task.remark?.length > 0 && (
                <div className="md:col-span-2 lg:col-span-3">
                  <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                    Remarks
                  </h3>
                  <div className="space-y-4 bg-gray-50 p-5 rounded-xl border border-gray-200">
                    {task.remark.map((r: string, idx: number) => (
                      <div key={idx} className="border-l-4 border-indigo-500 pl-4 py-2">
                        <p className="text-gray-800 leading-relaxed">{r}</p>
                        {task.remarkUpdatedAt?.[idx] && (
                          <p className="text-sm text-gray-500 mt-2">
                            {formatDateTime(task.remarkUpdatedAt[idx])}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attachments – Multiple Files Support */}
              <div className="md:col-span-2 lg:col-span-3">
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                  Attachments {attachments.length > 0 && `(${attachments.length})`}
                </h3>

                {attachments.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {attachments.map((url: string, index: number) => (
                      <div
                        key={index}
                        className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-sm hover:shadow transition-shadow group"
                      >
                        {isImage(url) ? (
                          <div className="relative">
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={url}
                                alt={`Attachment ${index + 1}`}
                                className="w-full h-48 object-cover group-hover:opacity-90 transition-opacity"
                              />
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                                <FontAwesomeIcon icon={faEye} className="text-white text-3xl" />
                              </div>
                            </a>
                          </div>
                        ) : isPdf(url) ? (
                          <div className="p-6 text-center">
                            <FontAwesomeIcon icon={faFilePdf} className="text-red-500 text-5xl mb-4" />
                            <p className="text-gray-700 font-medium mb-4">PDF Document</p>
                            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium inline-flex items-center gap-2"
                              >
                                <FontAwesomeIcon icon={faEye} />
                                View
                              </a>
                              <a
                                href={url}
                                download
                                className="px-5 py-2.5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition text-sm font-medium inline-flex items-center gap-2"
                              >
                                <FontAwesomeIcon icon={faDownload} />
                                Download
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="p-6 text-center">
                            <FontAwesomeIcon icon={faFile} className="text-gray-500 text-5xl mb-4" />
                            <p className="text-gray-700 font-medium mb-2">File</p>
                            <a
                              href={url}
                              download
                              className="px-5 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition text-sm font-medium inline-flex items-center gap-2"
                            >
                              <FontAwesomeIcon icon={faDownload} />
                              Download
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic bg-gray-50 p-6 rounded-xl border border-dashed border-gray-300 text-center">
                    No attachments uploaded
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskViewPage;