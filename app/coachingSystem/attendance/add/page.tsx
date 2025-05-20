"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import apiClient from "@/app/utils/apiClient";

type Student = { _id: string; name: string };
type Batch   = { _id: string; name: string; classType: string; capacity: number };

type FormValues = {
  date: string;
  batchId: string;
  present: string[];
};

export default function AttendanceAdd() {
  const router = useRouter();
  const params = useSearchParams();
  const recordId = params.get("id");

  // 1) Always call your hooks:
  const { register, handleSubmit, control, reset } = useForm<FormValues>({
    defaultValues: { date: "", batchId: "", present: [] },
  });
  const selectedBatchId = useWatch({ control, name: "batchId" });

  // 2) mounted flag
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // 3) data state
  const [batches, setBatches]           = useState<Batch[]>([]);
  const [batchDetails, setBatchDetails] = useState<Batch | null>(null);
  const [students, setStudents]         = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // load dropdowns
  useEffect(() => {
    apiClient.get<Batch[]>("/api/batch")
      .then(r => setBatches(r.data))
      .catch(console.error);
  }, []);

  // if editing, fetch saved record and reset form
  useEffect(() => {
    if (!recordId) return;
    apiClient.get<FormValues[]>(`/api/attendance?id=${recordId}`)
      .then(r => {
        const rec = Array.isArray(r.data) ? r.data[0] : r.data;
        reset(rec);
      })
      .catch(console.error);
  }, [recordId, reset]);

  // when batch changes, load details + students
  useEffect(() => {
    if (!selectedBatchId) {
      setBatchDetails(null);
      setStudents([]);
      return;
    }
    apiClient.get<Batch[]>(`/api/batch?id=${selectedBatchId}`)
      .then(r => {
        const b = Array.isArray(r.data) ? r.data[0] : r.data;
        setBatchDetails(b);
      })
      .catch(console.error);

    setLoadingStudents(true);
    apiClient.get<Student[]>("/api/students", { params: { batchId: selectedBatchId } })
      .then(r => setStudents(r.data))
      .catch(console.error)
      .finally(() => setLoadingStudents(false));
  }, [selectedBatchId]);

  const onSubmit = async (data: FormValues) => {
    try {
      const url = recordId
        ? `/api/attendance?id=${recordId}`
        : "/api/attendance";
      const method = recordId ? "PUT" : "POST";
      await apiClient.request({ url, method, data });
      router.push("/coachingSystem/attendance");
    } catch (err) {
      console.error("Save failed", err);
      alert("Failed to save attendance");
    }
  };

  // 4) Now gate the *render*, not the hooks:
  if (!mounted) {
    return null;
  }

  return (
    <div className="container mx-auto p-6 bg-white rounded-lg shadow-md mt-8">
      <button
        onClick={() => router.back()}
        className="text-blue-600 hover:underline text-sm mb-4"
      >← Back</button>

      <h1 className="text-2xl font-semibold text-gray-800 mb-6">
        {recordId ? "Edit Attendance" : "Add Attendance"}
      </h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-5 rounded-lg">
        {/* Batch & Date */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Batch</label>
            <select
              {...register("batchId", { required: "Please select a batch" })}
              className="w-full p-2 border-gray-300 rounded shadow-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Batch</option>
              {batches.map(b => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              type="date"
              {...register("date", { required: "Date is required" })}
              className="w-full p-2 border-gray-300 rounded shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Batch Details */}
        {batchDetails && (
          <div className="bg-gray-50 p-4 rounded shadow-inner space-y-1">
            <p><span className="font-medium">Name:</span> {batchDetails.name}</p>
            <p><span className="font-medium">Class Type:</span> {batchDetails.classType}</p>
            <p><span className="font-medium">Capacity:</span> {batchDetails.capacity}</p>
          </div>
        )}

        {/* Students */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">
            {loadingStudents
              ? "Loading students…"
              : students.length
                ? "Mark Present"
                : selectedBatchId
                  ? "No students in this batch."
                  : "Select a batch to load students."}
          </p>
          <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-4 border border-gray-200 rounded-lg bg-gray-50 ${loadingStudents ? "opacity-50" : ""}`}>
            {students.map(s => (
              <label key={s._id} className="flex items-center gap-2 p-2 bg-white border rounded hover:bg-blue-50 transition">
                <input
                  type="checkbox"
                  value={s._id}
                  {...register("present")}
                  className="form-checkbox h-4 w-4 text-blue-600"
                />
                <span className="text-sm text-gray-800">{s.name}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="text-right">
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-4 py-2 rounded hover:opacity-90 transition"
          >
            Save Attendance
          </button>
        </div>
      </form>
    </div>
  );
}
