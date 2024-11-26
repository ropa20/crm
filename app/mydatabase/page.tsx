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

  useEffect(() => {
    const fetchDatabase = async () => {
      setLoading(true);
      try {
        const response = await axios.get("/api/database"); // Fetch all data
        if (employeeId) {
          const filteredData = response.data.filter(
            (db: any) => db.employee?.id === employeeId // Filter client-side
          );
          setDatabase(filteredData);
          setFilteredDatabase(filteredData);
        } else {
          setDatabase(response.data); // Default to all data if no employeeId
          setFilteredDatabase(response.data);
        }
      } catch (err) {
        console.error("Error fetching database:", err);
        setError("Failed to fetch database.");
      } finally {
        setLoading(false);
      }
    };

    fetchDatabase();
  }, [employeeId]);

  const handleView = (item: DatabaseItem) => {
    router.push(`/mydatabase/${item._id}`);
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

  const openDeleteModal = (item: DatabaseItem) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const renderActions = (item: DatabaseItem) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );

  if (loading) return <div>Loading database...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <RouteGuard requiredPermission="database">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue w-full">
            Student Database
          </div>
        </div>

        <div className="my-10 px-2">
          <Table
            data={database}
            //@ts-ignore
            columns={columns}
            //@ts-ignore
            actions={renderActions}
            //@ts-ignore
            handleView={handleView}
          />
        </div>

        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default DatabasePage;
