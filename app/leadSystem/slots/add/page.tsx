"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faClock,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "../../../components/loader";
import apiClient from "../../../utils/apiClient";
import RouteGuard from "../../../components/routegaurd";

type CourseType = "IELTS" | "IELTS_DEMO" | "GERMAN" | "GERMAN_DEMO";

type GermanBatch = "A1" | "A2" | "B1";

export default function AddSlotPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [course, setCourse] = useState<CourseType>("IELTS");
  const [batch, setBatch] = useState<GermanBatch>("A1");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [timeSlot, setTimeSlot] = useState("");

  const timeOptions = [
    "07:00 am to 08:30 am",
    "08:00 am to 09:30 am",
    "10:00 am to 11:30 am",
    "02:30 pm to 04:00 pm",
    "06:00 pm to 07:30 pm",
    "06:30 pm to 08:00 pm",
    "07:00 pm to 08:30 pm",
    "07:00 pm to 09:00 pm",
    "07:30 pm to 09:00 pm",
    "08:00 pm to 09:30 pm",
    "08:30 pm to 10:00 pm",
    "09:00 pm to 10:30 pm",
    "10:00 pm to 11:30 pm",
  ];

  const requiresBatch = course === "GERMAN" || course === "GERMAN_DEMO";

  const handleAdd = async () => {
    if (!selectedDate || !timeSlot) {
      alert("Please select date and time");
      return;
    }

    if (requiresBatch && !batch) {
      alert("Please select German batch");
      return;
    }

    const payload: any = {
      course,
      date: format(selectedDate, "yyyy-MM-dd"),
      timeSlot,
    };

    if (requiresBatch) {
      payload.batch = batch;
    }

    setLoading(true);
    try {
      await apiClient.post("/api/slot", payload);
      alert("Slot added successfully!");
      router.push("/leadSystem/slots");
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to add slot");
    } finally {
      setLoading(false);
    }
  };

  return (
    <RouteGuard requiredPermission="slots">
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-5 mb-8">
            <button
              onClick={() => router.back()}
              className="p-4 bg-white rounded-full shadow-lg"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="w-6 h-6" />
            </button>
            <h1 className="text-4xl font-bold text-deepblue flex items-center gap-4">
              <FontAwesomeIcon icon={faClock} className="text-5xl" />
              Add New Slot
            </h1>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-10">
            {/* Course Selection */}
            <div className="mb-10">
              <h3 className="text-2xl font-bold text-deepblue mb-6">
                Select Course
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl">
                <button
                  onClick={() => setCourse("IELTS")}
                  className={`py-6 rounded-2xl font-bold text-xl border-4 transition-all ${
                    course === "IELTS"
                      ? "bg-blue-600 text-white border-blue-800 shadow-xl"
                      : "bg-blue-50 text-blue-700 border-blue-300"
                  }`}
                >
                  IELTS
                </button>

                <button
                  onClick={() => setCourse("IELTS_DEMO")}
                  className={`py-6 rounded-2xl font-bold text-xl border-4 transition-all ${
                    course === "IELTS_DEMO"
                      ? "bg-indigo-600 text-white border-indigo-800 shadow-xl"
                      : "bg-indigo-50 text-indigo-700 border-indigo-300"
                  }`}
                >
                  IELTS DEMO
                </button>

                <button
                  onClick={() => setCourse("GERMAN")}
                  className={`py-6 rounded-2xl font-bold text-xl border-4 transition-all ${
                    course === "GERMAN"
                      ? "bg-green-600 text-white border-green-800 shadow-xl"
                      : "bg-green-50 text-green-700 border-green-300"
                  }`}
                >
                  GERMAN
                </button>

                <button
                  onClick={() => setCourse("GERMAN_DEMO")}
                  className={`py-6 rounded-2xl font-bold text-xl border-4 transition-all ${
                    course === "GERMAN_DEMO"
                      ? "bg-purple-600 text-white border-purple-800 shadow-xl"
                      : "bg-purple-50 text-purple-700 border-purple-300"
                  }`}
                >
                  GERMAN DEMO
                </button>
              </div>
            </div>

            {/* German Batch Selector */}
            {requiresBatch && (
              <div className="mb-10">
                <h3 className="text-2xl font-bold text-deepblue mb-6">
                  Select Batch
                </h3>
                <div className="flex gap-4 flex-wrap">
                  {(["A1", "A2", "B1"] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => setBatch(b)}
                      className={`px-8 py-4 rounded-xl font-bold text-lg border-4 transition-all ${
                        batch === b
                          ? "bg-deepblue text-white border-blue-900"
                          : "bg-gray-100 text-deepblue border-gray-300"
                      }`}
                    >
                      German {b}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Date + Time */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                <h3 className="text-2xl font-bold text-deepblue mb-6">
                  Pick Date
                </h3>
                <Calendar
                  onChange={(v) => setSelectedDate(v as Date)}
                  value={selectedDate}
                  minDate={new Date()}
                  className="rounded-2xl border-4 border-gray-200 shadow-xl"
                />
              </div>

              <div>
                <h3 className="text-2xl font-bold text-deepblue mb-6">
                  Choose Time
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {timeOptions.map((time) => (
                    <button
                      key={time}
                      onClick={() => setTimeSlot(time)}
                      className={`py-5 px-6 rounded-xl font-medium text-lg border-4 transition-all ${
                        timeSlot === time
                          ? "bg-deepblue text-white border-blue-900 shadow-xl"
                          : "bg-gray-50 border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Preview */}
            {selectedDate && timeSlot && (
              <div className="mt-10 p-8 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border-4 border-emerald-300">
                <p className="text-xl font-bold text-emerald-800">New Slot:</p>
                <p className="text-3xl font-bold text-deepblue mt-3">
                  {format(selectedDate, "do MMMM yyyy")} · {timeSlot}
                </p>
                <p className="text-2xl mt-4">
                  Course: <strong>{course.replace("_", " ")}</strong>
                  {requiresBatch && (
                    <>
                      {" "}
                      · Batch: <strong>{batch}</strong>
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-6 mt-10">
              <button
                onClick={() => router.back()}
                className="px-10 py-4 border-2 border-gray-400 rounded-xl font-bold text-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                onClick={handleAdd}
                disabled={loading || !selectedDate || !timeSlot}
                className={`px-12 py-5 rounded-xl font-bold text-xl text-white flex items-center gap-3 transition-all shadow-2xl ${
                  selectedDate && timeSlot
                    ? "bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-700 hover:to-emerald-600"
                    : "bg-gray-400 cursor-not-allowed"
                }`}
              >
                {loading ? (
                  <Loader />
                ) : (
                  <>
                    <FontAwesomeIcon icon={faPlus} /> Add Slot
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}
