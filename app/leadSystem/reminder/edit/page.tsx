"use client";

import { useEffect, useState, ChangeEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import apiClient from "@/app/utils/apiClient";

// Define TypeScript types
interface Reminder {
  _id?: string;
  message: string;
  time: string;
  notified: boolean;
  employeeId: string;
}

interface Lead {
  name: string;
  email: string;
  phoneNumber: string;
  leadCategory: string;
  address: string;
  reminders: Reminder[];
  remark?: string[]; // remark is a string array
  status?: any;
  course?: any;
}

// Predefined lead categories
const leadCategories = ["GROUND", "WALKING"];
const statusOptions = [
  "CONVERTED",
  "PAYMENT MODE",
  "INTERESTED",
  "NOT INTERESTED",
  "DNP",
  "FOLLOW UP",
  "SWITCH OFF",
  "CALL DISCONNECTED",
  "OTHERS",
  "TOTAL CALLS"
];
const courses = [
  "BACHELORS",
  "MASTERS",
  "MBA",
  "MBBS",
  "MEDICAL",
  "SPOKEN ENGLISH",
  "IELTS COURSE",
  "TESTAS COURSE",
  "GERMAN LANGUAGE COURSE",
  "WORKING VISA",
  "OTHERS"
];

const LeadEditPageContent = () => {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const { employeeId } = useEmployeeContext();
  
  const router = useRouter();

  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remarks, setRemarks] = useState<string[]>([]);

  // New state for reminder modal (for adding a new reminder)
  const [showReminderModal, setShowReminderModal] = useState<boolean>(false);
  const [newReminderMessage, setNewReminderMessage] = useState<string>("");
  const [newReminderTime, setNewReminderTime] = useState<string>("");

  useEffect(() => {
    if (!id) return;

    const fetchLead = async () => {
      try {
        const response = await apiClient.get<{ success: boolean; lead: Lead }>(`/api/leads/student-leads?id=${id}`);
        if (response.data) {
          //@ts-ignore
          setLead(response?.data);
          //@ts-ignore
          setReminders(response.data.reminders || []);
          //@ts-ignore
          // Use "remark" from the API response so that already existing remarks are shown
          setRemarks(response.data.remark || []);
        } else {
          setError("Lead not found");
        }
      } catch (err) {
        setError("Error fetching lead");
      } finally {
        setLoading(false);
      }
    };

    fetchLead();
  }, [id]);

  const updateStudentLeads = async (updatedReminders: Reminder[]) => {
    if (!lead) return;
    try {
      await apiClient.put(`/api/leads/student-leads?id=${id}`, {
        ...lead,
        reminders: updatedReminders,
        remark: remarks
      });
    } catch (error) {
      console.error("Error updating student-leads:", error);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!lead) return;
    setLead({ ...lead, [e.target.name]: e.target.value });
  };

  // For inline editing, update the reminder in the reminders collection and student-leads
  const handleEditReminder = async (index: number) => {
    const reminder = reminders[index];
    if (!reminder._id) return; // Only update if it exists already
    try {
      reminder.notified = false;
      console.log("notified", reminder);
      
      await apiClient.put(`/api/reminders?id=${reminder._id}`, reminder);
      await updateStudentLeads(reminders);
    } catch (error) {
      console.error("Error updating reminder:", error);
    }
  };

  // Updated inline change handler for reminders
  const handleReminderChange = (index: number, field: keyof Reminder, value: string | boolean) => {
    const updatedReminders = reminders.map((reminder, i) =>
      i === index ? { ...reminder, [field]: value } : reminder
    );
    setReminders(updatedReminders);
  };

  const handleDeleteReminder = async (index: number) => {
    const reminder = reminders[index];
    try {
      if (reminder._id) {
        await apiClient.delete(`/api/reminders?id=${reminder._id}`);
      }
      const updatedReminders = reminders.filter((_, i) => i !== index);
      setReminders(updatedReminders);
      await updateStudentLeads(updatedReminders);
    } catch (error) {
      console.error("Error deleting reminder:", error);
    }
  };

  // Modal functions for adding a new reminder
  const openReminderModal = () => {
    setNewReminderMessage("");
    setNewReminderTime("");
    setShowReminderModal(true);
  };

  const closeReminderModal = () => {
    setShowReminderModal(false);
  };

  const handleModalSaveReminder = async () => {
    try {
      // Call the set reminder API to create a new reminder
      const response = await apiClient.post(`/api/reminders/set`, {
        message: newReminderMessage,
        time: newReminderTime,
        employeeId: employeeId,
        notified: false,
        leadId: id
      });
      if (response.data && response.data.reminder) {
        const newReminder = response.data.reminder;
        const updatedReminders = [...reminders, newReminder];
        setReminders(updatedReminders);
        await updateStudentLeads(updatedReminders);
        closeReminderModal();
      } else {
        alert("Failed to create reminder");
      }
    } catch (error) {
      console.error("Error creating reminder:", error);
      alert("Error creating reminder");
    }
  };

  const handleAddRemark = () => {
    setRemarks([...remarks, ""]);
  };

  const handleRemarkChange = (index: number, value: string) => {
    const updatedRemarks = remarks.map((remark, i) => (i === index ? value : remark));
    setRemarks(updatedRemarks);
  };

  const handleDeleteRemark = (index: number) => {
    setRemarks(remarks.filter((_, i) => i !== index));
  };

  // Final save updates student-leads (in case other changes exist)
  const handleSave = async () => {
    if (!lead) return;
    try {
      // 1️⃣ Update the student-leads record with new reminders + remarks
      await apiClient.put(`/api/leads/student-leads?id=${id}`, {
        ...lead,
        reminders,
        remark: remarks
      });

      // 2️⃣ Now update *all* reminders in the reminders collection
      //    (create new ones and update existing)
      await Promise.all(reminders.map(async r => {
        if (r._id) {
          // existing reminder → update it
          return apiClient.put(`/api/reminders?id=${r._id}`, r);
        } else {
          // brand‑new reminder → create it
          const resp = await apiClient.post(`/api/reminders/set`, {
            message: r.message,
            time: r.time,
            employeeId,
            notified: r.notified,
            leadId: id
          });
          // attach the returned _id so you're in sync
          r._id = resp.data.reminder._id;
        }
      }));

      alert("Lead and reminders saved successfully!");
      router.push(`/leadSystem/reminder/${id}`);
    } catch (error) {
      console.error("Error saving lead/reminders:", error);
      alert("Failed to save changes");
    }
  };

  if (loading) return <p className="text-gray-500 text-center text-lg">Loading...</p>;
  if (error) return <p className="text-red-500 text-center text-lg">{error}</p>;

  return (
    <div className="container mx-auto p-8">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <div className="bg-white shadow-lg rounded-lg p-6 mt-10">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Edit Lead</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-gray-700">Name</label>
            <input
              type="text"
              name="name"
              value={lead?.name || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-gray-700">Email</label>
            <input
              type="email"
              name="email"
              value={lead?.email || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-gray-700">Phone Number</label>
            <input
              type="tel"
              name="phoneNumber"
              value={lead?.phoneNumber || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-gray-700">Category</label>
            <select
              name="leadCategory"
              value={lead?.leadCategory || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            >
              <option value="">Select a category</option>
              {leadCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-gray-700">Status</label>
            <select
              name="status"
              value={lead?.status || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            >
              <option value="">Select a status</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-gray-700">Looking for</label>
            <select
              name="course"
              value={lead?.course || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            >
              <option value="">Select a course</option>
              {courses.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-gray-700">Address</label>
            <input
              type="text"
              name="address"
              value={lead?.address || ""}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg"
            />
          </div>
          <h3>Remarks</h3>
          {remarks.map((remark, index) => (
            <div key={index} className="flex space-x-2">
              <input
                type="text"
                value={remark}
                onChange={(e) => handleRemarkChange(index, e.target.value)}
                className="border p-2 w-full"
              />
              <button className="bg-red-500 text-white p-2 rounded-lg" onClick={() => handleDeleteRemark(index)}>
                Delete
              </button>
            </div>
          ))}
          <button className="bg-deepblue text-white p-2 mt-2 rounded-lg" onClick={handleAddRemark}>
            Add Remark
          </button>
          <h3 className="text-xl font-semibold mt-6">Reminders</h3>
          {/* Button to add a new reminder via modal */}
          <button className="bg-green-500 text-white p-2 rounded-lg" onClick={openReminderModal}>
            Add Reminder
          </button>
          {reminders.length === 0 ? (
            <p className="text-gray-500">No reminders found.</p>
          ) : (
            reminders.map((reminder, index) => (
              <div key={index} className="p-4 border rounded-lg bg-gray-50 space-y-2">
                <input
                  type="text"
                  value={reminder.message}
                  onChange={(e) => handleReminderChange(index, "message", e.target.value)}
                  placeholder="Reminder message"
                  className="w-full p-2 border rounded-lg"
                />
                <input
                  type="datetime-local"
                  value={reminder.time}
                  onChange={(e) => handleReminderChange(index, "time", e.target.value)}
                  className="w-full p-2 border rounded-lg"
                />
                <button
                  className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600"
                  onClick={() => handleDeleteReminder(index)}
                >
                  Delete
                </button>
              </div>
            ))
          )}
          <button
            className="mt-6 w-full bg-deepblue text-white py-2 rounded-lg hover:bg-blue-700 transition"
            onClick={handleSave}
          >
            Save Changes
          </button>
        </div>
      </div>
      {/* Modal for adding a new reminder */}
      {showReminderModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-lg">
            <h3 className="text-xl font-bold mb-4">Add New Reminder</h3>
            <div className="mb-4">
              <label className="block text-gray-700">Message</label>
              <input
                type="text"
                value={newReminderMessage}
                onChange={(e) => setNewReminderMessage(e.target.value)}
                className="w-full p-2 border rounded-lg"
              />
            </div>
            <div className="mb-4">
              <label className="block text-gray-700">Time</label>
              <input
                type="datetime-local"
                value={newReminderTime}
                onChange={(e) => setNewReminderTime(e.target.value)}
                className="w-full p-2 border rounded-lg"
              />
            </div>
            <div className="flex justify-end space-x-4">
              <button className="bg-gray-500 text-white p-2 rounded-lg" onClick={closeReminderModal}>
                Cancel
              </button>
              <button className="bg-green-500 text-white p-2 rounded-lg" onClick={handleModalSaveReminder}>
                Save Reminder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const LeadEditPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LeadEditPageContent />
    </Suspense>
  );
};

export default LeadEditPage;
