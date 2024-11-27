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

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "employee.name", type: "employee" },
];

const DatabasePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [database, setDatabase] = useState<any[]>([]);
  const [filteredDatabase, setFilteredDatabase] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showDatabaseModal, setShowDatabaseModal] = useState<boolean>(false); // State for the DatabaseModal
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);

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
  const handleEmployee = async (id: string, name: string, permissions: []) => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const payload = {
        ...selectedItem,
        employee: {
          id: id,
          name: name,
          permissions: permissions,
          assignedAt: istDate,
        },
      }; // Set status from the argument
      try {
        const response = await axios.put(
          `/api/database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          setDatabase(response.data);
          setShowEmployeeModal(false); // Close the modal
          fetchDatabase();
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  useEffect(() => {
    fetchDatabase();
  }, []);

  const handleView = (item: any) => {
    router.push(`/database/${item._id}`);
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
      } finally {
        await fetchDatabase();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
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
      {checkButtonVisibility(permissions, "database", "delete") && (
        <button
          className="h-4 w-4 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const handleAddDatabase = async (name: string) => {
    try {
      await axios.post("/api/database", { name });
      await fetchDatabase(); // Refresh the data after adding a new database
      setShowDatabaseModal(false);
    } catch (error) {
      console.error("Error adding database:", error);
      setError("Failed to add database.");
    }
  };

  if (loading) {
    return <div>Loading database...</div>;
  }

  return (
    <RouteGuard requiredPermission="database">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue w-full">
            Student Database
          </div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "database", "add") && (
              <button
                className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen ml-2 md:ml-4 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
                onClick={() => setShowDatabaseModal(true)}
              >
                + Add Database
              </button>
            )}
          </div>
        </div>

        <div className="my-10 px-2">
          <Table
            data={filteredDatabase}
            //@ts-ignore
            columns={columns}
            onEmployeeSelect={openEmployeeSelectModal}
            actions={renderActions}
            // handleView={handleView}
          />
        </div>

        {/* Delete Modal */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {/* Database Modal */}
        <DatabaseModal
          show={showDatabaseModal}
          onClose={() => setShowDatabaseModal(false)}
          onSave={handleAddDatabase} // Pass handleAddDatabase as the save function
        />
        <EmployeeListModal
          show={showEmployeeModal}
          onClose={() => setShowEmployeeModal(false)}
          //@ts-ignore
          handleEmployee={handleEmployee}
        />
      </div>
    </RouteGuard>
  );
};

export default DatabasePage;
