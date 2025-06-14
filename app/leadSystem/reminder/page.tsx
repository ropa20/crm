// @ts-nocheck

"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useEmployeeContext } from "../../contexts/employeeContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrash,
  faCheckCircle,
  faTimesCircle,
  faUser,
  faTimes,
  faPhone,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Loader from "../../components/loader";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import apiClient from "../../utils/apiClient";

const types = [
  { value: true, label: "SEEN" },
  { value: false, label: "UNSEEN" },
];
const ReminderPageContent = () => {
  const router = useRouter();
  const [reminders, setReminders] = useState([]);
  const { employeeId, role } = useEmployeeContext();
  const [employeeNames, setEmployeeNames] = useState({});
  const [employees, setEmployees] = useState([]); // List of employees for dropdown
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [employeeFilter, setEmployeeFilter] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [notified, setNotified] = useState(null);

  const fetchReminders = async (page = currentPage, limit = pageLimit) => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (role !== "ADMIN" && employeeId) {
        params.employeeId = employeeId;
      }
      if (searchTerm.trim()) {
        params.searchTerm = searchTerm.trim();
      }
      if (employeeFilter.trim()) {
        params.employeeId = employeeFilter.trim();
      }
      if (dateFilter.trim()) {
        params.date = dateFilter.trim();
      }
      // Check if notified is not null before using .trim()
      if (notified !== null && notified.toString().trim()) {
        params.notified = notified.toString().trim();
      }
      const response = await apiClient.get(
        `/api/reminders/get?page=${page}&limit=${limit}`,
        { params }
      );
      if (response.data) {
        setReminders(response.data.reminders);
        setTotalPages(response.data.totalPages);
      }
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
    setLoading(false);
  };  

  const fetchEmployees = async () => {
    try {
      const response = await apiClient.get("/api/employees");
      if (response.data) {
        setEmployees(response.data);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchReminders(currentPage, pageLimit);
      fetchEmployees();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [employeeId, role, searchTerm, employeeFilter, dateFilter, currentPage, pageLimit, notified]);

  useEffect(() => {
    fetchEmployeeNames(reminders);
  }, [reminders]);

  const fetchEmployeeNames = async (remindersList) => {
    const uniqueEmployeeIds = [...new Set(remindersList.map((reminder) => reminder.employeeId))];
    const namesMap = {};

    await Promise.all(
      uniqueEmployeeIds.map(async (id) => {
        try {
          const response = await apiClient.get(`/api/employees`, {
            params: { id },
          });

          const data = response.data;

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

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      fetchReminders(page, pageLimit);
    }
  };

  const handleView = async (reminder) => {
    try {
      const { data } = await apiClient.get(`/api/reminders/entity-check?id=${reminder._id}`);

      if (data?.entityType === "lead") {
        router.push(`/leadSystem/reminder/${reminder.entityId}`);
      } else if (data?.entityType === "business") {
        router.push(`/leadSystem/b2b/${reminder.entityId}`);
      } else {
        alert("Entity not found for this reminder.");
      }
    } catch (error) {
      console.error("Error checking entity type:", error);
      alert("Failed to identify entity type.");
    }
  };

  if (loading && !searchTerm) return <Loader />;

  return (
  <div className="container mx-auto mt-6 p-4">
    <h2 className="text-2xl font-bold mb-4 text-gray-800 mx-2">📌 Reminders</h2>

    {/* Filters */}
    <div className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap gap-3 mb-5 mx-2">
      
      {/* Search Input */}
      <div className="relative flex flex-col w-full md:w-64">
        <label className="text-gray-700 text-xs md:text-sm mb-1">Search</label>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Name or Number"
          className="border p-2 rounded-md text-xs md:text-sm pr-8"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            className="absolute right-3 top-8 text-gray-500 hover:text-black text-xs md:text-sm"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        )}
      </div>

      {/* Seen/Unseen Filter */}
      <div className="relative flex flex-col w-full md:w-64">
        <label className="text-gray-700 text-xs md:text-sm mb-1">Seen/Unseen</label>
        <select
          value={notified}
          onChange={(e) => setNotified(e.target.value)}
          className="border p-2 rounded-md text-xs md:text-sm w-full"
        >
          <option value="">All</option>
          {types.map((type, index) => (
            <option key={index} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      {/* Employee Filter (Only for Admin) */}
      {role === "ADMIN" && (
        <div className="relative flex flex-col w-full md:w-64">
          <label className="text-gray-700 text-xs md:text-sm mb-1">Filter by Employee</label>
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="border p-2 rounded-md text-xs md:text-sm w-full"
          >
            <option value="">All Employees</option>
            {employees.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.basicField.name}
              </option>
            ))}
          </select>
          {employeeFilter && (
            <button
              onClick={() => setEmployeeFilter("")}
              className="absolute right-3 top-8 text-gray-500 hover:text-red-500 text-xs md:text-sm"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          )}
        </div>
      )}

      {/* Date Filter */}
      <div className="relative flex flex-col w-full md:w-64">
        <label className="text-gray-700 text-xs md:text-sm mb-1">Filter by Date</label>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="border p-2 rounded-md text-xs md:text-sm w-full pr-8"
        />
        {dateFilter && (
          <button
            onClick={() => setDateFilter("")}
            className="absolute right-3 top-8 text-gray-500 hover:text-red-500 text-xs md:text-sm"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        )}
      </div>
    </div>

    {/* Reminders List */}
    {reminders.length === 0 ? (
      <p className="text-gray-500 text-center text-sm mx-2">No reminders found.</p>
    ) : (
      <ul className="space-y-3 mx-2">
        {reminders.map((reminder, index) => (
          <li
            key={reminder._id}
            className="p-4 border rounded-lg shadow-md bg-white flex justify-between items-center transition-transform hover:scale-[1.02] text-xs md:text-sm"
          >
            {/* Reminder Details */}
            <div onClick={() => handleView(reminder)} className="cursor-pointer w-full">
              <p className="font-semibold text-gray-900">
                {(currentPage - 1) * 10 + (index + 1)}. {reminder.message}
              </p>
              <p className="text-gray-500 mt-1">🕒 {(() => {
                const [datePart, timePart] = reminder.time.split("T");
                const formattedDate = datePart.split("-").reverse().join("-");
                return `${formattedDate}, ${timePart}`;
              })()}
              </p>
              <p
                className={`text-sm font-semibold flex items-center gap-1 ${
                  reminder.notified ? "text-green-600" : "text-yellow-600"
                }`}
              >
                <FontAwesomeIcon icon={reminder.notified ? faCheckCircle : faTimesCircle} />
                {reminder.notified ? "Seen" : "Unseen"}
              </p>
              <p className="text-blue-500 font-semibold mt-2 flex items-center gap-1">
                <FontAwesomeIcon icon={faUser} />
                {employeeNames[reminder.employeeId] || "Loading..."}
              </p>
              
              {/* Lead Details */}
              {reminder.lead && (
                <div className="mt-2 space-y-1">
                  <p className="text-gray-700 flex items-center gap-2">
                    <FontAwesomeIcon icon={faUser} className="text-gray-500" />
                    <span className="font-medium">Lead Name:</span> {reminder.lead.name}
                  </p>
                  <p className="text-gray-700 flex items-center gap-2">
                    <FontAwesomeIcon icon={faPhone} className="text-gray-500" />
                    <span className="font-medium">Phone:</span> {reminder.lead.phoneNumber}
                  </p>
                </div>
              )}
            </div>

            {/* Delete Button */}
            <button
              onClick={() => handleDelete(reminder._id)}
              className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition text-xs md:text-sm"
            >
              <FontAwesomeIcon icon={faTrash} />
            </button>
          </li>
        ))}
      </ul>
    )}

    {/* Pagination */}
    <div className="mt-4">
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onPageLimitChange={(limit: number) => {
          setPageLimit(limit);
          changePage(1);
        }}
        pageLimit={pageLimit}
      />
    </div>
  </div>
  );
}
const ReminderPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ReminderPageContent />
    </Suspense>
  );
};
export default ReminderPage;