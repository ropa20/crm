"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faClock,
  faPlus,
  faTrash,
  faCalendarAlt,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "../../../components/loader";
import apiClient from "../../../utils/apiClient";
import RouteGuard from "../../../components/routegaurd";

type CourseType = "IELTS" | "IELTS_DEMO" | "GERMAN" | "GERMAN_DEMO";
type GermanLevel = "A1" | "A2" | "B1";

type Batch = {
  _id: string;
  name: string;
  course: string;
};

export default function AddSlotPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");

  const [course, setCourse] = useState<CourseType>("IELTS");
  const [level, setLevel] = useState<GermanLevel>("A1");

  const [selectedDates, setSelectedDates] = useState<Date[]>([]);

  // Time fields (24-hour format from input type="time")
  const [startTime, setStartTime] = useState("08:00"); // default 8:00 AM
  const [endTime, setEndTime] = useState("09:30");     // default 9:30 AM

  // Convert 24h → 12h AM/PM format
  const formatTime = (time24: string) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":");
    const h = parseInt(hours, 10);
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12.toString().padStart(2, "0")}:${minutes} ${period}`;
  };

  const timeSlot = `${formatTime(startTime)} to ${formatTime(endTime)}`;

  const requiresLevel = course === "GERMAN" || course === "GERMAN_DEMO";

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get("/api/scheduling?type=batches");
        setBatches(res.data || []);
      } catch (err) {
        console.error("Failed to load batches", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBatches();
  }, []);

  useEffect(() => {
    let expectedName = "";
    if (course === "IELTS") expectedName = "IELTS";
    else if (course === "IELTS_DEMO") expectedName = "IELTS"; // or "IELTS Demo"
    else if (course === "GERMAN") expectedName = `German ${level}`;
    else if (course === "GERMAN_DEMO") expectedName = "German Demo";

    const match = batches.find((b) => b.name.trim() === expectedName.trim());
    setSelectedBatchId(match?._id || "");
  }, [course, level, batches]);

  const addDate = (date: Date) => {
    if (!selectedDates.some((d) => d.toDateString() === date.toDateString())) {
      setSelectedDates([...selectedDates, date]);
    }
  };

  const removeDate = (date: Date) => {
    setSelectedDates(selectedDates.filter((d) => d.toDateString() !== date.toDateString()));
  };

  const handleSubmit = async () => {
    if (!selectedBatchId) return alert("No matching batch found.");
    if (selectedDates.length === 0) return alert("Select at least one date.");
    if (!startTime || !endTime) return alert("Please select both start and end time.");

    // Optional: validate end > start (in minutes)
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (endMin <= startMin) return alert("End time must be after start time.");

    const slots = selectedDates.map((date) => ({
      date: format(date, "yyyy-MM-dd"),
      timeSlot,
    }));

    setLoading(true);
    try {
      await apiClient.post("/api/scheduling", { batchId: selectedBatchId, slots });
      alert(`Added ${slots.length} slot${slots.length !== 1 ? "s" : ""} successfully`);
      router.push("/coachingSystem/batch");
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to add slots");
    } finally {
      setLoading(false);
    }
  };

  const selectedBatch = batches.find((b) => b._id === selectedBatchId);

  return (
    <RouteGuard requiredPermission="slots">
      <div className="min-h-screen bg-gray-50/50">
        {/* Header */}
        <div className="border-b bg-white sticky top-0 z-10 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="text-gray-700 text-xl" />
              </button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">Add Class Slots</h1>
                <p className="text-sm text-gray-500">Schedule new sessions for selected batch</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column - Controls */}
            <div className="lg:col-span-4 space-y-6">
              {/* Course Type */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FontAwesomeIcon icon={faCalendarAlt} className="text-deepblue" />
                  Course Type
                </h2>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: "IELTS", label: "IELTS" },
                    { id: "IELTS_DEMO", label: "IELTS Demo" },
                    { id: "GERMAN", label: "German" },
                    { id: "GERMAN_DEMO", label: "German Demo" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setCourse(item.id as CourseType)}
                      className={`
                        py-4 px-6 
                        rounded-xl 
                        text-base font-medium 
                        border-2 
                        transition-all duration-200
                        shadow-sm
                        ${
                          course === item.id
                            ? "bg-deepblue text-white border-deepblue shadow-md"
                            : "bg-white border-gray-200 text-gray-700 hover:border-deepblue/40 hover:bg-deepblue/5"
                        }
                      `}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* German Level */}
              {requiresLevel && (
                <div className="bg-white rounded-xl border shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4">German Level</h2>
                  <div className="flex gap-3 flex-wrap">
                    {["A1", "A2", "B1"].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setLevel(lvl as GermanLevel)}
                        className={`
                          px-6 py-2.5 rounded-lg font-medium border transition-all text-sm
                          ${
                            level === lvl
                              ? "bg-blue-600 text-white border-blue-700 shadow-sm"
                              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                          }
                        `}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Time Picker - From To */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FontAwesomeIcon icon={faClock} className="text-indigo-600" />
                  Class Duration
                </h2>

                <div className="space-y-6">
                  {/* Preview selected time */}
                  <div className="text-center text-3xl md:text-4xl font-bold text-gray-900 bg-gray-50 p-6 rounded-xl border">
                    {timeSlot || "Select time"}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Start Time */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full p-4 border border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>

                    {/* End Time */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full p-4 border border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Small hint */}
                  <p className="text-sm text-gray-500 text-center">
                    Example: 08:00 to 09:30 or 18:30 to 20:00
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column - Calendar & Preview */}
            <div className="lg:col-span-8 space-y-6">
              {/* Calendar Card */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <FontAwesomeIcon icon={faCalendarAlt} className="text-indigo-600" />
                    Select Dates
                  </h2>
                  {selectedDates.length > 0 && (
                    <button
                      onClick={() => setSelectedDates([])}
                      className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1.5"
                    >
                      <FontAwesomeIcon icon={faTrash} className="text-xs" />
                      Clear all
                    </button>
                  )}
                </div>

                <div className="flex justify-center">
                  <Calendar
                    onChange={(v) => addDate(v as Date)}
                    value={selectedDates.length > 0 ? selectedDates[0] : undefined}
                    minDate={new Date()}
                    selectRange={false}
                    className="rounded-xl border border-gray-200 shadow-sm !w-full max-w-[420px]"
                    tileClassName={({ date }) =>
                      selectedDates.some((d) => d.toDateString() === date.toDateString())
                        ? "!bg-indigo-600 !text-white rounded-full font-medium"
                        : ""
                    }
                  />
                </div>

                <div className="mt-4 text-sm text-gray-500 text-center">
                  Selected dates: <strong>{selectedDates.length}</strong>
                </div>
              </div>

              {/* Batch Info & Preview */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Batch & Preview</h2>

                {loading ? (
                  <div className="py-10 flex justify-center">
                    <Loader />
                  </div>
                ) : selectedBatch ? (
                  <div className="space-y-6">
                    <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
                      <div className="text-sm text-indigo-700 font-medium">Selected Batch</div>
                      <div className="text-xl font-semibold text-gray-900 mt-1">
                        {selectedBatch.name}
                      </div>
                    </div>

                    {selectedDates.length > 0 ? (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-medium text-gray-800">
                            Upcoming slots ({selectedDates.length})
                          </h3>
                          <button
                            onClick={() => setSelectedDates([])}
                            className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1.5"
                          >
                            <FontAwesomeIcon icon={faTrash} className="text-xs" />
                            Clear
                          </button>
                        </div>

                        <div className="max-h-[340px] overflow-y-auto pr-2 space-y-3">
                          {selectedDates.map((date, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between p-4 bg-gray-50 border rounded-lg hover:bg-gray-100 transition-colors group"
                            >
                              <div>
                                <div className="font-medium text-gray-900">
                                  {format(date, "do MMMM yyyy")}
                                </div>
                                <div className="text-sm text-gray-600 mt-0.5">{timeSlot}</div>
                              </div>
                              <button
                                onClick={() => removeDate(date)}
                                className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="py-10 text-center text-gray-500">
                        Select dates from the calendar to preview slots
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <div className="text-red-600 font-medium mb-2">No matching batch found</div>
                    <div className="text-sm text-gray-600">
                      The selected course/level combination doesn't have a corresponding batch yet.
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-4 pt-4">
                <button
                  onClick={() => router.back()}
                  className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={loading || !selectedBatchId || selectedDates.length === 0}
                  className={`
                    px-8 py-3 rounded-lg font-medium text-white flex items-center gap-2 transition-all
                    ${
                      selectedBatchId && selectedDates.length > 0 && !loading
                        ? "bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200"
                        : "bg-gray-400 cursor-not-allowed"
                    }
                  `}
                >
                  {loading ? (
                    <>
                      <Loader />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <FontAwesomeIcon icon={faPlus} />
                      <span>
                        Add {selectedDates.length} Slot{selectedDates.length !== 1 ? "s" : ""}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RouteGuard>
  );
}