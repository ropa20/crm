// app/routes/dashboard/page.tsx
"use client";
import { useEffect, useState } from "react";
import ReminderModal from "../components/reminderModal";
import { useEmployeeContext } from "../contexts/employeeContext";
import { initializeOneSignal } from "../lib/oneSignal";

const Dashboard = () => {
  // Replace with your actual employee ID from your authentication flow
  const { employeeId } = useEmployeeContext();
  
  const [reminders, setReminders] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const fetchReminders = async () => {
    const res = await fetch(`/api/reminders/get?employeeId=${employeeId}`);
    const data = await res.json();
    if (data.success) {
      setReminders(data.reminders);
    } else {
      console.error("❌ Error fetching reminders:", data.error);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, [employeeId]);

  return (
    <div className="container p-4">
      <h1 className="text-2xl font-bold">Employee Dashboard</h1>
      <button onClick={() => setShowModal(true)} className="bg-green-500 text-white p-2 rounded mt-4">
        Set Reminder
      </button>
      {/* @ts-ignore */}
      {showModal && <ReminderModal employeeId={employeeId} onClose={() => {
          setShowModal(false);
          fetchReminders(); // Refresh reminders after closing modal
      }} />}

      <h2 className="text-xl font-semibold mt-6">Reminder History</h2>
      <ul>
        {reminders.map((r) => (
          <li key={r._id}>
            {r.message} – {new Date(r.time).toLocaleString()}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Dashboard;
