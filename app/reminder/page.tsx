// @ts-nocheck
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useEmployeeContext } from "../contexts/employeeContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faCheckCircle, faTimesCircle, faUser } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";

export default function EmployeeDashboard() {
  const router = useRouter();
  const [reminders, setReminders] = useState([]);
  const { employeeId, role } = useEmployeeContext();
  const [employeeNames, setEmployeeNames] = useState({});

  const fetchReminders = async () => {
    try {
      const queryParam = role === "ADMIN" ? "" : `?employeeId=${employeeId}`;
      const response = await axios.get(`/api/reminders/get${queryParam}`);
      const data =  response.data;

      if (data) {
        setReminders(data.reminders);
        fetchEmployeeNames(data.reminders);
      }
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };

  // useEffect(()=>{fetchEmployeeNames(reminders)}, [])

  const fetchEmployeeNames = async (remindersList) => {
    const uniqueEmployeeIds = [...new Set(remindersList.map((reminder) => reminder.employeeId))];
    const namesMap = {};
  
    await Promise.all(
      uniqueEmployeeIds.map(async (id) => {
        try {
          const response = await axios.get(`/api/employees`, {
            params: { id },
          });
  
          const data = response.data;
  
          // Skip corrupted/missing employee data
          if (data && data.basicField && data.basicField.name) {
            namesMap[id] = data.basicField.name;
          } else {
            console.warn(`Skipping employeeId ${id} due to missing/corrupted data`);
          }
        } catch (error) {
          console.error(`Error fetching employee name for ${id}:`, error);
        }
      })
    );
  
    setEmployeeNames((prevNames) => ({ ...prevNames, ...namesMap }));
  };
   
  useEffect(() => {
    fetchReminders();
  }, [employeeId]);

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`/api/reminders?id=${id}`, { method: "DELETE" });
      if (response.ok) {
        setReminders(reminders.filter((reminder) => reminder._id !== id));
      }
    } catch (error) {
      console.error("Error deleting reminder:", error);
    }
  };
  const handleView = (id: any) => {
    router.push(`/reminder/${id}`);
  };
  return (
    <div className="container mx-auto mt-10 p-6">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">📌 Reminders</h2>

      {reminders.length === 0 ? (
        <p className="text-gray-500 text-center">No reminders found.</p>
      ) : (
        <ul className="space-y-4">
          {reminders.map((reminder) => (
            <li
              key={reminder._id}
              className="p-5 border rounded-xl shadow-lg bg-white flex justify-between items-center transition-transform hover:scale-[1.02]"
            >
              <div onClick={()=>handleView(reminder.leadId)}>
                <p className="font-semibold text-lg text-gray-900">{reminder.message}</p>
                <p className="text-sm text-gray-500 mt-1">🕒 {reminder.time.replace("T", ", ")}</p>

                <p
                  className={`text-sm mt-2 font-semibold flex items-center gap-1 ${
                    reminder.notified ? "text-green-600" : "text-yellow-600"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={reminder.notified ? faCheckCircle : faTimesCircle}
                    className={`h-4 w-4 ${
                      reminder.notified ? "text-green-500" : "text-yellow-500"
                    }`}
                  />
                  {reminder.notified ? "Seen" : "Unseen"}
                </p>

                <p className="text-sm text-blue-500 font-semibold mt-3 flex items-center gap-2">
                  <FontAwesomeIcon icon={faUser} className="h-5 w-5 text-blue-400" />
                  {employeeNames[reminder.employeeId] || "Loading Employee Name..."}
                </p>
              </div>

              <button
                onClick={() => handleDelete(reminder._id)}
                className="p-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                title="Delete Reminder"
              >
                <FontAwesomeIcon icon={faTrash} className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
