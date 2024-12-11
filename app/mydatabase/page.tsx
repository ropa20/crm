"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import { useEmployeeContext } from "../contexts/employeeContext";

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
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<DatabaseItem | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [filteredDatabase, setFilteredDatabase] = useState<any[]>([]);
  const [interestedClients, setInterestedClients] = useState<any[]>([]);
  const [showInterestedClients, setShowInterestedClients] = useState<boolean>(false);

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

  // Fetch interested students for each databaseId under the employee
  const fetchInterestedClients = async () => {
    setLoading(true);
    try {
        if (employeeId) {
            // Fetch all databases for the employee
            const databasesResponse = await axios.get(`/api/database?employeeId=${employeeId}`);
            const databaseIds = databasesResponse?.data.map((db: DatabaseItem) => db._id);
            console.log("Database IDs:", databaseIds); // Debug: Check the databaseIds

            // Create an array to store all interested clients
            const allInterestedClients = [];

            // Iterate over each databaseId
            for (const databaseId of databaseIds) {
                let page = 1;
                let totalPages = 1; // Initialize totalPages to ensure the loop starts
                console.log("Fetching data for databaseId:", databaseId); // Debug: Check each databaseId

                // Loop through the pages of students for each databaseId
                while (page <= totalPages) {
                    console.log("Fetching page", page, "for databaseId", databaseId); // Debug: Check the page number

                    const response = await axios.get(`/api/database/student-database?databaseId=${databaseId}&status=INTERESTED&page=${page}`);
                    
                    console.log("API Response for page", page, ":", response.data); // Debug: Check the full API response

                    // Ensure that the response contains 'students' before attempting to access it
                    if (response?.data?.students) {
                        allInterestedClients.push(...response.data.students);
                        console.log("Fetched students for page", page, ":", response.data.students); // Debug: Check students for this page
                    } else {
                        console.error("No 'students' field found in API response for page", page, "of databaseId", databaseId); // Log the issue
                    }

                    // Update totalPages with the value from the response
                    totalPages = response.data.totalPages;

                    // Increment the page number for the next request
                    page++;
                }
            }

            // After all pages and databaseIds have been fetched, update the state
            console.log("Final list of interested clients:", allInterestedClients); // Debug: Check final aggregated results
            setInterestedClients(allInterestedClients);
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
  }, [employeeId]);

  const handleView = (item: DatabaseItem) => {
    router.push(`/mydatabase/${item._id}`);
  };
  const handleViewStudent = (item: any) => { 
    console.log(item);
       
    router.push(`/mydatabase/${item.databaseId}}/${item._id}`);
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/database?id=${selectedItem._id}`);
        setDatabase((prevDatabase) =>
          prevDatabase.filter((db) => db._id !== selectedItem._id)
        );
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Error deleting database:", error);
        setError("Failed to delete database.");
      }
    }
  };

  const renderActions = (item: DatabaseItem) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );
  const renderStudent = (item: DatabaseItem) => (
    <>
      <button className="h-5 w-5" onClick={() => handleViewStudent(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );

  const handleInterestedClick = () => {
    setShowInterestedClients(true);
    fetchInterestedClients(); // Fetch interested clients when the button is clicked
  };

  // if (loading) return <div>Loading database...</div>;
  // if (error) return <div>Error: {error}</div>;

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="md:text-3xl text-lg text-deepblue w-full">
          My Database
        </div>
        <div
          onClick={handleInterestedClick}
          className="w-1/2 text-center ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white p-2 lg:px-6 lg:py-4 rounded-xl cursor-pointer"
        >
          Total Interested
        </div>
      </div>

      <div className="my-10 px-2">
        <Table
          data={filteredDatabase}
          //@ts-ignore
          columns={columns}
          //@ts-ignore
          actions={renderActions}
          //@ts-ignore
          handleView={handleView}
        />
      </div>

      {/* Display interested clients table if clicked */}
      {showInterestedClients && (
        <div className="my-10">
          <div className="text-xl mb-4">Interested Clients</div>
          <Table
            data={interestedClients}
            //@ts-ignore
            columns={[
              { header: "Name", accessor: "name", type: "text" },
              { header: "Mobile", accessor: "phoneNumber", type: "text" },
              { header: "Status", accessor: "status", type: "text" },
            ]}
            //@ts-ignore
            actions={renderStudent}
            handleView={handleViewStudent}
          />
        </div>
      )}

      <DeleteModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default DatabasePage;
