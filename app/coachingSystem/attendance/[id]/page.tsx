// app/coachingSystem/attendance/[id]/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import Loader from "@/app/components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faUserCheck } from "@fortawesome/free-solid-svg-icons";

// Types
type AttendanceRecord = {
  _id: string;
  date: string;
  batchId: string;
  facultyId: string;
  present: string[]; // student IDs
};
type Batch = { _id: string; name: string };
type Faculty = { _id: string; basicField: { name: string } };
type Student = { _id: string; name: string };

export default function ViewAttendancePage() {
  const { id } = useParams();
  const router = useRouter();

  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        // 1️⃣ fetch the attendance record
        const recRes = await apiClient.get<AttendanceRecord[]>(
          `/api/attendance?id=${id}`
        );
        const rec = Array.isArray(recRes.data) ? recRes.data[0] : recRes.data;
        setRecord(rec);

        // 2️⃣ fetch Batch details
        const batchRes = await apiClient.get<Batch[]>(
          `/api/batch?id=${rec.batchId}`
        );
        setBatch(Array.isArray(batchRes.data) ? batchRes.data[0] : batchRes.data);

        // 3️⃣ fetch Faculty details
        // const facRes = await apiClient.get<Faculty[]>(
        //   `/api/facultys?id=${rec.facultyId}`
        // );
        // setFaculty(Array.isArray(facRes.data) ? facRes.data[0] : facRes.data);

        // 4️⃣ fetch present students
        if (rec.present.length) {
          const studRes = await apiClient.get<Student[]>("/api/students", {
            params: { ids: rec.present },
            paramsSerializer: (params) =>
              params.ids.map((i: string) => `ids[]=${i}`).join("&"),
          });
          setStudents(studRes.data);
        }
      } catch (e) {
        console.error(e);
        setError("Failed to load attendance.");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);
  const handleEdit = () => {
    router.push(`/coachingSystem/attendance/add?id=${id}`);
  };
  if (loading) return <Loader />;
  if (error) return <p className="container p-6 text-red-600">{error}</p>;
  if (!record) return <p className="container p-6">No record found.</p>;

  return (
    <div className="container mx-auto p-6 space-y-6">
    <div className="flex justify-between items-center">
        <button
          onClick={() => router.back()}
          className="text-blue-600 hover:underline"
        >
          ← Back
        </button>
        <button
          onClick={handleEdit}
          className="flex items-center text-blue-500 hover:text-blue-700"
        >
          <FontAwesomeIcon icon={faEdit} className="mr-2" />
          Edit
        </button>
      </div>

      <div className="bg-white p-5 rounded-lg shadow space-y-3">
        <p>
          <span className="font-medium">Date:</span>{" "}
          {new Date(record.date).toLocaleDateString()}
        </p>
        <p>
          <span className="font-medium">Batch:</span>{" "}
          {batch ? batch?.name : "—"}
        </p>
        <p>
          <span className="font-medium">Faculty:</span>{" "}
          {faculty ? faculty.basicField?.name : "—"}
        </p>
      </div>

      <div className="bg-white p-5 rounded-lg shadow">
        <h2 className="text-xl font-medium mb-4 flex items-center gap-2">
          <FontAwesomeIcon icon={faUserCheck} />
          Present Students ({students.length})
        </h2>

        {students.length > 0 ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {students.map((s) => (
              <li
                key={s._id}
                className="flex items-center gap-2 p-3 border rounded hover:bg-gray-50"
              >
                <FontAwesomeIcon
                  icon={faUserCheck}
                  className="text-green-500"
                />
                <span>{s?.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500">No students marked present.</p>
        )}
      </div>
    </div>
  );
}
