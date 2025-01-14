"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import DeleteModal from "../components/deletemodel";
import { useEmployeeContext } from "../contexts/employeeContext";
import Loader from "../components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDatabase, faFilter } from "@fortawesome/free-solid-svg-icons";
import InterestedClientsModal from "../components/interestedClientModal";
import { contactFields } from "../dummy/database";

interface DatabaseItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
  };
}

const options = [
  { value: "DATABASE LEADS", label: "DATABASE" },
  { value: "GROUND LEADS", label: "LEADS" },
];
const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned At", accessor: "employee.assignedAt", type: "dateTime" },
];

const DatabasePage = () => {
  const router = useRouter();
  const { employeeId, fetchEmployeeId } = useEmployeeContext();

  const [database, setDatabase] = useState<DatabaseItem[]>([]);
  const [clientsByStatus, setClientsByStatus] = useState({
    INTERESTED: { clients: [], total: 0 },
    "FOLLOW UP": { clients: [], total: 0 },
    TRANSFER: { clients: [], total: 0 },
  });
  const [counts, setCounts] = useState({
    interested: 0,
    followUp: 0,
    transfer: 0,
  });
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [filteredDatabase, setFilteredDatabase] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("INTERESTED");
  const [showClientsModal, setShowClientsModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("DATABASE LEADS");
  const [showFilter, setShowFilter] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState(false)
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [initialData, setInitialData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const contactFieldsEdit = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
    },
    {
      label: "Email",
      name: "email",
      type: "text",
      placeholder: "Email",
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
      placeholder: "Mobile",
    },
    {
      label: "State",
      name: "state",
      type: "text",
      placeholder: "State",
    },
    {
      label: "Status",
      name: "status",
      type: "select",
      options: [
        { label: "INTERESTED", value: "INTERESTED" },
        { label: "NOT INTERESTED", value: "NOT INTERESTED" },
        { label: "DNP", value: "DNP" },
        { label: "FOLLOW UP", value: "FOLLOW UP" },
        { label: "SWITCH OFF", value: "SWITCH OFF" },
        { label: "CALL DISCONNECTED", value: "CALL DISCONNECTED" },
        { label: "OTHERS", value: "OTHERS" },
      ],
    },
    {
      label: "Looking for",
      name: "course",
      type: "select",
      options: [
        { label: "UG", value: "UG" },
        { label: "PG", value: "PG" },
      ],
    },
    {
      label: "Remark",
      name: "remark",
      type: "textarea",
      placeholder: "Remark",
    },
    {
      label: "Transfer to",
      name: "transferTo.id",
      type: "select",
      options: employees, // Ensure `employees` is an array
    },
  ];
  // Fetch all databases for the employee
  const fetchDatabase = async () => {
    setLoading(true);
    try {
      if (employeeId) {
        let url = `/api/database?employeeId=${employeeId}`;

        if (activeTab === "GROUND LEADS") {
          url = `/api/leads?employeeId=${employeeId}`;
        }

        const response = await axios.get(url);
        setDatabase(response?.data);
        setFilteredDatabase(response?.data);
      }
    } catch (err) {
      console.error("Error fetching database:", err);
      setError("Failed to fetch database.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch clients by status
  const fetchClientsByStatus = async (status: string, searchTerm = "", page: number) => {
    try {
      if (!employeeId) return;

      // Determine the correct database URL
      const databaseUrl =
        activeTab === "GROUND LEADS"
          ? `/api/leads?employeeId=${employeeId}`
          : `/api/database?employeeId=${employeeId}`;

      // Fetch database IDs
      const response = await axios.get(databaseUrl);
      const databaseIds = response?.data.map((db: DatabaseItem) => db._id);

      if (!databaseIds.length) {
        setClientsByStatus((prev) => ({
          ...prev,
          [status]: { clients: [], total: 0 },
        }));
        return;
      }
      // Construct client URL with multiple database IDs
      const clientUrl =
        activeTab === "GROUND LEADS"
          ? `/api/leads/student-leads`
          : `/api/database/student-database`;

      // Ensure payload is properly structured
      const payload = {
        databaseIds,
        status,
        searchTerm,
        page
      };

      const clientResponse = await axios.post(clientUrl, payload);

      // Parse and set the clients
      const clients = clientResponse?.data?.students || [];
      setClientsByStatus((prev) => ({
        ...prev,
        [status]: {
          clients,
          total: clientResponse?.data?.totalCount,
        },
      }));
    } catch (err) {
      console.error(`Error fetching ${status} clients:`, err);
      setError(`Failed to fetch ${status} clients.`);
    }
  };

  // Unified click handler for statuses
  const handleStatusClick = (status: string) => {
    setStatusFilter(status);
    fetchClientsByStatus(status, searchQuery, currentPage);
    setShowClientsModal(true);
  };

  // Close modal
  const handleCloseModal = () => {
    setShowClientsModal(false);
    setSearchQuery("");
  };

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchClientsByStatus(statusFilter, query, currentPage);
  };
  const fetchContactData = async () => {
    if (selectedItem) {
      setLoading(true); // Set loading true when fetching contact data
      try {
        const response = await axios.get(`/api/database/student-database?id=${selectedItem?._id}`);
        setInitialData(response.data);
      } catch (error) {
        console.error("Error fetching contact data:", error);
      } finally {
        setLoading(false); // Set loading to false after contact data is fetched
      }
    }
  };
  const handleView = (item: any) => {
    if (activeTab === "GROUND LEADS") {
      router.push(`/mydatabaseleads/myleads/${item._id}`);
    } else {
      router.push(`/mydatabaseleads/mydatabase/${item._id}`);
    }
  };
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (selectedItem?._id) {
        delete data._id;
      }
      // Check if transferTo.id exists in the data
      if (data.transferTo?.id) {
        try {
          // Fetch employee details using transferTo.id
          const employeeResponse = await fetch(`/api/employees?id=${data.transferTo.id}`);
          if (employeeResponse.ok) {
            const employeeData = await employeeResponse.json();
            // Update transferTo.name with the employee's name
            data.transferTo.name = employeeData?.basicField?.name;
            fetchContactData()
          } else {
            console.error("Error fetching employee details:", await employeeResponse.json());
            return; // Stop submission if fetching employee fails
          }
        } catch (error) {
          console.error("Error fetching employee details:", error);
          return; // Stop submission if there's an error
        }
      }
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      data.transferAt= createdAt
      const payload = data;
      const method = "PUT";
      const url = `/api/database/student-database?id=${selectedItem?._id}`;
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
        setIsEditing(false)
        // setSelectedItem(null)
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };
  const handleViewStudent = (item: any) => {
    router.push(`/mydatabase/${item.databaseId}/${item._id}`);
  };

  useEffect(() => {
    fetchEmployeeId();
  }, []);
  useEffect(() => { 
    fetchContactData();
    fetchClientsByStatus(statusFilter, searchQuery, currentPage)
  }, [!isEditing, selectedItem]);
  useEffect(() => {
    if (employeeId) {
      fetchDatabase();
    }
  }, [employeeId, activeTab]);

  useEffect(() => {
    fetchClientsByStatus("INTERESTED", searchQuery, currentPage);
    fetchClientsByStatus("FOLLOW UP", searchQuery, currentPage);
    fetchClientsByStatus("TRANSFER", searchQuery, currentPage);
  }, [employeeId, activeTab, currentPage, searchQuery]);

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchClientsByStatus(statusFilter, searchQuery, page);
    }
  }; 
  if (loading) {
    return <Loader />;
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <h1 className="md:text-3xl text-lg text-deepblue w-full">My Database</h1>
      </div>
      <div className="flex space-x-4 mt-10 px-4 md:gap-5 items-center">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => {
              setActiveTab(location.value);
              setShowFilter(false);
            }}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
              activeTab === location.value
                ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <div className="flex items-center justify-start gap-2">
              <div className="flex items-center justify-center w-8 h-8 bg-white rounded-full p-1">
                <FontAwesomeIcon icon={faDatabase} className="text-green-800 h-5 w-5" />
              </div>
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.label}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-1 mx-4 mt-5 cursor-pointer" onClick={() => setShowFilter(!showFilter)}>
        <FontAwesomeIcon icon={faFilter} className="text-green-800 h-5 w-5" />
        <div className="underline">{showFilter ? "Hide Summary" : "Show Summary"}</div>
      </div>
      {showFilter && (
        <div className="flex w-1/2 mt-5 mx-5 gap-4">
          {["INTERESTED", "FOLLOW UP", "TRANSFER"].map((status) => (
            <div
              key={status}
              onClick={() => handleStatusClick(status)}
              className={`px-5 py-2 rounded-lg ${
                status === "INTERESTED"
                  ? "bg-green-400 hover:bg-green-900"
                  : status === "FOLLOW UP"
                  ? "bg-red-400 hover:bg-red-500"
                  : "bg-purple-400 hover:bg-purple-500"
              } text-white text-sm font-medium shadow-md cursor-pointer`}
            >
              {/* @ts-ignore */}
              Total {status} ({clientsByStatus[status]?.total || 0})
            </div>
          ))}
        </div>
      )}

      <div className="my-5 px-2">
      {/* @ts-ignore */}
        <Table data={filteredDatabase} columns={columns} onRowClick={handleView} />
      </div>

      {showClientsModal && (
        <InterestedClientsModal
        isVisible={showClientsModal}
        onClose={handleCloseModal}
        searchQuery={searchQuery}
        onSearch={handleSearch}
        //@ts-ignore
        data={clientsByStatus[statusFilter]?.clients}
        selectedItem={selectedItem}
        setSelectedItem={setSelectedItem}
        isEditing={isEditing}
        onEditToggle={setIsEditing}
        initialData={initialData}
        contactFields={contactFields}
        //@ts-ignore
        contactFieldsEdit={contactFieldsEdit}
        onSubmit={handleFormSubmit}
        onPageChange={handlePageChange}
        currentPage={currentPage}
        //@ts-ignore
        totalPages={(clientsByStatus[statusFilter]?.total)/10}/>
      )}

    </div>
  );
};

export default DatabasePage


