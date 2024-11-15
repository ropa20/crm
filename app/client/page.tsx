"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan, faHome } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";

const columns = [
  { header: "Name", accessor: "studentReg.studentName" },
  { header: "Reg No.", accessor: "studentReg.regNo" },
  { header: "RM", accessor: "studentReg.rm" },
  { header: "Contact", accessor: "studentReg.contact" },
];
const options = [
  { value: "BIHAR", label: "BIHAR" },
  { value: "DEHRADUN", label: "DEHRADUN" },
];
const ClientPage = () => {
  const router = useRouter();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>("BIHAR"); // Default tab
  const [filteredClients, setFilteredClients] = useState<any[]>([]);

  const fetchContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/client");
      setClients(response.data);
      filterClientsByTab(response.data, activeTab); // Initial filtering
    } catch (err) {
      setError("Failed to load clients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);
  useEffect(() => {
    filterClientsByTab(clients, activeTab);
  }, [activeTab, clients]);

  const filterClientsByTab = (allClients: any[], office: any) => {
    const filtered = allClients.filter(
      (client) => client.studentReg.regOffice === office
    );
    setFilteredClients(filtered);
  };

  const handleView = (item: any) => {
    router.push(`/client/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/client?id=${selectedItem._id}`);
        setClients((prevContacts) =>
          prevContacts.filter((client) => client._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting client:", error);
        setError("Failed to delete client.");
      } finally {
        await fetchContacts();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button className="h-4 w-4" onClick={() => openDeleteModal(item)}>
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <div>Loading contacts...</div>;
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="md:text-3xl text-lg text-deepblue">Clients</div>
        <div className="flex items-center w-full justify-end pr-2 md:pr-4">
          <Link
            href={`/client/add`}
            className="ml-2 md:ml-4 bg-deepblue text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base hover:bg-parrotgreen transition duration-200"
          >
            + Add Client
          </Link>
        </div>
      </div>
      {/* Tabs */}
      <div className="flex space-x-4 md:mt-20 mt-10 px-4 md:gap-5">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => setActiveTab(location.value)}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
              activeTab === location.value
                ? "bg-deepblue text-white border border-deepblue"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <div className="flex items-center justify-start gap-2">
              {/* Icon */}
              <div className="flex items-center justify-center w-6 h-6 bg-white rounded-full p-1">
                <FontAwesomeIcon icon={faHome} className="text-deepblue" />
              </div>

              {/* Tab Label */}
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.value}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="md:my-20 my-10 px-2">
        <Table
          data={filteredClients}
          columns={columns}
          actions={renderActions}
        />
      </div>
      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default ClientPage;
