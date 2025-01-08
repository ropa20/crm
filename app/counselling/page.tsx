"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import Loader from "../components/loader";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Email", accessor: "email", type: "text" },
  { header: "Date", accessor: "date", type: "date" },
  { header: "Counsellor", accessor: "counsellorName", type: "text" },
];

const CounsellingPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [counselling, setCounselling] = useState<any[]>([]);
  const [filteredCounselling, setFilteredCounselling] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [filterDate, setFilterDate] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [limit] = useState<number>(10); // You can make this dynamic if needed
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchCounselling = async (page: number = 1, limit: number = 10) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/counselling", {
        params: { page, limit },
      });
      setCounselling(response.data.counsellings);
      setFilteredCounselling(response.data.counsellings);
      setTotalCount(response.data.totalCount);
      setTotalPages(response.data.totalPages);
    } catch (err) {
      setError("Failed to load counselling.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCounselling(currentPage, limit);
  }, [currentPage, limit]);

  const handleView = (item: any) => {
    router.push(`/counselling/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/counselling?id=${selectedItem._id}`);
        setCounselling((prevCounselling) =>
          prevCounselling.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting counselling:", error);
        setError("Failed to delete counselling.");
      } finally {
        await fetchCounselling(currentPage, limit);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      {checkButtonVisibility(permissions, "counselling", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <RouteGuard requiredPermission="counselling">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue w-full">Leads</div>
          <div className="flex items-center w-full justify-end pr-4">
            {checkButtonVisibility(permissions, "counselling", "add") && (
              <Link
                href={`/counselling/add`}
                className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-6 py-4 rounded-xl"
              >
                + Add Lead
              </Link>
            )}
          </div>
        </div>

        <div className="my-10 px-2">
          <Table
            data={filteredCounselling}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center py-4">
            <button
              onClick={handlePreviousPage}
              className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
              disabled={currentPage === 1} // Disable when on the first page
            >
              Previous
            </button>

            {/* Page number buttons */}
            <div className="flex space-x-2 mx-4 overflow-hidden">
              {Array.from({ length: totalPages }, (_, index) => (
                <button
                  key={index}
                  onClick={() => handlePageChange(index + 1)}
                  className={`py-1 px-3 rounded ${
                    currentPage === index + 1
                      ? "bg-deepblue text-white"
                      : "bg-gray-200 text-gray-800"
                  } hover:bg-blue-500`}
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
        )}

        {/* Delete Modal */}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default CounsellingPage;
