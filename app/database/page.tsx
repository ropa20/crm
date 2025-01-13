"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import DatabaseModal from "../components/createdatabaseModal";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import Loader from "../components/loader";
import AddEdit from "../components/addedit";
import View from "../components/view";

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
const contactFields = [
  {
    label: "Name",
    value: "name",
  },
  {
    label: "Email",
    value: "email",
  },
  {
    label: "Mobile",
    value: "phoneNumber",
  },
  {
    label: "State",
    value: "state",
  },
  {
    label: "Called At",
    value: "calledAt",
  },
  {
    label: "Status Updated At",
    value: "statusUpdatedAt",
  },
  {
    label: "Status",
    value: "status",
  },
  {
    label: "Looking for",
    value: "course",
  },
  {
    label: "Remark",
    value: "remark",
  },
  { label: "Transfer to", value: "transferTo.name"},
  { label: "Transfer from", value: "transferFrom.name"},
  { label: "Transfer at", value: "transferAt"},

];

const DatabasePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // State Variables
  const [database, setDatabase] = useState<DatabaseItem[]>([]);
  const [databaseName, setDatabaseName] = useState("");
  const [filteredDatabase, setFilteredDatabase] = useState<DatabaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDatabaseModal, setShowDatabaseModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);

  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [showInterestedClients, setShowInterestedClients] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [counts, setCounts] = useState({
    interested: 0,
    followUp: 0,
    transfer: 0,
  });
  
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isEditing, setIsEditing] = useState(false)
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [initialData, setInitialData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchEmployees();
  }, []);
  const fetchEmployees = async () => {
    setLoading(true); // Set loading true when fetching employees
    try {
      const response = await axios.get(`/api/employees`);
      let employeesData = response.data || [];

      // Map the data into { label, value } format
      const segmentedData = employeesData.map((employee: any) => ({
        label: employee.basicField.name,
        value: employee._id,
      }));

      setEmployees(segmentedData);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false); // Set loading to false after employee data is fetched
    }
  };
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
    // Fetch database by id
    const fetchDatabaseId = async (id:any) => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(`/api/database?id=${id}`);
        setDatabaseName(response.data);
      } catch (err) {
        setError("Failed to load database.");
      } finally {
        setLoading(false);
      }
    };
  // Fetch total students by status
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
  //@ts-ignore
  const fetchInterestedFollowClients = async (page: number, status: string, searchTerm = "") => {
    try {
      setLoading(true)
      const response = await axios.get(`/api/database/student-database/total?page=${page}&status=${status}&searchTerm=${searchTerm}`);
      const {students } = response.data;
      setInterestedFollowClients(students || []);
      setTotalPages(response?.data?.totalPages)
      setLoading(false)
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    }
  };
  // Assign employee to a database item
  const handleEmployee = async (id: string, name: string, permissions: []) => {
    console.log(id, name, permissions);
    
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
  useEffect(() => { 
    fetchContactData();
    fetchInterestedFollowClients(currentPage, statusFilter, searchQuery)
  }, [!isEditing, selectedItem]);
  // Handle actions
  const handleView = (item: any) => router.push(`/database/${item._id}`);
  const handleEdit = (item: any) => {fetchDatabaseId(item._id)};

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
      //@ts-ignore
      if (databaseName?._id) {
        // Update existing database
        //@ts-ignore
        await axios.put(`/api/database?id=${databaseName?._id}`, { name });
      } else {
        // Create new database
        await axios.post("/api/database", { name });
      }
  
      // Refresh the database list after the operation
      fetchDatabase();
      setShowDatabaseModal(false);
    } catch (error) {
      console.error("Error saving database:", error);
      //@ts-ignore
      setError(`Failed to ${databaseName?._id ? "update" : "add"} database.`);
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
  // Search debounce
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
    }, 500);
    setDebounceTimeout(timeoutId);
  };
  // Modal and button helpers
  const handleInterestedClick = (status: string) => {
    setStatusFilter(status);
    setShowInterestedClients(true);
    fetchInterestedFollowClients(currentPage, status, searchQuery)
  };
  const handleCloseInterestedClientsModal = () => {
    console.log("clickedd");
    setSearchQuery("");  // Optionally reset search query if modal is closed
    setIsEditing(false)
    setSelectedItem(null)
    setShowInterestedClients(false);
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
    fetchTotalByStatus()
  }, [isEditing]);
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchInterestedFollowClients(page, statusFilter, searchQuery);
    }
  }; 
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      fetchInterestedFollowClients(currentPage - 1, statusFilter, searchQuery);
    }
  }; 
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      fetchInterestedFollowClients(currentPage + 1, statusFilter, searchQuery);
    }
  }; 
  // Conditional rendering
  if (loading && !searchQuery) return <Loader />;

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
            label={`Total Interested (${counts.interested})`}
            onClick={() => handleInterestedClick("INTERESTED")}
            bgColor="bg-green-400"
            hoverColor="hover:bg-green-900"
          />
          <StatusTab
            label={`Total Follow Up (${counts.followUp})`}
            onClick={() => handleInterestedClick("FOLLOW UP")}
            bgColor="bg-red-400"
            hoverColor="hover:bg-red-500"
          />
          <StatusTab
            label={`Total Transferred (${counts.transfer})`}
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
                {checkButtonVisibility(permissions, "database", "edit") && (
                  <button className="h-5 w-5 text-purple-400" onClick={() => {setShowDatabaseModal(true); handleEdit(item)}}>
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                )}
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
          onSave={handleAddDatabase}
          name="Database"
          //@ts-ignore
          defaultValue={databaseName?.name}
        />
        <EmployeeListModal
          show={showEmployeeModal}
          onClose={() => setShowEmployeeModal(false)}
          //@ts-ignore
          handleEmployee={handleEmployee}
        />
        {showInterestedClients && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-deepblue">
                  {selectedItem ? "View Student" : "Students Table"}
                </h2>
                <button
                  onClick={() =>
                    selectedItem && !isEditing
                      ? setSelectedItem(null) // Go back to the table view
                      : handleCloseInterestedClientsModal() // Close modal entirely
                  }
                  className="text-bloodred hover:text-red-700 transition"
                >
                  {selectedItem || !isEditing ? "Back" : "Closer"}
                </button>
              </div>

              {!selectedItem && ( // Show Table if no item is selected
                <>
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
                        <button
                          className="h-5 w-5 text-purple-500"
                          onClick={() => setSelectedItem(item)} // Select the item to view
                        >
                          <FontAwesomeIcon icon={faEye} />
                        </button>
                      )}
                    />
                    <div className="flex items-center justify-center py-4">
                      <button
                        onClick={handlePreviousPage}
                        className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
                        disabled={currentPage === 1} // Disable when on the first page
                      >
                        Previous
                      </button>
                      {/* Page number buttons */}
                      <div className="flex space-x-2 mx-4 overflow-x-auto">
                        {Array.from({ length: totalPages }, (_, index) => (
                          <button
                            key={index}
                            onClick={() => handlePageChange(index + 1)}
                            className={`py-1 px-3 rounded ${currentPage === index + 1 ? 'bg-deepblue text-white' : 'bg-gray-200 text-gray-800'} hover:bg-blue-500`}
                          >
                            {index + 1}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={handleNextPage}
                        className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
                        disabled={currentPage === totalPages} // Disable when on the last page
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
              {selectedItem && !isEditing && ( // Show View Component when an item is selected
                <div>
                  <div className="flex justify-between">
                  {/* @ts-ignore */}
                  <h3 className="text-xl font-semibold">Details for {initialData?.name}</h3>
                  <FontAwesomeIcon
                    icon={faEdit}
                    className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg"
                    onClick={() => setIsEditing(true)} // Toggle to AddEdit component
                  />

                  </div>
                  <View
                    //@ts-ignore
                    item={initialData}
                    fields={contactFields}
                    // handleEdit={handleEdit}
                  />                    
                </div>
              )}
              {isEditing && ( // Show AddEdit Component when editing is enabled
                <AddEdit
                //@ts-ignore
                fields={contactFieldsEdit}
                initialData={initialData}
                onSubmit={handleFormSubmit} // handleSubmit from react-hook-form
              />
              )}
            </div>
          </div>
        )}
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
