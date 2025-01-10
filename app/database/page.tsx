"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import DatabaseModal from "../components/createdatabaseModal";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import Loader from "../components/loader";

interface DatabaseItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
    name?: string;
  };
}

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "employee.name", type: "employee" },
];

const DatabasePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // State Variables
  const [database, setDatabase] = useState<DatabaseItem[]>([]);
  const [filteredDatabase, setFilteredDatabase] = useState<DatabaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDatabaseModal, setShowDatabaseModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);

  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [showInterestedClients, setShowInterestedClients] = useState(false);

  const [status, setStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [totalInterested, setTotalInterested] = useState(0);
  const [totalFollowUp, setTotalFollowUp] = useState(0);
  const [totalTransfer, setTotalTransfer] = useState(0);
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);

  // Fetch database
  const fetchDatabase = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/database");
      setDatabase(response.data);
      setFilteredDatabase(response.data);
    } catch (err) {
      setError("Failed to load database.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch total students by status
  const fetchTotalByStatus = async (status: string, searchTerm = "") => {
    try {
      const response = await axios.get(`/api/database/student-database/total?status=${status}&searchTerm=${searchTerm}`);
      const { totalCount, students } = response.data;

      switch (status) {
        case "INTERESTED":
          setTotalInterested(totalCount);
          break;
        case "FOLLOW UP":
          setTotalFollowUp(totalCount);
          break;
        case "TRANSFER":
          setTotalTransfer(totalCount);
          break;
        default:
          break;
      }
      setInterestedFollowClients(students || []);
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    }
  };

  // Assign employee to a database item
  const handleEmployee = async (id: string, name: string, permissions: []) => {
    if (selectedItem) {
      const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000); // Convert to IST
      const payload = {
        ...selectedItem,
        employee: { id, name, permissions, assignedAt: istDate },
      };
      try {
        const response = await axios.put(`/api/database?id=${selectedItem._id}`, payload);
        if (response.status === 200) {
          fetchDatabase();
          setShowEmployeeModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };

  // Handle actions
  const handleView = (item: any) => router.push(`/database/${item._id}`);
  const handleViewStudent = (item: any) => router.push(`/database/${item.databaseId}/${item._id}`);
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/database?id=${selectedItem._id}`);
        setDatabase((prev) => prev.filter((db) => db._id !== selectedItem._id));
        setShowDeleteModal(false);
        fetchDatabase();
      } catch (error) {
        console.error("Error deleting database:", error);
        setError("Failed to delete database.");
      }
    }
  };

  const handleAddDatabase = async (name: string) => {
    try {
      await axios.post("/api/database", { name });
      fetchDatabase();
      setShowDatabaseModal(false);
    } catch (error) {
      console.error("Error adding database:", error);
      setError("Failed to add database.");
    }
  };

  // Search debounce
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
      fetchTotalByStatus(status ?? "INTERESTED", query);
    }, 500);
    setDebounceTimeout(timeoutId);
  };

  // Modal and button helpers
  const handleInterestedClick = (status: string) => {
    setStatus(status);
    setShowInterestedClients(true);
    fetchTotalByStatus(status);
  };
  const handleCloseInterestedClientsModal = () => {
    setShowInterestedClients(false); // Close the modal
    setSearchQuery("");  // Optionally reset search query if modal is closed
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };

  // Lifecycle hooks
  useEffect(() => {
    fetchDatabase();
    fetchTotalByStatus("INTERESTED");
    fetchTotalByStatus("FOLLOW UP");
    fetchTotalByStatus("TRANSFER");
  }, []);

  // Conditional rendering
  if (loading) return <Loader />;

  return (
    <RouteGuard requiredPermission="database">
      <div className="container">
        {/* Header */}
        <div className="flex items-center justify-between px-4 mt-10">
          <h1 className="md:text-3xl text-lg text-deepblue">Student Database</h1>
          {checkButtonVisibility(permissions, "database", "add") && (
            <button
              className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen ml-4 text-white px-6 py-2 rounded-lg"
              onClick={() => setShowDatabaseModal(true)}
            >
              + Add Database
            </button>
          )}
        </div>

        {/* Status tabs */}
        <div className="flex gap-4 mt-5 mx-5 w-1/2">
          <StatusTab
            label={`Total Interested (${totalInterested})`}
            onClick={() => handleInterestedClick("INTERESTED")}
            bgColor="bg-green-400"
            hoverColor="hover:bg-green-900"
          />
          <StatusTab
            label={`Total Follow Up (${totalFollowUp})`}
            onClick={() => handleInterestedClick("FOLLOW UP")}
            bgColor="bg-red-400"
            hoverColor="hover:bg-red-500"
          />
          <StatusTab
            label={`Total Transferred (${totalTransfer})`}
            onClick={() => handleInterestedClick("TRANSFER")}
            bgColor="bg-purple-400"
            hoverColor="hover:bg-purple-500"
          />
        </div>

        {/* Main Table */}
        <div className="my-5 px-2">
          <Table
            data={filteredDatabase}
            //@ts-ignore
            columns={columns}
            onEmployeeSelect={openEmployeeSelectModal}
            actions={(item) => (
              <>
                <button className="h-5 w-5" onClick={() => handleView(item)}>
                  <FontAwesomeIcon icon={faEye} />
                </button>
                {checkButtonVisibility(permissions, "database", "delete") && (
                  <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
                    <FontAwesomeIcon icon={faTrashCan} />
                  </button>
                )}
              </>
            )}
          />
        </div>

        {/* Modals */}
        <DeleteModal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} onDelete={handleDelete} />
        <DatabaseModal
          show={showDatabaseModal}
          onClose={() => setShowDatabaseModal(false)}
          //@ts-ignore
          onSave={handleAddDatabase}
          name="Database"
        />
        <EmployeeListModal
          show={showEmployeeModal}
          onClose={() => setShowEmployeeModal(false)}
          //@ts-ignore
          onAssign={handleEmployee}
        />
        {showInterestedClients && 
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-deepblue">Students Table</h2>
                  <button
                    onClick={handleCloseInterestedClientsModal} // Reusing the same close function
                    className="text-bloodred hover:text-red-700 transition"
                  >
                    Close
                  </button>
                </div>
                <div className="my-4 flex gap-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}  // Trigger debounced search
                    placeholder="Search by name"
                    className="border p-2 w-full lg:w-1/2 rounded-lg"
                  />
                </div>
                <div className="h-[400px] overflow-y-auto">
                  <Table
                  data={interestedFollowClients}
                  //@ts-ignore
                  columns={[
                    { header: "Name", accessor: "name", type: "text" },
                    { header: "Mobile", accessor: "phoneNumber", type: "text" },
                    { header: "Status", accessor: "status", type: "text" },
                    { header: "Employee", accessor: "employee.name", type: "text" },
                    { header: "Transferred to", accessor: "transferTo.name", type: "text" },
                    { header: "Transferred From", accessor: "transferFrom.name", type: "text" },
                  ]}
                  actions={(item) => (
                    <button className="h-5 w-5 text-purple-500" onClick={() => handleViewStudent(item)}>
                      <FontAwesomeIcon icon={faEye} />
                    </button>
                  )}
                  />
                </div>
            </div>
          </div>}
      </div>
    </RouteGuard>
  );
};

// Reusable Status Tab
const StatusTab = ({ label, onClick, bgColor, hoverColor }: any) => (
  <div
    className={`w-full text-center text-sm font-medium text-white rounded-lg py-2 shadow-md cursor-pointer ${bgColor} ${hoverColor}`}
    onClick={onClick}
  >
    {label}
  </div>
);

export default DatabasePage;
