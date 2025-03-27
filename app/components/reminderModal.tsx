"use client";
import { useState } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";

interface ReminderModalProps {
  onClose: () => void;
  onSave: (reminder: any) => void;
}

const ReminderModal: React.FC<ReminderModalProps> = ({ onClose, onSave }) => {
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
      let reminder= {employeeId, message, time}
      onSave(reminder)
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
    <div className="bg-white p-6 rounded-lg w-96 shadow-lg">
      <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center justify-center">
        📝 Set Reminder
      </h2>
      
      <div className="space-y-3">
        {/* Message Input */}
        <div>
          <label className="block text-gray-700 font-medium">Reminder Message</label>
          <input
            type="text"
            placeholder="Enter reminder message..."
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {/* Date-Time Input */}
        <div>
          <label className="block text-gray-700 font-medium">Reminder Time</label>
          <input
            type="datetime-local"
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 mt-5">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
        >
          Cancel
        </button>
        <button
          onClick={handleSetReminder}
          className="px-4 py-2 bg-deepblue text-white rounded-lg hover:bg-parrotgreen transition"
        >
          Set Reminder
        </button>
      </div>
    </div>
  </div>
  );
};

export default ReminderModal;
