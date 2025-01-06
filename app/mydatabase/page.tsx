"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import { useEmployeeContext } from "../contexts/employeeContext";
import Loader from "../components/loader";
interface DatabaseItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
  };
}

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned At", accessor: "employee.assignedAt", type: "dateTime" },
];

const DatabasePage = () => {
  const router = useRouter();
  const { employeeId } = useEmployeeContext();

  const [database, setDatabase] = useState<DatabaseItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filteredDatabase, setFilteredDatabase] = useState<any[]>([]);
  const [interestedClients, setInterestedClients] = useState<any[]>([]);
  const [followUpClients, setFollowUpClients] = useState<any[]>([]);
  const [totalInterested, setTotalInterested] = useState<number>(0);
  const [totalFollowUp, setTotalFollowUp] = useState<number>(0);
  const [showInterestedClients, setShowInterestedClients] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("INTERESTED"); // Default to interested clients
  const [totalTransfer, setTotalTransfer] = useState<number>(0);
  const [transferClients, setTransferClients] = useState<any[]>([]);

  // Fetch all databases for the employee
  const fetchDatabase = async () => {
    setLoading(true);
    try {
      if (employeeId) {
        const response = await axios.get(`/api/database?employeeId=${employeeId}`);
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

  // Fetch all interested and follow-up students for each databaseId under the employee
  const fetchInterestedFollowClients = async (status = "INTERESTED", searchTerm = "") => {
    setLoading(true);
    try {
      if (employeeId) {
        const databasesResponse = await axios.get(`/api/database?employeeId=${employeeId}`);
        const databaseIds = databasesResponse?.data.map((db: DatabaseItem) => db._id);
        const allClients: any[] = [];

        // Fetch data for both interested and follow-up clients
        for (const databaseId of databaseIds) {
          let page = 1;
          let totalPages = 1;
          while (page <= totalPages) {
            const response = await axios.get(`/api/database/student-database?databaseId=${databaseId}&status=${status}&searchTerm=${searchTerm}`);
            if (response?.data?.students) {
              allClients.push(...response.data.students);
            }
            totalPages = response.data.totalPages;
            page++;
          }
        }

        // Separate the clients based on status and update total counts
        const interested = allClients.filter((client) => client.status === "INTERESTED");
        const followUp = allClients.filter((client) => client.status === "FOLLOW UP");
        const transfer = allClients.filter((client) => client.status === "TRANSFER");

        if (status === "INTERESTED") {
          setTotalInterested(interested.length);
          setInterestedClients(interested);
        } else if (status === "FOLLOW UP") {
          setTotalFollowUp(followUp.length);
          setFollowUpClients(followUp);
        }else if (status === "TRANSFER") {
          setTotalTransfer(transfer.length);
          setTransferClients(transfer);
        }
      }
    } catch (err) {
      console.error("Error fetching interested clients:", err);
      setError("Failed to fetch interested clients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatabase();
    fetchInterestedFollowClients("INTERESTED");
    fetchInterestedFollowClients("FOLLOW UP");
    fetchInterestedFollowClients("TRANSFER");
  }, [employeeId, showInterestedClients]);

  const handleView = (item: DatabaseItem) => {
    router.push(`/mydatabase/${item._id}`);
  };

  const handleViewStudent = (item: any) => {
    router.push(`/mydatabase/${item.databaseId}/${item._id}`);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchInterestedFollowClients(statusFilter, query); // Fetch filtered results when search query changes
  };

  const handleInterestedClick = () => {
    setStatusFilter("INTERESTED"); // Update status filter
    fetchInterestedFollowClients("INTERESTED", searchQuery); // Fetch interested clients when clicked
    setShowInterestedClients(true); // Open the modal for interested clients
  };

  const handleFollowUpClick = () => {
    setStatusFilter("FOLLOW UP"); // Update status filter
    fetchInterestedFollowClients("FOLLOW UP", searchQuery); // Fetch follow-up clients when clicked
    setShowInterestedClients(true); // Open the modal for follow-up clients
  };
  const handleTransferClick = () => {
    setStatusFilter("TRANSFER"); // Update status filter
    fetchInterestedFollowClients("TRANSFER", searchQuery); // Fetch follow-up clients when clicked
    setShowInterestedClients(true); // Open the modal for follow-up clients
  };
  const handleCloseInterestedClients = () => {
    setShowInterestedClients(false); // Close the modal
    setSearchQuery(""); // Optionally reset search query
  };
  if(loading){
    return<Loader />;
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="md:text-3xl text-lg text-deepblue w-full">
          My Database
        </div>
      </div>

      <div className="flex w-1/2 mt-5 mx-5 gap-4">
        <div
          onClick={handleInterestedClick} // Trigger interested client modal
          className="px-5 py-4 rounded-lg bg-green-400 text-deepblue text-sm font-medium hover:bg-green-900 hover:text-white cursor-pointer"
        >
          Total Interested ({totalInterested})
        </div>
        <div
          onClick={handleFollowUpClick} // Trigger follow up client modal
          className="px-5 py-4 rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white cursor-pointer"
        >
          Total Follow up ({totalFollowUp})
        </div>
        <div
          onClick={() => handleTransferClick}
          className="px-5 py-4 rounded-lg bg-purple-400 text-deepblue text-sm font-medium hover:bg-purple-500 hover:text-white cursor-pointer"
        >
          Total Transferred ({totalTransfer})
        </div>
      </div>

      <div className="my-5 px-2">
        <Table
          data={filteredDatabase}
          //@ts-ignore
          columns={columns}
          //@ts-ignore
          handleView={handleView}
        />
      </div>

      {/* Display interested clients table */}
      {showInterestedClients && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-deepblue">
                Students Table
              </h2>
              <button
                onClick={handleCloseInterestedClients} // Close the modal when clicked
                className="text-bloodred hover:text-red-700 transition"
              >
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
                data={statusFilter === "INTERESTED" ? (statusFilter==="FOLLOW UP"? interestedClients : followUpClients):[]}
                //@ts-ignore
                columns={[
                  { header: "Name", accessor: "name", type: "text" },
                  { header: "Mobile", accessor: "phoneNumber", type: "text" },
                  { header: "Status", accessor: "status", type: "text" },
                ]}
                //@ts-ignore
                handleView={handleViewStudent}
              />
            </div>
          </div>
        </div>
      )}

      <DeleteModal
        show={false}
        onClose={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
};

export default DatabasePage;
