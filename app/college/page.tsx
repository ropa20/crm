"use client"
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
import DatabaseModal from "../components/createdatabaseModal";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
];

const CollegePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [college, setCollege] = useState<any[]>([]);
  const [filteredCollege, setFilteredCollege] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showCollegeModal, setShowCollegeModal] = useState<boolean>(false);
  const [status, setStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);

  const fetchCollege = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/college");
      setCollege(response.data);
      setFilteredCollege(response.data);
    } catch (err) {
      setError("Failed to load college.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(()=>{
    fetchCollege()
  },[])

  const handleView = (item: any) => {
    router.push(`/college/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/college?id=${selectedItem._id}`);
        setCollege((prevCollege) => prevCollege.filter((db) => db._id !== selectedItem._id));
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Error deleting college:", error);
        setError("Failed to delete college.");
      } finally {
        await fetchCollege();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "college", "delete") && (
        <button className="h-4 w-4 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const handleAddCollege = async (name: string) => {
    try {
      await axios.post("/api/college", { name });
      await fetchCollege();
      setShowCollegeModal(false);
    } catch (error) {
      console.error("Error adding college:", error);
      setError("Failed to add college.");
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);  // Update search query immediately
    
    // Clear the previous timeout if it exists
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }
    
    // Set a new timeout to delay the API call
    const timeoutId = setTimeout(() => {
      //@ts-ignore
      fetchTotalByStatus(status ?? "INTERESTED", query);  // Fetch total by status after delay
    }, 500); // 500ms delay after the user stops typing
    
    setDebounceTimeout(timeoutId);  // Store the timeout ID for later clearing
  };
  

  if (loading) {
    return <div>Loading college...</div>;
  }

  return (
    <RouteGuard requiredPermission="database">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue w-full">
            Student College
          </div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "database", "add") && (
              <button
                className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen ml-2 md:ml-4 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
                onClick={() => setShowCollegeModal(true)}
              >
                + Add College
              </button>
            )}
          </div>
        </div>

        <div className="my-5 px-2">
          <Table
            data={filteredCollege}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
          />
        </div>

        {/* Delete Modal */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {/* College Modal */}
        <DatabaseModal
          show={showCollegeModal}
          onClose={() => setShowCollegeModal(false)}
          onSave={handleAddCollege}
          name={"College"}
        />
      </div>
    </RouteGuard>
  );
};

export default CollegePage;
