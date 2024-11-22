"use client";
import { useEffect, useState } from "react";
import axios from "axios"; // Import Axios
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
const columns = [
  { header: "Name", accessor: "name" },
  { header: "Off", accessor: "off" },
  { header: "Validity from", accessor: "startDate" },
  { header: "Validity till", accessor: "endDate" },
];

const OfferPage = () => {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]); // State to hold offer data
  const [loading, setLoading] = useState<boolean>(true); // Loading state
  const [error, setError] = useState<string | null>(null); // Error state
  const [selectedItem, setSelectedItem] = useState<any>(null); // Selected visit for deletion
  const [showModal, setShowModal] = useState<boolean>(false); // Modal visibility
  // Fetch the offer data from the API
  const fetchOffers = async () => {
    try {
      const response = await axios.get("/api/offers"); // Replace with your API endpoint
      setData(response.data); // Assuming response contains an array of offers
    } catch (error) {
      console.error("Error fetching offers:", error);
      setError("Failed to load offers.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when the component mounts
  useEffect(() => {
    fetchOffers();
  }, []);

  const handleView = (item: any) => {
    router.push(`/offer/${item._id}`);
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/offers?id=${selectedItem._id}`); // Make DELETE request with ID
        setData(data.filter((item) => item._id !== selectedItem._id)); // Remove from state
        setShowModal(false); // Close modal
      } catch (error) {
        console.error("Error deleting offers:", error);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item); // Set the selected visit for deletion
    setShowModal(true); // Show modal
  };

  const renderActions = (item: any) => (
    <>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
      <button
        className="h-4 w-4 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <div>Loading...</div>; // Show loading while data is being fetched
  }

  return (
    <RouteGuard requiredPermission="offer">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue">Offers</div>
          <div className="flex items-center w-full justify-end pr-4">
            <Link
              href={`/offer/add`}
              className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
            >
              + Add Offer
            </Link>
          </div>
        </div>
        <div className="my-20 px-2">
          <Table
            data={data}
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

export default OfferPage;
