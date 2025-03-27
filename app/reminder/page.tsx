// @ts-nocheck
"use client";

import { useEffect, useState } from "react";
import { useEmployeeContext } from "../contexts/employeeContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faTrash, faCheckCircle, faTimesCircle, faSave, faTimes, faUser } from "@fortawesome/free-solid-svg-icons";

export default function EmployeeDashboard() {
  const [reminders, setReminders] = useState([]);
  const { employeeId, role } = useEmployeeContext();
  const [editingReminder, setEditingReminder] = useState(null);
  const [editData, setEditData] = useState({ message: "", time: "" });
  const [employeeNames, setEmployeeNames] = useState({}); // Store employee names

  const fetchReminders = async () => {
    try {
      const queryParam = role === "ADMIN" ? "" : `?employeeId=${employeeId}`;
      const response = await fetch(`/api/reminders/get${queryParam}`);
      
      const data = await response.json();
      if (data.success) {
        setReminders(data.reminders);
        fetchEmployeeNames(data.reminders);
      }
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };  

  const fetchEmployeeNames = async (remindersList) => {
    const uniqueEmployeeIds = [...new Set(remindersList.map(reminder => reminder.employeeId))];
    const namesMap = {};
  
    await Promise.all(
      uniqueEmployeeIds.map(async (id) => {
        try {
          const response = await fetch(`/api/employees?id=${id}`);
          const data = await response.json();
  
          if (data.success && data.basicField) {
            namesMap[id] = data.basicField.name;
          }
        } catch (error) {
          console.error(`Error fetching employee name for ${id}:`, error);
        }
      })
    );
  
    setEmployeeNames(namesMap);
  };  

  useEffect(() => {
    fetchReminders(); // Initial fetch
  }, [employeeId]);

  const handleEdit = (reminder) => {
    setEditingReminder(reminder._id);
    setEditData({ message: reminder.message, time: reminder.time });
  };

  const handleCancelEdit = () => {
    setEditingReminder(null);
    setEditData({ message: "", time: "" });
  };

  const handleSaveEdit = async (id) => {
    try {
      const response = await fetch(`/api/reminders?id=${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });

      if (response.ok) {
        setEditingReminder(null);
        fetchReminders(); // Refresh reminders
      }
    } catch (error) {
      console.error("Error updating reminder:", error);
    }
  };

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

  return (
    <div className="container mt-10 p-6">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">📌 Reminders</h2>

      {reminders.length === 0 ? (
        <p className="text-gray-500">No reminders found.</p>
      ) : (
        <ul className="space-y-4">
          {reminders.map((reminder) => (
            <li key={reminder._id} className="p-4 border rounded-lg shadow-md bg-gray-50 flex justify-between items-center">
              {editingReminder === reminder._id ? (
                <div className="flex flex-col gap-2 w-1/2">
                  <input
                    type="text"
                    value={editData.message}
                    onChange={(e) => setEditData({ ...editData, message: e.target.value })}
                    className="border px-3 py-2 rounded-lg w-full text-gray-800"
                    placeholder="Enter message"
                  />
                  <input
                    type="datetime-local"
                    value={editData.time}
                    onChange={(e) => setEditData({ ...editData, time: e.target.value })}
                    className="border px-3 py-2 rounded-lg w-full text-gray-800"
                  />
                </div>
              ) : (
                <div>
                  <p className="font-medium text-lg">{reminder.message}</p>
                  <p className="text-sm text-gray-600">🕒 {new Date(reminder.time).toLocaleString()}</p>
                  <p
                    className={`text-sm mt-1 font-semibold ${
                      reminder.notified ? "text-green-600" : "text-yellow-600"
                    }`}
                  >
                    {reminder.notified ? (
                      <span className="flex items-center gap-1 text-green-600">
                        <FontAwesomeIcon icon={faCheckCircle} className="h-5 w-5 text-green-500" /> Notified
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-yellow-600">
                        <FontAwesomeIcon icon={faTimesCircle} className="h-5 w-5 text-yellow-500" /> Pending
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-blue-600 font-semibold mt-2">
                    <FontAwesomeIcon icon={faUser} className="h-5 w-5 text-deepblue" /> {employeeNames[reminder.employeeId] || "Loading Employee Name..."}
                  </p>
                </div>
              )}

              <div className="flex space-x-2">
                {editingReminder === reminder._id ? (
                  <>
                    <button
                      onClick={() => handleSaveEdit(reminder._id)}
                      className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-1"
                    >
                      <FontAwesomeIcon icon={faSave} />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="px-3 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition flex items-center gap-1"
                    >
                      <FontAwesomeIcon icon={faTimes} />
                    </button>
                  </>
                ) : (
                  <>
                    {/* <button
                      onClick={() => handleEdit(reminder)}
                      className="p-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex items-center gap-1"
                    >
                      <FontAwesomeIcon icon={faEdit} />
                    </button> */}
                    <button
                      onClick={() => handleDelete(reminder._id)}
                      className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition flex items-center gap-1"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
