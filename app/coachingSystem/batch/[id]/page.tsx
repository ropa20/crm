"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faEdit,
  faUserTie,
  faClock,
  faUsers,
  faChalkboardTeacher,
  faCalendarAlt,
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import apiClient from "@/app/utils/apiClient";
import Loader from "@/app/components/loader";
import Link from "next/link";

type ScheduleEntry = {
  day?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  time?: string;           // fallback if combined time field
  duration?: string;
};

type FacultyInfo = {
  _id: string;
  name: string;
  subject?: string;
  email?: string;
  phone?: string;
};

type Batch = {
  _id: string;
  name: string;
  course?: string;
  classType: "online" | "offline" | "hybrid";
  capacity: number;
  facultyId?: string;
  faculty?: FacultyInfo | null;
  schedule?: ScheduleEntry[];     // weekly recurring (optional)
  createdAt?: string;
  updatedAt?: string;
};

type Slot = ScheduleEntry & {
  _id?: string;
  date?: string;
  isBooked?: boolean;
};

export default function ViewBatchPage() {
  const { id } = useParams();
  const router = useRouter();

  const [batch, setBatch] = useState<Batch | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1. Fetch batch details
        const batchRes = await apiClient.get(`/api/scheduling?type=batch&id=${id}`);

        let batchData = batchRes.data;

        if (Array.isArray(batchData)) {
          batchData = batchData.find((b: any) => b._id === id) || batchData[0];
        }

        if (!batchData || !batchData._id) {
          throw new Error("Batch not found");
        }

        // Normalize batch
        let faculty: FacultyInfo | null = null;
        if (batchData.facultyId && batchData.faculty) {
          faculty = {
            _id: batchData.faculty._id || batchData.facultyId,
            name: batchData.faculty.basicField?.name || batchData.faculty.name || "Unknown",
            subject: batchData.faculty.basicField?.subject || undefined,
            email: batchData.faculty.email,
            phone: batchData.faculty.phone,
          };
        }

        const normalizedBatch: Batch = {
          ...batchData,
          faculty,
          facultyId: batchData.facultyId || undefined,
          schedule: Array.isArray(batchData.schedule) ? batchData.schedule : [],
        };

        setBatch(normalizedBatch);

        // 2. Fetch detailed slots for this batch
        const slotsRes = await apiClient.get(`/api/scheduling?type=slots&id=${id}`);
        let slotsData = slotsRes.data;

        if (!Array.isArray(slotsData)) {
          slotsData = slotsData.slots || slotsData.data || [];
        }

        setSlots(slotsData);
      } catch (err: any) {
        console.error("Error loading batch/slots:", err);
        setError(err.response?.data?.message || "Failed to load batch or schedule details.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (loading) return <Loader />;

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl">
          <p className="font-medium">{error}</p>
          <button
            onClick={() => router.back()}
            className="mt-4 text-blue-600 hover:underline"
          >
            ← Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="container mx-auto p-6 text-center text-gray-500">
        Batch not found.
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="text-gray-600 hover:text-deepblue transition-colors"
            title="Go back"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="text-xl" />
          </button>
          <h1 className="text-2xl md:text-3xl font-bold text-deepblue">
            {batch.name}
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/coachingSystem/batch/${id}/slots`}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <FontAwesomeIcon icon={faClock} />
            Manage Slots
          </Link>

          <button
            onClick={() => router.push(`/coachingSystem/batch/add?id=${id}`)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-700 to-deepblue hover:from-blue-800 hover:to-blue-900 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <FontAwesomeIcon icon={faEdit} />
            Edit Batch
          </button>
        </div>
      </div>

      {/* Batch Information */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 mb-8">
        <div className="p-6 md:p-8 border-b">
          <h2 className="text-xl font-semibold text-deepblue mb-6 flex items-center gap-3">
            <FontAwesomeIcon icon={faCalendarAlt} className="text-blue-600" />
            Batch Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <InfoCard icon={faChalkboardTeacher} title="Course" value={batch.course || "—"} />
            <InfoCard
              icon={faUserTie}
              title="Faculty"
              value={
                batch.faculty ? (
                  <div className="flex flex-col">
                    <span className="font-medium">{batch.faculty.name}</span>
                    {batch.faculty.subject && (
                      <span className="text-sm text-gray-500">{batch.faculty.subject}</span>
                    )}
                  </div>
                ) : (
                  <span className="text-orange-600 font-medium">Not Assigned</span>
                )
              }
            />
            <InfoCard icon={faUsers} title="Capacity" value={`${batch.capacity} students`} />
            <InfoCard
              icon={faClock}
              title="Class Type"
              value={<span className="capitalize">{batch.classType}</span>}
            />
          </div>
        </div>

        {/* Batch Schedule / Slots */}
        <div className="p-6 md:p-8">
          <h2 className="text-xl font-semibold text-deepblue mb-6 flex items-center gap-3">
            <FontAwesomeIcon icon={faCalendarDays} className="text-purple-600" />
            Scheduled Sessions
          </h2>

          {slots.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left text-sm font-medium text-gray-700">
                    <th className="px-6 py-4 border-b">Date</th>
                    <th className="px-6 py-4 border-b">Day</th>
                    <th className="px-6 py-4 border-b">Time</th>
                    <th className="px-6 py-4 border-b">Duration</th>
                  </tr>
                </thead>
                <tbody className="text-gray-800 text-sm">
                  {slots.map((slot, index) => (
                    <tr
                      key={slot._id || index}
                      className="border-b last:border-b-0 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        {slot.date ? new Date(slot.date).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-6 py-4 font-medium">{slot.day || "—"}</td>
                      <td className="px-6 py-4">
                        {slot.startTime && slot.endTime
                          ? `${slot.startTime} – ${slot.endTime}`
                          : slot.time || "—"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{slot.duration || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-xl text-gray-600">
              <FontAwesomeIcon icon={faCalendarDays} className="text-5xl mb-4 opacity-50" />
              <p className="text-lg font-medium">No scheduled sessions yet</p>
              <p className="text-sm mt-2">
                Individual session dates and times will appear here
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Future sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="font-semibold text-lg mb-3">Enrolled Students</h3>
          <p className="text-gray-500 text-sm">(Coming soon — student list & attendance)</p>
        </div>
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="font-semibold text-lg mb-3">Quick Actions</h3>
          <div className="space-y-2 text-sm">
            <button className="text-blue-600 hover:underline block">Send batch update email</button>
            <button className="text-blue-600 hover:underline block">
              View attendance summary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  title,
  value,
}: {
  icon: any;
  title: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 p-5 bg-gray-50 rounded-xl">
      <div className="text-xl text-purple-600 mt-1">
        <FontAwesomeIcon icon={icon} />
      </div>
      <div>
        <p className="text-sm text-gray-600 font-medium">{title}</p>
        <div className="text-base font-semibold text-gray-900 mt-1">{value}</div>
      </div>
    </div>
  );
}