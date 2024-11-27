"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import Table from "../components/table";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import DeleteModal from "../components/deletemodel";

const FormatPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [formats, setFormats] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [data, setData] = useState<any[]>([]); // State to hold forex enqueries data

  const columns = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Drive Link", accessor: "link", type: "link" },
  ];
  const fetchFormats = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/format");
      console.log("API Response:", response.data); // Check the response format

      // Ensure response.data is an array
      if (!Array.isArray(response.data)) {
        throw new Error("Response data is not an array");
      }

      // Sort the data by the 'name' key in reverse alphabetical order
      const sortedFormats = response.data.sort((a: any, b: any) =>
        String(b.name || "").localeCompare(String(a.name || ""))
      );

      setFormats(sortedFormats); // Update the state with sorted data
    } catch (err) {
      console.error("Error fetching formats:", err); // Log for debugging
      setError("Failed to load formats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormats();
  }, []);

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/format/${item._id}`);
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/format?id=${selectedItem._id}`); // Make DELETE request with ID
        setData(data.filter((item) => item._id !== selectedItem._id)); // Remove from state
        setShowModal(false); // Close modal
        fetchFormats();
      } catch (error) {
        console.error("Error deleting forex:", error);
      }
    }
  };
  const renderActions = (item: any) => (
    <>
      {checkButtonVisibility(permissions, "format", "delete") && (
        <button
          className="h-4 w-4 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  if (loading) {
    return <div>Loading formats...</div>;
  }

  if (error) {
    return <div className="text-red-500">{error}</div>;
  }

  return (
    <RouteGuard requiredPermission="format">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mt-10">
          <h1 className="text-3xl font-bold text-deepblue">Formats</h1>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "format", "add") && (
              <Link
                href={`/format/add`}
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Format
              </Link>
            )}
          </div>
        </div>
        <div className="my-10 px-2">
          <Table
            data={formats}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
          {/* Delete Modal */}
          <DeleteModal
            show={showModal}
            onClose={() => setShowModal(false)}
            onDelete={handleDelete}
          />
        </div>
      </div>
    </RouteGuard>
  );
};

export default FormatPage;
