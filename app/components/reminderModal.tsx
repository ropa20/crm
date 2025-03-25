"use client";
import { useState } from "react";

export default function ReminderModal({
  onClose,
  playerId,
}: {
  onClose: () => void;
  playerId: string;
}) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");

  const handleSetReminder = async () => {
    const reminderTime = new Date(time).getTime();
    const currentTime = Date.now();
    const delay = reminderTime - currentTime;

    // ✅ Validate that time is in the future
    if (delay <= 0) {
      alert("Please select a future time for the reminder.");
      return;
    }

    console.log("Reminder set for:", new Date(time).toLocaleString());

    // setTimeout(async () => {
      console.log("Sending notification...");
      const res = await fetch("/api/oneSignal/send-notification", {
        method: "POST",
        body: JSON.stringify({ playerId, title, message }),
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();
      console.log("Notification Response:", data);
    // }, delay);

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
