"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDatabase,
  faEye,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "@/app/components/loader";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import StatusTab from "../components/statusTab";
import InterestedClientsModal from "../components/interestedClientModal";
import Pagination from "../components/pagination";
import { checkButtonVisibility } from "../utils/helperFunc";
import { leadFields, leadsFieldEdit, statusTabs } from "../dummy/leads";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import { usePersistentTab } from "../hooks/usePersistentTab";

// Types for our counts (adjust if needed)
interface Counts {
  [key: string]: number;
}

interface Option {
  value: string;
  label: string;
}

const statusOptions: string[] = [
  "ALL",
  "CONVERTED",
  "PAYMENT MODE",
  "INTERESTED",
  "NOT INTERESTED",
  "DNP",
  "FOLLOW UP",
  "SWITCH OFF",
  "CALL DISCONNECTED",
  "OTHERS",
  "TOTAL CALLS"
];
const courses = [
  { label: "BACHELORS", value: "BACHELORS" },
  { label: "MASTERS", value: "MASTERS" },
  { label: "MBA", value: "MBA" },
  { label: "MBBS", value: "MBBS" },
  { label: "MEDICAL", value: "MEDICAL" },
  { label: "SPOKEN ENGLISH", value: "SPOKEN ENGLISH" },
  { label: "IELTS COURSE", value: "IELTS COURSE" },
  { label: "TESTAS COURSE", value: "TESTAS COURSE" },
  { label: "GERMAN LANGUAGE COURSE", value: "GERMAN LANGUAGE COURSE" },
  { label: "WORKING VISA", value: "WORKING VISA" },
  { label: "OTHERS", value: "OTHERS" },
]
const options: Option[] = [
  { value: "ALL LEADS", label: "ALL LEADS" },
  { value: "EMPLOYEE LEADS", label: "EMPLOYEE LEADS" },
  { value: "WALKING LEADS", label: "WALKING LEADS" },
];
const categories = ["ASSIGNED", "UNASSIGNED"];
const columns = [
  { header: "Employee Name", accessor: "employeeName", type: "text" },
];
const types = ["GROUND", "WALKING"];

const columnsModal = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Created at", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "to.name", type: "text" },
  { header: "Assigned at", accessor: "to.assignedAt", type: "dateTime" },
  { header: "Status", accessor: "status", type: "text" },
];
const detailedColumns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  { header: "State", accessor: "state", type: "text", hideOnMobile: true },
  {
    header: "Called at",
    accessor: "calledAt",
    type: "dateTime",
  },
  { header: "Status", accessor: "status", type: "text" },
  { header: "Looking for", accessor: "course", type: "text" },
  { header: "Remark", accessor: "remark", type: "text" },
];
const LeadsPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // States
  const [contacts, setContacts] = useState<any[]>([]);
  const [leads, setleads] = useState<any>({}); // Assuming leads is an object with counts
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [counts, setCounts] = useState<Counts | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [showInterestedClients, setShowInterestedClients] = useState<boolean>(false);
  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [initialData, setInitialData] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageLimit, setPageLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const { activeTab, changeTab } = usePersistentTab("ALL LEADS");
  
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);

  // Filter States
  const [assigned, setAssigned] = useState<string>("");
  const [course, setCourse] = useState<string>("");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [calledAtDate, setCalledAtDate] = useState<string>("");
  const [selectedLeadCategory, setSelectedLeadCategory] = useState<string>("");
  // State to toggle detailed view columns
  const [detailedView, setDetailedView] = useState<boolean>(false);
  // --- API Calls ---

  // Fetch leads group and reverse data
  const fetchLeadsGroup = async () => {
    // setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/leads`);
      const data = response.data;
      const reversedData = Array.isArray(data) ? [...data].reverse() : [];
      setContacts(reversedData);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      // setLoading(false);
    }
  };

  // Fetch total by status (with category based on activeTab)
  const fetchTotalByStatus = async (page = 1, status: string, search: string) => {
    try {
      setLoading(true);
      let url = `/api/leads/student-leads/total?page=${page}&status=${status}&searchTerm=${search}&limit=${pageLimit}&assigned=${assigned}&assignId=${selectedEmployee}&date=${date}&calledAtDate=${calledAtDate}&course=${course}`;
      let response: any;
      if (activeTab === "EMPLOYEE LEADS") {
        url += "&category=GROUND";
        response = await axios.get(url);
      } else if (activeTab === "WALKING LEADS") {
        url += "&category=WALKING";
        response = await axios.get(url);
      }else if (activeTab === "ALL LEADS") {
        url += `&category=${selectedLeadCategory}`;
        response = await axios.get(url);
      }
      console.log("Fetching URL:", url); // Debug: Check the URL in console
      const { students, statusCounts, totalPages, totalCount } = response.data;
      setInterestedFollowClients(students);
      setTotalPages(totalPages);
  
      const mappedCounts: Counts = Object.entries(statusCounts).reduce(
        (acc: Counts, [key, count]) => {
          //@ts-ignore
          acc[key] = count;
          return acc;
        },
        {} as Counts
      );
      mappedCounts["ALL"] = totalCount;
      console.log("Mapped Counts:", mappedCounts, totalPages);
      setCounts(mappedCounts);
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    } finally {
      setLoading(false);
    }
  }; 

  // Fetch employee list for assignment dropdown
  const fetchEmployees = async () => {
    try {
      const response = await axios.get(`/api/employees`);
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Unexpected API response format");
      }
      const employeesData = response.data
        .map((employee: any) => {
          if (!employee.basicField?.email || !employee._id) return null;
          return {
            label: employee.basicField.email,
            value: employee._id,
          };
        })
        .filter(Boolean);
      setEmployees(employeesData);
    } catch (error: any) {
      console.error("Error fetching employees:", error.message);
      setError(error.message || "Failed to fetch employee list.");
    }
  };

  // Fetch detailed contact data for selected item (for editing)
  const fetchContactData = async () => {
    if (!selectedItem) return;
    setLoading(true);
    try {
      const response = await axios.get(`/api/leads/student-leads?id=${selectedItem._id}`);
      setInitialData(response.data);
    } catch (error) {
      console.error("Error fetching contact data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch clients by status (for modal detailed view)
  const fetchClientsByStatus = async (status: string, searchTerm = "", page: number) => {
    try {
      const databaseUrl = `/api/leads`;
      const response = await axios.get(databaseUrl);
      const databaseIds = response.data.database.map((db: any) => db._id);
      if (!databaseIds.length) {
        setInterestedFollowClients([]);
        return;
      }
      const clientUrl = `/api/leads/student-leads`;
      const payload = { databaseIds, status, searchTerm, page, limit: pageLimit };
      const clientResponse = await axios.post(clientUrl, payload);
      const clients = clientResponse.data.students || [];
      setInterestedFollowClients(clients);
    } catch (err) {
      console.error(`Error fetching ${status} clients:`, err);
      setError(`Failed to fetch ${status} clients.`);
    }
  };

  // --- useEffect Hooks ---
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTotalByStatus(1, "", "");
    }, 1000); // 500ms delay; adjust as needed
    return () => clearTimeout(timer);
  }, [activeTab]);
  
  useEffect(() => {
    fetchEmployees()
  }, [])
  useEffect(() => {
    fetchLeadsGroup();
    fetchTotalByStatus(currentPage, statusFilter, searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchContactData();
    fetchClientsByStatus(statusFilter, searchQuery, currentPage);
  }, [selectedItem, currentPage, searchQuery, statusFilter]);

  useEffect(() => {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
      fetchTotalByStatus(1, statusFilter, searchQuery);
      setCurrentPage(1);
    }, 500);
    setDebounceTimeout(timeoutId);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, statusFilter, assigned, selectedEmployee, date, selectedLeadCategory, calledAtDate, course]);

  // --- Handlers ---
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
      // No additional code here
    }, 500);
    setDebounceTimeout(timeoutId);
    fetchTotalByStatus(currentPage, statusFilter, query);
  };
  const handleDelete = async () => {
    console.log(selectedItem);
    
    if (selectedItem) {
      try {
        let url;
        if(activeTab === "EMPLOYEE LEADS")
          url = `/api/leads?id=${selectedItem._id}`;
        else
          url = `/api/leads/student-leads?id=${selectedItem._id}`
        await axios.delete(url);
        setContacts((prevContacts) =>
          prevContacts.filter(
            (contact) => contact._id !== selectedItem._id
          )
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchLeadsGroup();
      }
    }
  };
  const handleStatusFilter = (status: string) => {
    if (status === "ALL") {
      setStatusFilter("");
      fetchTotalByStatus(1, "", "");
    } else {
      setStatusFilter(status);
      fetchTotalByStatus(1, status, "");
    }
  };
  const handleSelectAll = (isChecked: boolean) => {
    if (isChecked) {
      const allIds = interestedFollowClients.map((item) => item._id);
      setSelectedRows(allIds);
    } else {
      setSelectedRows([]);
    }
  };

  const handleRowSelect = (isChecked: boolean, rowId: string) => {
    setSelectedRows((prevSelected) =>
      isChecked ? [...prevSelected, rowId] : prevSelected.filter((id) => id !== rowId)
    );
  };
  const handleInterestedClick = (status: string) => {
    setStatusFilter(status);
    // <-- Fix: also fetch data so the modal gets updated properly
    fetchTotalByStatus(1, status, searchQuery);
    setShowInterestedClients(true);
  };

  const handleCloseInterestedClientsModal = () => {
    setSearchQuery("");
    setCurrentPage(1);
    setIsEditing(false);
    setSelectedItem(null);
    setPageLimit(10);
    setShowInterestedClients(false);
  };
  // Assign employee to a lead
  const handleEmployee = async (empId: string, empName: string) => {
    console.log("Employee Details:", empId, empName);
    if (!selectedRows || selectedRows.length === 0) {
      console.warn("No selected rows to assign.");
      return;
    }
    const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const payload = { to: { id: empId, name: empName, assignedAt: istDate }, ids: selectedRows };
    try {
      const response = await axios.post(`/api/leads/student-leads/assign`, payload);
      if (response.status === 200) {
        fetchTotalByStatus(currentPage,statusFilter, searchQuery);
        setShowEmployeeModal(false);
        setSelectedRows([]);
      } else {
        console.error("Failed to assign employee:", response.statusText);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (selectedItem?._id) {
        delete data._id;
      }
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = data;
      const method = "PUT";
      const url = `/api/leads/student-leads?id=${selectedItem?._id}`;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const result = await response.json();
        alert("Data has been updated");
        setIsEditing(false);
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  const handleView = (item: any) => {
    if (activeTab === "EMPLOYEE LEADS")
      router.push(`/leadmanage/${item?.employeeId}`);
    else if (activeTab === "WALKING LEADS" || activeTab === "ALL LEADS")
      router.push(`/leadmanage/${item?.by?.employeeId}/${item?._id}`);
  };
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "leadmanage", "delete") && (
         <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
         </button>
      )}
    </>
  );

  const fetchLeadData = async () => {
    if (selectedItem) {
      setLoading(true);
      try {
        const response = await axios.get(`/api/leads/student-leads?id=${selectedItem._id}`);
        setInitialData(response.data);
      } catch (error) {
        console.error("Error fetching contact data:", error);
      } finally {
        setLoading(false);
      }
    }
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  useEffect(() => {
    fetchLeadData();
    fetchTotalByStatus(currentPage, statusFilter, searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, selectedItem, pageLimit]);

  useEffect(() => {
    fetchTotalByStatus(currentPage, statusFilter, searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, showInterestedClients]);

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchTotalByStatus(page, statusFilter, searchQuery);
    }
  };

  if (loading && !searchQuery) {
    return <Loader />;
  }

  return (
    <div className="container">
      {/* Heading */}
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Leads Management</div>
      </div>
      {/* Lead Type Tabs */}
      <div className="flex space-x-4 mt-10 px-4 md:gap-5 items-center">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => {
              changeTab(location.value);
              setCurrentPage(1);
              setTotalPages(0);
              setAssigned("")
              setInterestedFollowClients([]);
              setSearchQuery("");
              setSelectedEmployee("");
              setSelectedRows([]);
              setCourse("")
            }}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
              activeTab === location.value
                ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <div className="flex items-center justify-start gap-2">
              <div className="flex items-center justify-center w-8 h-8 bg-white rounded-full p-1">
                <FontAwesomeIcon
                  icon={faDatabase}
                  className="text-green-800 h-5 w-5"
                />
              </div>
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.label}
              </div>
            </div>
          </div>
        ))}
      </div>
      {activeTab === "EMPLOYEE LEADS" && (
        <>
          <div className="flex gap-4 mt-5 mx-4 w-1/2">
            {statusTabs.map((tab) => (
              <StatusTab
                key={tab.status}
                label={`${tab.label} (${counts ? counts[tab.status] || 0 : 0})`}
                onClick={() => handleInterestedClick(tab.status)}
                bgColor={tab.bgColor}
                hoverColor={tab.hoverColor}
              />
            ))}
          </div>
          <div className="my-5">
            <Table
              data={contacts}
              //@ts-ignore
              columns={columns}
              actions={renderActions}
              handleView={handleView}
              pagination="manual"
              itemsPerPage={pageLimit}
            />
          </div>
        </>
      )}
      {(activeTab === "WALKING LEADS" || activeTab === "ALL LEADS") && (
        <>
          <div className="flex space-x-4 overflow-x-auto p-2 mt-5 mx-4">
            {statusOptions.map((status) => {
              let statusColor = "bg-gray-300";
              if (status === "ALL")
                statusColor = "text-sm bg-yellow-500";
              if (status === "CONVERTED")
                statusColor =
                  "rounded-lg bg-parrotgreen text-deepblue text-sm font-medium hover:bg-green-100 hover:text-white";
              if (status === "PAYMENT MODE")
                statusColor =
                  "rounded-lg bg-green-800 text-green-900 text-sm font-medium hover:bg-green-400 hover:text-white";
              if (status === "INTERESTED")
                statusColor =
                  "rounded-lg bg-green-500 text-green-900 text-sm font-medium hover:bg-green-900 hover:text-white";
              if (status === "NOT INTERESTED")
                statusColor =
                  "rounded-lg bg-red-500 text-red-900 text-sm font-medium hover:bg-red-900 hover:text-white";
              if (status === "DNP")
                statusColor =
                  "rounded-lg bg-orange-600 text-orange-900 text-sm font-medium hover:bg-orange-700 hover:text-white";
              if (status === "FOLLOW UP")
                statusColor =
                  "rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white";
              if (status === "SWITCH OFF")
                statusColor =
                  "rounded-lg bg-blue-400 text-deepblue text-sm font-medium hover:bg-blue-600 hover:text-white";
              if (status === "CALL DISCONNECTED")
                statusColor =
                  "rounded-lg bg-purple-400 text-purple-700 text-sm font-medium hover:bg-purple-600 hover:text-white";
              if (status === "OTHERS")
                statusColor =
                  "rounded-lg bg-teal-500 text-teal-800 text-sm font-medium hover:bg-teal-700 hover:text-white";
              if (status === "TOTAL CALLS")
                statusColor =
                  "rounded-lg bg-green-800 text-green-200 text-sm font-medium hover:bg-green-700 hover:text-white";
              const countToShow = counts?.[status] || 0;
              return (
                <button
                  key={status}
                  className={`px-1 py-1 rounded-lg text-white ${statusColor} ${
                    statusFilter === status ? "ring-2 ring-offset-1 ring-deepblue" : ""
                  }`}
                  onClick={() => handleStatusFilter(status)}
                >
                  {status} ({countToShow})
                </button>
              );
            })}
          </div>
          <div className="my-4 flex flex-nowrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Name or Mobile or Employee"
              className="border p-1 w-1/6 rounded-lg text-sm"
            />

            <div className="relative w-1/6">
              <select
                className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
                value={assigned || ""}
                onChange={(e) => setAssigned(e.target.value)}
              >
                <option value="" label="Assigned/Unassigned" />
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {assigned && (
                <button
                  onClick={() => setAssigned("")}
                  className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
                  type="button"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="relative w-1/6">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="px-2 py-2 pr-8 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              {date && (
                <button
                  onClick={() => setDate("")}
                  className="absolute top-1/2 right-2 transform -translate-y-1/2 text-gray-500 text-lg"
                  type="button"
                >
                  ×
                </button>
              )}
            </div>

            <div className="relative w-1/6">
              <select
                className={`border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none ${
                  selectedEmployee ? "pr-8 appearance-none" : "pr-4"
                } text-sm`}
                value={selectedEmployee || ""}
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                <option value="" label="Select Employee" />
                {employees?.map((employee) => (
                  <option key={employee.value} value={employee.value}>
                    {employee.label}
                  </option>
                ))}
              </select>
              {selectedEmployee && (
                <button
                  onClick={() => setSelectedEmployee("")}
                  className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
                  type="button"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="relative w-1/6">
              <select
                className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
                value={course || ""}
                onChange={(e) => setCourse(e.target.value)}
              >
                <option value="" label="Looking For" />
                {courses.map((course) => (
                  <option key={course.value} value={course.value}>
                    {course.value}
                  </option>
                ))}
              </select>
              {course && (
                <button
                  onClick={() => setCourse("")}
                  className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
                  type="button"
                >
                  ✕
                </button>
              )}
            </div>
            {activeTab === "ALL LEADS" && <div className="relative w-1/6">
          <select
            className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
            value={selectedLeadCategory || ""}
            onChange={(e) => setSelectedLeadCategory(e.target.value)}
          >
            <option value="" label="Lead Category" />
            {types.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {selectedLeadCategory && (
            <button
              onClick={() => setSelectedLeadCategory("")}
              className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
              type="button"
            >
              ✕
            </button>
          )}
            </div>}
          </div>
        {/* Button Group for Actions */}
          <div className="flex space-x-4 items-center mb-5">
          <button
            disabled={selectedRows.length <= 0}
            className={`mx-4 py-2 px-4 rounded-lg ${
              selectedRows.length > 0 ? "bg-purple-500 text-white" : "bg-gray-200 text-gray-300"
            }`}
            onClick={openEmployeeSelectModal}
          >
            Assign to Employee
          </button>
            <button
              className="mx-4 py-2 px-4 rounded-lg bg-purple-500 text-white hover:bg-purple-800"
              onClick={() => setDetailedView((prev) => !prev)}
            >
              {detailedView ? "Leads view" : "Employee detailed view"}
            </button>

            {detailedView && (
              <div className="relative w-1/6">
                <span className="text-sm">Called At Date</span>
                <input
                  type="date"
                  value={calledAtDate}
                  onChange={(e) => setCalledAtDate(e.target.value)}
                  className="px-2 py-2 pr-8 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                {calledAtDate && (
                  <button
                    onClick={() => setCalledAtDate("")}
                    className="absolute top-1/2 right-2 transform -translate-y-1/2 text-gray-500 text-lg"
                    type="button"
                  >
                    ×
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="my-5">
            <Table
              data={interestedFollowClients}
              //@ts-ignore
              columns={detailedView ? detailedColumns : columnsModal}
              actions={renderActions}
              handleView={handleView}
              pagination="manual"
              itemsPerPage={pageLimit}
              checkboxEnabled={true}
              //@ts-ignore
              db={currentPage - 1}
              //@ts-ignore
              handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              onPageLimitChange={(limit: number) => {
                setPageLimit(limit);
                setCurrentPage(1);
              }}
              pageLimit={pageLimit}
            />
          </div>
        </>
      )}
      {showInterestedClients && (
        <InterestedClientsModal
          isVisible={showInterestedClients}
          onClose={handleCloseInterestedClientsModal}
          searchQuery={searchQuery}
          onSearch={handleSearch}
          //@ts-ignore
          data={interestedFollowClients}
          selectedItem={selectedItem}
          setCurrentPage={setCurrentPage}
          setPageLimit={setPageLimit}
          setSelectedItem={setSelectedItem}
          isEditing={isEditing}
          onEditToggle={setIsEditing}
          initialData={initialData}
          contactFields={leadFields}
          //@ts-ignore
          contactFieldsEdit={leadsFieldEdit}
          onSubmit={handleFormSubmit}
          onPageChange={handlePageChange}
          currentPage={currentPage}
          totalPages={totalPages}
          pageLimit={pageLimit}
          columns={columnsModal}
        />
      )}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
      <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        handleEmployee={handleEmployee}
      />
    </div>
  );
};

export default LeadsPage;
