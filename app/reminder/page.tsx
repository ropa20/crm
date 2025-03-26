"use client"
import { useEffect, useState } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";

const POLLING_INTERVAL = 60 * 1000; // Poll every 60 seconds

export default function EmployeeDashboard() {
  const [reminders, setReminders] = useState([]);
  const { employeeId } = useEmployeeContext();

  const fetchReminders = async () => {
    try {
      const response = await fetch(`/api/reminders/poll?employeeId=${employeeId}`);

      if (response.ok) {
        const data = await response.json();
        if (data.length > 0) {
          setReminders(data);
          alert("You have a new reminder!"); // Basic notification
        }
      }
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };

  useEffect(() => {
    fetchReminders(); // Initial fetch
    const interval = setInterval(fetchReminders, POLLING_INTERVAL);

    return () => clearInterval(interval); // Cleanup on unmount
  }, [employeeId]);

  return (
    <div className="container">
      <h2>Employee Dashboard</h2>
      <ul>
        {reminders.map((reminder) => (
          //@ts-ignore
          <li key={reminder._id}>{reminder.text} - {new Date(reminder.reminderTime).toLocaleString()}</li>
        ))}
      </ul>
    </div>
  );
}
