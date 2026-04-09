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

type SelectedSlot = {
  date: Date;
  startTime: string;   // "10:02"
  endTime: string;     // "12:33"
  timeSlot: string;    // "10:02 AM to 12:33 AM"
};

export default function AddSlotPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");

  const [course, setCourse] = useState<CourseType>("IELTS");
  const [level, setLevel] = useState<GermanLevel>("A1");

  // Each date has its own time
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlot[]>([]);

  // Default time when adding new date
  const [defaultStartTime, setDefaultStartTime] = useState("08:00");
  const [defaultEndTime, setDefaultEndTime] = useState("09:30");

  const requiresLevel = course === "GERMAN" || course === "GERMAN_DEMO";

  const formatTime = (time24: string) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":");
    const h = parseInt(hours, 10);
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12.toString().padStart(2, "0")}:${minutes} ${period}`;
  };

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
    else if (course === "IELTS_DEMO") expectedName = "IELTS";
    else if (course === "GERMAN") expectedName = `German ${level}`;
    else if (course === "GERMAN_DEMO") expectedName = "German Demo";

    const match = batches.find((b) => b.name.trim() === expectedName.trim());
    setSelectedBatchId(match?._id || "");
  }, [course, level, batches]);

  const addDate = (date: Date) => {
    const exists = selectedSlots.some(
      (slot) => slot.date.toDateString() === date.toDateString()
    );
    if (exists) return;

    const newTimeSlot = `${formatTime(defaultStartTime)} to ${formatTime(defaultEndTime)}`;

    const newSlot: SelectedSlot = {
      date,
      startTime: defaultStartTime,
      endTime: defaultEndTime,
      timeSlot: newTimeSlot,
    };

    setSelectedSlots([...selectedSlots, newSlot]);
  };

  const removeSlot = (dateToRemove: Date) => {
    setSelectedSlots(selectedSlots.filter((slot) => slot.date.toDateString() !== dateToRemove.toDateString()));
  };

  const updateTimeForSlot = (targetDate: Date, newStart: string, newEnd: string) => {
    const newTimeSlot = `${formatTime(newStart)} to ${formatTime(newEnd)}`;

    setSelectedSlots((prev) =>
      prev.map((slot) =>
        slot.date.toDateString() === targetDate.toDateString()
          ? { ...slot, startTime: newStart, endTime: newEnd, timeSlot: newTimeSlot }
          : slot
      )
    );
  };

  const clearAll = () => setSelectedSlots([]);

  const handleSubmit = async () => {
    if (!selectedBatchId) return alert("No matching batch found.");
    if (selectedSlots.length === 0) return alert("Select at least one date.");

    // Validate all times
    for (const slot of selectedSlots) {
      const [sh, sm] = slot.startTime.split(":").map(Number);
      const [eh, em] = slot.endTime.split(":").map(Number);
      if (eh * 60 + em <= sh * 60 + sm) {
        return alert(`End time must be after start time for ${format(slot.date, "do MMMM yyyy")}`);
      }
    }

    const slotsToSend = selectedSlots.map((slot) => ({
      date: format(slot.date, "yyyy-MM-dd"),
      timeSlot: slot.timeSlot,
    }));

    setLoading(true);
    try {
      await apiClient.post("/api/scheduling", { batchId: selectedBatchId, slots: slotsToSend });
      alert(`Added ${slotsToSend.length} slot${slotsToSend.length !== 1 ? "s" : ""} successfully`);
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
      <div className="h-[calc(100vh-64px)] overflow-y-auto bg-gray-50/50">
        {/* Header */}
        <div className="border-b bg-white sticky top-0 z-10 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => router.back()} className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors">
                <FontAwesomeIcon icon={faArrowLeft} className="text-gray-700 text-xl" />
              </button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">Add Class Slots</h1>
                <p className="text-sm text-gray-500">Schedule new sessions for selected batch</p>
              </div>
            </div>
          </div>
        </div>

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
                      className={`py-4 px-6 rounded-xl text-base font-medium border-2 transition-all duration-200 shadow-sm ${
                        course === item.id
                          ? "bg-deepblue text-white border-deepblue shadow-md"
                          : "bg-white border-gray-200 text-gray-700 hover:border-deepblue/40 hover:bg-deepblue/5"
                      }`}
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
                        className={`px-6 py-2.5 rounded-lg font-medium border transition-all text-sm ${
                          level === lvl
                            ? "bg-blue-600 text-white border-blue-700 shadow-sm"
                            : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Default Time for New Dates */}
             {/*  <div className="bg-white rounded-xl border shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FontAwesomeIcon icon={faClock} className="text-indigo-600" />
                  Default Class Time
                </h2>

                <div className="space-y-6">
                  <div className="text-center text-3xl md:text-4xl font-bold text-gray-900 bg-gray-50 p-6 rounded-xl border">
                    {formatTime(defaultStartTime)} to {formatTime(defaultEndTime)}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Start Time</label>
                      <input
                        type="time"
                        value={defaultStartTime}
                        onChange={(e) => setDefaultStartTime(e.target.value)}
                        className="w-full p-4 border border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">End Time</label>
                      <input
                        type="time"
                        value={defaultEndTime}
                        onChange={(e) => setDefaultEndTime(e.target.value)}
                        className="w-full p-4 border border-gray-300 rounded-xl text-lg focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 text-center">
                    This time will be used when you select new dates
                  </p>
                </div>
              </div> */}
            </div>

            {/* Right Column - Calendar + Preview */}
            <div className="lg:col-span-8 space-y-6">
              {/* Calendar */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <FontAwesomeIcon icon={faCalendarAlt} className="text-indigo-600" />
                    Select Dates
                  </h2>
                  {selectedSlots.length > 0 && (
                    <button
                      onClick={clearAll}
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
                    minDate={new Date()}
                    selectRange={false}
                    className="rounded-xl border border-gray-200 shadow-sm !w-full max-w-[420px]"
                    tileClassName={({ date }) =>
                      selectedSlots.some((s) => s.date.toDateString() === date.toDateString())
                        ? "!bg-indigo-600 !text-white rounded-full font-medium"
                        : ""
                    }
                  />
                </div>

                <div className="mt-4 text-sm text-gray-500 text-center">
                  Selected dates: <strong>{selectedSlots.length}</strong>
                </div>
              </div>

              {/* Batch & Preview - Now shows different times */}
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Batch & Preview</h2>

                {loading ? (
                  <div className="py-10 flex justify-center"><Loader /></div>
                ) : selectedBatch ? (
                  <div className="space-y-6">
                    <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
                      <div className="text-sm text-indigo-700 font-medium">Selected Batch</div>
                      <div className="text-xl font-semibold text-gray-900 mt-1">
                        {selectedBatch.name}
                      </div>
                    </div>

                    {selectedSlots.length > 0 ? (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-medium text-gray-800">
                            Upcoming slots ({selectedSlots.length})
                          </h3>
                          <button
                            onClick={clearAll}
                            className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1.5"
                          >
                            <FontAwesomeIcon icon={faTrash} className="text-xs" />
                            Clear
                          </button>
                        </div>

                        <div className="max-h-[420px] overflow-y-auto pr-2 space-y-4">
                          {selectedSlots.map((slot, i) => (
                            <div
                              key={i}
                              className="p-5 bg-gray-50 border rounded-xl hover:bg-gray-100 transition-all group"
                            >
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <div className="font-medium text-gray-900 text-lg">
                                    {format(slot.date, "do MMMM yyyy")}
                                  </div>
                                  <div className="text-xl font-semibold text-indigo-600 mt-1">
                                    {slot.timeSlot}
                                  </div>
                                </div>
                                <button
                                  onClick={() => removeSlot(slot.date)}
                                  className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <FontAwesomeIcon icon={faTrash} />
                                </button>
                              </div>

                              {/* Time Editor for this date */}
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-xs text-gray-500 block mb-1">Start Time</label>
                                  <input
                                    type="time"
                                    value={slot.startTime}
                                    onChange={(e) => updateTimeForSlot(slot.date, e.target.value, slot.endTime)}
                                    className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-gray-500 block mb-1">End Time</label>
                                  <input
                                    type="time"
                                    value={slot.endTime}
                                    onChange={(e) => updateTimeForSlot(slot.date, slot.startTime, e.target.value)}
                                    className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center text-gray-500">
                        Select dates from the calendar to add and customize slots
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-10 text-center text-red-600 font-medium">
                    No matching batch found for the selected course/level
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-4 pt-4">
                <button
                  onClick={() => router.back()}
                  className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={loading || !selectedBatchId || selectedSlots.length === 0}
                  className={`px-8 py-3 rounded-lg font-medium text-white flex items-center gap-2 transition-all ${
                    selectedBatchId && selectedSlots.length > 0 && !loading
                      ? "bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200"
                      : "bg-gray-400 cursor-not-allowed"
                  }`}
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
                        Add {selectedSlots.length} Slot{selectedSlots.length !== 1 ? "s" : ""}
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