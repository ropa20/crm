"use client";

import { useEffect, useState, ChangeEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { useEmployeeContext } from "@/app/contexts/employeeContext";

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
  status?:any;
  course?:any;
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
  const courses = ["BACHELORS","MASTERS","MBA","MBBS", "MEDICAL","SPOKEN ENGLISH","IELTS COURSE","TESTAS COURSE", "GERMAN LANGUAGE COURSE","WORKING VISA","OTHERS"];
const LeadEditPageContent = () => {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const { employeeId } = useEmployeeContext();
  
  const router = useRouter();

  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    if (!id) return;

    const fetchLead = async () => {
      try {
        const response = await axios.get<{ success: boolean; lead: Lead }>(`/api/leads/student-leads?id=${id}`);
        if (response.data) {
          //@ts-ignore
          setLead(response?.data);
          //@ts-ignore
          setReminders(response.data.reminders || []);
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

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!lead) return;
    setLead({ ...lead, [e.target.name]: e.target.value });
  };

  const handleReminderChange = (index: number, field: keyof Reminder, value: string | boolean) => {
    const updatedReminders = reminders.map((reminder, i) =>
      i === index ? { ...reminder, [field]: value } : reminder
    );
    setReminders(updatedReminders);
  };

  const handleDeleteReminder = (index: number) => {
    setReminders(reminders.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!lead) return;
    try {
      // Process new reminders (without _id)
      const processedReminders = await Promise.all(
        reminders.map(async (reminder) => {
          if (reminder._id) {
            const payload= reminder
            const res = await axios.put(`/api/reminders?id=${reminder._id}`, payload);
            if (res.data && res.data.reminder) {
              return res.data.reminder;
            } else {
              // If creation fails, return the original reminder (or handle error accordingly)
              return reminder;
            }
          }
          return reminder;
        })
      );
  
      // Update the lead document with the processed reminders
      await axios.put(`/api/leads/student-leads?id=${id}`, {
        ...lead,
        reminders: processedReminders,
      });
  
      alert("Lead updated successfully!");
      router.push(`/reminder/${id}`);
    } catch (error) {
      console.error("Error updating lead:", error);
      alert("Failed to update lead.");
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

          <h3 className="text-xl font-semibold mt-6">Reminders</h3>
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
