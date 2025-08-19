// components/ReminderViewPage.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faEdit, faEye } from "@fortawesome/free-solid-svg-icons";
import { formatDateTime } from "@/app/utils/helperFunc";

interface Reminder {
  _id: string;
  message: string;
  time: string;
  notified: boolean;
}

const ReminderViewPage: React.FC = () => {
  const { id } = useParams();
  const router = useRouter();

  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch single reminder
  const fetchReminder = async () => {
    try {
      const { data } = await apiClient.get("/api/reminders/get", { params: { id } });
      if (data.reminder) {
        setReminder(data.reminder);
      } else {
        setError("Reminder not found");
      }
    } catch {
      setError("Error fetching reminder");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchReminder();
  }, [id]);

  const handleViewReminder = (item: any) => {
    if(item.type==="lead")
      router.push(`/leadSystem/mydatabaseleads/myleads/${item.targetId}`)
    else
      router.push(`/leadSystem/b2b/${item.targetId}`)
  };
  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-500">{error}</p>;
  if (!reminder) return null;

  return (
    <div className="container mx-auto p-6">
      <button
        className="text-blue-500 underline mb-4"
        onClick={() => router.back()}
      >
        Back
      </button>

      <div className="bg-white shadow-lg rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold">Reminder Details</h2>
          <div className="flex justify-between gap-2">
            <button
            className="text-deepblue"
            onClick={() => router.push(`/leadSystem/reminder/edit?id=${reminder._id}`)}
          >
            <FontAwesomeIcon icon={faEdit} /> Edit
          </button>
          <div className="my-2"><FontAwesomeIcon icon={faEye} className="h-5 w-5 cursor-pointer" onClick={()=>{handleViewReminder(reminder)}}/> View</div>
          </div>
        </div>
        <div className="space-y-3">
          <p><span className="font-bold">Message:</span> {reminder.message}</p>
          <p><span className="font-bold">Scheduled:</span> {formatDateTime(reminder.time)}</p>
          <p>
            <span className="font-bold">Status:</span>{" "}
            <span className={reminder.notified ? "text-green-600" : "text-yellow-600"}>
              {reminder.notified ? "Notified" : "Pending"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ReminderViewPage;
