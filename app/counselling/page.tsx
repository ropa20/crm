"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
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

  const fetchCounselling = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/counselling");
      setCounselling(response.data);
      setFilteredCounselling(response.data); // Initialize with all counselling
    } catch (err) {
      setError("Failed to load counselling.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCounselling();
  }, []);

  useEffect(() => {
    if (filterDate) {
      const filtered = counselling.filter((contact) => {
        // Ensure createdAt is a valid date before proceeding
        const isValidDate =
          contact.createdAt && !isNaN(new Date(contact.createdAt).getTime());
        if (!isValidDate) return false;

        const contactDate = new Date(contact.createdAt)
          .toISOString()
          .split("T")[0];
        return contactDate === filterDate;
      });
      setFilteredCounselling(filtered);
    } else {
      setFilteredCounselling(counselling); // Show all counselling if no filter is applied
    }
  }, [filterDate, counselling]);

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
        await fetchCounselling();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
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

  if (loading) {
    return <Loader />;
  }

  return (
    <RouteGuard requiredPermission="counselling">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue w-full">Counselling</div>
          <div className="flex items-center w-full justify-end pr-4">
            {checkButtonVisibility(permissions, "counselling", "add") && (
              <Link
                href={`/counselling/add`}
                className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-6 py-4 rounded-xl"
              >
                + Add Student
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
