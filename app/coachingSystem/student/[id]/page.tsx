"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUser,
  faPhone,
  faEnvelope,
  faMapMarkerAlt,
  faIdCard,
  faCalendarAlt,
  faEdit,
  faArrowLeft,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "@/app/components/loader";
import RouteGuard from "@/app/components/routegaurd";
import apiClient from "@/app/utils/apiClient";

interface Schedule {
  day: string;
  time: string;
}

interface Booking {
  _id: string;
  courseFamily?: string;
  courseLevel?: string;
  courseLabel?: string;
  slotInfo?: { date: string; timeSlot: string };
  classDateTime?: string | Date;
  status?: string;
}

interface Student {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  parentPhoneNumber?: string;
  address?: string;
  aadhar?: string | null;
  regDate?: string;
  dob?: string;
  source?: string;
  batches?: { id: string; name: string; schedules: Schedule[] }[];
  bookings?: Booking[];
}

const StudentDetailPage: React.FC = () => {
  const router = useRouter();
  const { id } = useParams();

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchStudent = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch student
        const studentRes = await apiClient.get<Student>(`/api/students?id=${id}`);
        let studentData = studentRes.data;

        // Fetch bookings
        const bookingsRes = await apiClient.get(`/api/bookings?studentId=${id}`);
        const bookings = bookingsRes.data?.bookings || [];

        // Normalize phone number (use phone or phoneNumber)
        const normalizedPhone = studentData.phoneNumber || studentData.phone || "—";

        setStudent({
          ...studentData,
          phoneNumber: normalizedPhone, // make sure UI always uses phoneNumber
          bookings,
        });
      } catch (err) {
        console.error("Error fetching student:", err);
        setError("Unable to load student details. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [id]);

  const handleEdit = () => {
    router.push(`/coachingSystem/student/add?id=${id}`);
  };

  // Earliest slot date (same logic as list page)
  const getFirstSlotDate = () => {
    if (!student?.bookings || student.bookings.length === 0) return "—";

    const validBookings = student.bookings
      .filter((b) => b.slotInfo?.date || b.classDateTime)
      .sort((a, b) => {
        const dateA = a.classDateTime
          ? new Date(a.classDateTime)
          : a.slotInfo?.date
          ? new Date(a.slotInfo.date)
          : new Date(0);
        const dateB = b.classDateTime
          ? new Date(b.classDateTime)
          : b.slotInfo?.date
          ? new Date(b.slotInfo.date)
          : new Date(0);
        return dateA.getTime() - dateB.getTime();
      });

    if (validBookings.length === 0) return "—";

    const earliest = validBookings[0];
    if (earliest.classDateTime) {
      return new Date(earliest.classDateTime).toISOString().split("T")[0];
    }
    if (earliest.slotInfo?.date) {
      return earliest.slotInfo.date;
    }
    return "—";
  };

  const firstSlotDate = getFirstSlotDate();

  if (loading) return <Loader />;
  if (error) return <div className="p-6 text-red-600 font-medium">{error}</div>;
  if (!student) return <div className="p-6 text-gray-600">Student not found.</div>;

  return (
    <RouteGuard requiredPermission="student">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between">
          <Link
            href="/coachingSystem/student"
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
            Back to Students
          </Link>

          <button
            onClick={handleEdit}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <FontAwesomeIcon icon={faEdit} className="mr-2" />
            Edit Student
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal Info Card */}
          <div className="lg:col-span-2 p-6 bg-white rounded-2xl shadow-md space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800 border-b pb-3">
              Personal Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-5">
                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faUser} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Full Name</p>
                    <p className="font-medium">{student.name || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faEnvelope} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium break-all">{student.email || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faPhone} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Phone Number</p>
                    <p className="font-medium">{student.phoneNumber || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faPhone} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Parent Phone</p>
                    <p className="font-medium">{student.parentPhoneNumber || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="flex items-start text-gray-700">
                  <FontAwesomeIcon icon={faMapMarkerAlt} className="w-5 mr-3 mt-1 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="font-medium">{student.address || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faCalendarAlt} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Date of Birth</p>
                    <p className="font-medium">{student.dob || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faCalendarAlt} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Registered On</p>
                    <p className="font-medium">{student.regDate || "—"}</p>
                  </div>
                </div>

                <div className="flex items-center text-gray-700">
                  <FontAwesomeIcon icon={faIdCard} className="w-5 mr-3 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-500">Source</p>
                    <p className="font-medium">
                      {student.source === "yastudy.com"
                        ? "Website (PhonePe)"
                        : student.source || "Manual"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Aadhaar */}
            {student.aadhar && (
              <div className="pt-6 border-t">
                <p className="text-sm text-gray-500 mb-3 flex items-center">
                  <FontAwesomeIcon icon={faIdCard} className="mr-2 text-blue-600" />
                  Aadhaar Card
                </p>
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <img
                    src={student.aadhar}
                    alt="Aadhaar Card"
                    className="max-w-full rounded border shadow-sm"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder-aadhar.png";
                      (e.target as HTMLImageElement).alt = "Aadhaar not available";
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bookings & Slots */}
          <div className="p-6 bg-white rounded-2xl shadow-md space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800 border-b pb-3">
              Bookings & Slots
            </h2>

            {student.bookings && student.bookings.length > 0 ? (
              <div className="space-y-6">
                {/* Highlight first/upcoming slot */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-100">
                  <p className="text-sm text-blue-700 font-medium mb-1">
                    First / Upcoming Slot Date
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {firstSlotDate}
                  </p>
                </div>

                {/* List of all bookings */}
                <div className="space-y-4">
                  {student.bookings.map((booking) => (
                    <div
                      key={booking._id}
                      className="p-5 bg-gray-50 rounded-xl border hover:shadow-sm transition"
                    >
                      <h3 className="font-medium text-lg text-gray-800 mb-3">
                        {booking.courseLabel ||
                          `${booking.courseFamily || ""} ${booking.courseLevel || ""}`}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-700">
                        {booking.slotInfo?.date && (
                          <div>
                            <span className="font-medium">Date:</span>{" "}
                            {booking.slotInfo.date}
                          </div>
                        )}
                        {booking.slotInfo?.timeSlot && (
                          <div>
                            <span className="font-medium">Time:</span>{" "}
                            {booking.slotInfo.timeSlot}
                          </div>
                        )}
                        <div>
                          <span className="font-medium">Status:</span>{" "}
                          <span
                            className={`font-semibold ${
                              booking.status === "CONFIRMED"
                                ? "text-green-600"
                                : "text-orange-600"
                            }`}
                          >
                            {booking.status || "Confirmed"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                No bookings or slots assigned yet.
              </div>
            )}
          </div>
        </div>

        {/* Batches Section (if exists) */}
        {student.batches && student.batches.length > 0 && (
          <div className="p-6 bg-white rounded-2xl shadow-md space-y-6">
            <h2 className="text-2xl font-semibold text-gray-800 border-b pb-3">
              Enrolled Batches
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {student.batches.map((batch) => (
                <div key={batch.id} className="p-5 bg-gray-50 rounded-xl border">
                  <h3 className="text-lg font-medium text-gray-800 mb-4">
                    {batch.name}
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    {batch.schedules.map((s, idx) => (
                      <li key={idx} className="flex items-center">
                        <FontAwesomeIcon
                          icon={faClock}
                          className="mr-2 w-4 text-blue-600"
                        />
                        {s.day} • {s.time}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
};

export default StudentDetailPage;