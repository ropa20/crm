"use client";
import { useState } from "react";
//@ts-ignore
export default function ReminderModal({ onClose, employeeId }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");

  const handleSetReminder = async () => {

    setTimeout(async () => {
      await fetch("/api/onesignal/send-notification", {
        method: "POST",
        body: JSON.stringify({ employeeId, title, message }),
        headers: { "Content-Type": "application/json" },
      });
    }, new Date(time).getTime() - Date.now());

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Set Reminder</h2>
        <input
          type="text"
          placeholder="Title"
          className="border p-2 w-full mb-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Message"
          className="border p-2 w-full mb-2"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <input
          type="datetime-local"
          className="border p-2 w-full mb-2"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <button className="bg-deepblue text-white px-4 py-2 rounded" onClick={handleSetReminder}>
          Set Reminder
        </button>
      </div>
    </div>
  );
}
