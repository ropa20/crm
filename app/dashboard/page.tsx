"use client";
import React, { useEffect, useState } from "react";
import ListComponent from "../components/listComponent";
import CircularProgressBar from "../components/circularProgressBar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTrashCan,
  faHome,
  faPeopleGroup,
  faPhone,
  faStore,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import { useRouter } from "next/navigation";

interface IUserDetails {
  studentReg: any;
  email: string;
  name: string;
}

const Dashboard = () => {
  const router = useRouter();
  // State
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]); // Replace `any` with the actual data type
  const [modalData, setModalData] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filteredClients, setFilteredClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const columns = [
    { header: "Name", accessor: "studentReg.studentName" },
    { header: "Reg No.", accessor: "studentReg.regNo" },
    { header: "RM", accessor: "studentReg.rm" },
    { header: "Email", accessor: "studentReg.studentEmail" },
    { header: "Contact", accessor: "studentReg.contact" },
  ];

  const handleButtonClick = async (id: string) => {
    setIsModalOpen(true);
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(`/api/client`);
      const data = response.data;
      setFilteredClients(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        console.log("Deleting item:", selectedItem);
        await axios.delete(`/api/client?id=${selectedItem._id}`);
        setFilteredClients((prevClients) =>
          prevClients.filter((client) => client._id !== selectedItem._id)
        );
        setShowModal(false); // Close the modal
      } catch (error) {
        console.error("Error deleting client:", error);
        setError("Failed to delete client.");
      }
    }
  };
  const handleView = (item: any) => {
    router.push(`/client/${item._id}`);
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setModalData([]);
  };

  const renderActions = (item: any) => (
    <>
      <button
        className="h-4 w-4 text-bloodred hover:text-red-700 transition"
        onClick={() => {
          setSelectedItem(item); // Set the selected item to delete
          setShowModal(true); // Open the delete confirmation modal
        }}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  return (
    <div className="container">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Today's Achievement */}
        <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-deepblue via-blue-50 to-white">
          <h2 className="text-xl font-bold text-deepblue mb-4 border-b pb-2">
            Today's Achievement
          </h2>
          <div className="space-y-2">
            <button
              onClick={() => handleButtonClick("today-interested")}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
            >
              Interested Clients
            </button>
            <div>
              <button
                onClick={() => handleButtonClick("today-followup")}
                className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
              >
                Follow-up Clients
              </button>
            </div>
          </div>
        </div>
        {/* Section 2: Total Achievement */}
        <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-green-100 via-green-50 to-white">
          <h2 className="text-xl font-bold text-deepblue mb-4 border-b pb-2">
            Total Achievement
          </h2>
          <div className="space-y-2">
            <button
              onClick={() => handleButtonClick("total-interested")}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
            >
              Interested Clients
            </button>
            <div>
              <button
                onClick={() => handleButtonClick("total-followup")}
                className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
              >
                Follow-up Clients
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-deepblue">
                Clients Table
              </h2>
              <button
                onClick={closeModal}
                className="text-bloodred hover:text-red-700 transition"
              >
                Close
              </button>
            </div>
            <div className="overflow-x-auto">
              <Table
                data={filteredClients}
                columns={columns}
                actions={renderActions}
                handleView={handleView}
              />
            </div>
            <DeleteModal
              show={showModal}
              onClose={() => setShowModal(false)}
              onDelete={handleDelete}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
