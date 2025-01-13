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
  const [filteredDatabase, setFilteredDatabase] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("INTERESTED");
  const [showClientsModal, setShowClientsModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("DATABASE LEADS"); 
  const [showFilter, setShowFilter] = useState<boolean>(false); 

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
  // Fetch all total
  const fetchTotalByStatus = async () => {
    
    try {
      setLoading(true);
      const response = await axios.get(`/api/database/student-database/total`);
      const { statusCounts, transferCount } = response.data;
  
      // Combine all counts into a single object
      const counts = {
        interested: statusCounts.INTERESTED || 0, // Default to 0 if no count
        followUp: statusCounts["FOLLOW UP"] || 0, // Default to 0 if no count
        transfer: transferCount || 0, // Transfer count from transfer logic
      };
      setCounts(counts); // Update a single state variable
      setLoading(false);
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    }
    };
  // Fetch clients by status
  const fetchClientsByStatus = async (status: string, searchTerm = "") => {
    try {
      if (employeeId) {
        let databaseUrl = `/api/database?employeeId=${employeeId}`;

        if (activeTab === "GROUND LEADS") {
          databaseUrl = `/api/leads?employeeId=${employeeId}`;
        }

        const response = await axios.get(databaseUrl);
        const databaseIds = response?.data.map((db: DatabaseItem) => db._id);
        const allClients: any[] = [];
        let clientUrl: any[] = [];
        // Fetch clients for each database
        for (const databaseId of databaseIds) {
          let page = 1;
          let totalPages = 1;
          while (page <= totalPages) {
            //@ts-ignore
            clientUrl = `/api/database/student-database?databaseId=${databaseId}&status=${status}&searchTerm=${searchTerm}`;

            if (activeTab === "GROUND LEADS") {
              //@ts-ignore
              clientUrl = `/api/leads/student-leads?leadsId=${databaseId}&status=${status}&searchTerm=${searchTerm}`;
            }
            //@ts-ignore
            const res = await axios.get(clientUrl);
            if (res?.data?.students) {
              allClients.push(...res.data.students);
            }
            totalPages = res.data.totalPages;
            page++;
          }
        }

        // Update clientsByStatus state
        setClientsByStatus((prev) => ({
          ...prev,
          [status]: {
            clients: allClients,
            total: allClients.length,
          },
        }));
      }
    } catch (err) {
      console.error(`Error fetching ${status} clients:`, err);
      setError(`Failed to fetch ${status} clients.`);
    }
  };

  // Unified click handler for statuses
  const handleStatusClick = (status: string) => {
    setStatusFilter(status);
    fetchClientsByStatus(status, searchQuery);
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
    fetchClientsByStatus(statusFilter, query);
  };

  const handleView = (item: any) => {    
    if (activeTab === "GROUND LEADS") 
    {
      router.push(`/mydatabaseleads/myleads/${item._id}`);
    }
    else
    {
      router.push(`/mydatabaseleads/mydatabase/${item._id}`);
    }
  };

  const handleViewStudent = (item: any) => {
    router.push(`/mydatabase/${item.databaseId}/${item._id}`);
  };

  useEffect(() => {
    fetchEmployeeId();
  }, []);

  useEffect(() => {
    if (employeeId) {
      fetchDatabase();
    }
  }, [employeeId, activeTab]);

  useEffect(() => {
    fetchClientsByStatus("INTERESTED");
    fetchClientsByStatus("FOLLOW UP");
    fetchClientsByStatus("TRANSFER");
  }, [employeeId, activeTab]);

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
            onClick={() => {setActiveTab(location.value); setShowFilter(false)}}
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
                {location.value}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-1 mx-4 mt-5 cursor-pointer" onClick={() => setShowFilter(!showFilter)}>
        <FontAwesomeIcon icon={faFilter} className="text-green-800 h-5 w-5" />
        <div className="underline">{showFilter ? "Hide Summary" : "Show Summary"}</div>
        {/* @ts-ignore */}
        {/* {clientsByStatus[status]?.total > 0 && <img 
          src="/loader.gif" 
          alt="Loading..." 
          className="h-5 w-5 ml-2" 
        />} */}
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
        <Table data={filteredDatabase} columns={columns} handleView={handleView} />
      </div>

      {showClientsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-deepblue">Students Table</h2>
              <button onClick={handleCloseModal} className="text-bloodred hover:text-red-700 transition">
                Close
              </button>
            </div>

            <div className="my-4 flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search by name"
                className="border p-2 w-full lg:w-1/2 rounded-lg"
              />
            </div>

            <div className="h-[400px] overflow-y-auto">
              <Table
                //@ts-ignore
                data={clientsByStatus[statusFilter]?.clients || []}
                columns={[
                  { header: "Name", accessor: "name", type: "text" },
                  { header: "Mobile", accessor: "phoneNumber", type: "text" },
                  { header: "Status", accessor: "status", type: "text" },
                  { header: "Employee", accessor: "employee.name", type: "text" },
                  { header: "Transferred to", accessor: "transferTo.name", type: "text" },
                  { header: "Transferred From", accessor: "transferFrom.name", type: "text" },
                ]}
                handleView={handleViewStudent}
              />
            </div>
          </div>
        </div>
      )}
      <DeleteModal show={false} onClose={() => {}} onDelete={() => {}} />
    </div>
  );
};

export default DatabasePage;