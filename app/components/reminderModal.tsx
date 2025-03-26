"use client";
import { useState } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";

interface ReminderModalProps {
  onClose: () => void;
}

const ReminderModal: React.FC<ReminderModalProps> = ({ onClose }) => {
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");
  const { employeeId } = useEmployeeContext();

  const handleSetReminder = async () => {
    if(employeeId)
    {
      if (!message.trim() || !time) {
        alert("Please fill in all fields.");
        return;
      }
      console.log(time);
      
      const res = await fetch("/api/reminders/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, message, time }),
      });
      const data = await res.json();
      if (data.success) {
        console.log("✅ Reminder set!", data.reminderId);
      } else {
        console.error("❌ Error setting reminder:", data.error);
      }
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg w-96">
        <h2 className="text-xl font-bold mb-4">Set Reminder</h2>
        <input
          type="text"
          placeholder="Reminder Message"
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
        <button onClick={handleSetReminder} className="bg-blue-500 text-white p-2 rounded">
          Set Reminder
        </button>
        <button onClick={onClose} className="ml-2 bg-gray-200 text-gray-700 p-2 rounded">
          Cancel
        </button>
      </div>
    </div>
  );
};

export default ReminderModal;
