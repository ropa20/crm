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
  interface IUserDetails {
    studentReg: any;
    email: string;
    name: string;
  }

  const Dashboard = () => {
    // State
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<any[]>([]); // Replace `any` with the actual data type
    const [modalData, setModalData] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [filteredClients, setFilteredClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
    const dummyData = [
      { label: "Employees", value: "15" },
      { label: "Enqueries", value: "3" },
      { label: "Clients", value: "10" },
      { label: "Databases", value: "5" },
    ];
    const dummyData2 = [
      { label: "Total Employees", value: "15", icon: faPeopleGroup },
      { label: "Total Enqueries", value: "3", icon: faPhone },
      { label: "Total Clients", value: "10", icon: faStore },
    ];
    const dummyData3 = [
      { label: "Total Employees", value: "15" },
      { label: "Total Enqueries", value: "3" },
      { label: "Total Clients", value: "10" },
      { label: "Total Employees", value: "15" },
      // { label: "Total Enqueries", value: "3" },
      // { label: "Total Clients", value: "10" },
    ];
    const columns = [
      { header: "Name", accessor: "studentReg.studentName" },
      { header: "Reg No.", accessor: "studentReg.regNo" },
      { header: "RM", accessor: "studentReg.rm" },
      { header: "Email", accessor: "studentReg.studentEmail" },
      { header: "Contact", accessor: "studentReg.contact" },
    ];
    useEffect(() => {
      dashboard();
    }, []);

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
    const closeModal = () => {
      setIsModalOpen(false);
      setModalData([]);
    };

    const renderActions = (item: any) => (
      <>
        <button
          className="h-4 w-4 text-red-500 hover:text-red-700 transition"
          onClick={() => {
            setSelectedItem(item); // Set the selected item to delete
            setShowModal(true);    // Open the delete confirmation modal
          }}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      </>
    );
    const dashboard = async () => {
      // setLoading(true);
      // try {
      //   // Replace with your actual API endpoint
      //   const response = await fetch("/api/dashboard-data");
      //   const fetchedData = await response.json();
      //   setData(fetchedData); // Assuming the API returns an array
      // } catch (error) {
      //   console.error("Error fetching dashboard data:", error);
      // } finally {
      //   setLoading(false);
      // }
    };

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
  

    <div className="flex items-center px-4 mt-5 text-2xl text-deepblue">
      Current status
    </div>
    
    <div className="flex flex-col md:flex-row px-4 w-full justify-start gap-5 mt-5">
      {dummyData2.map((item, index) => (
        <div key={index} className="flex items-center bg-white p-5 rounded-xl">
          <div className="flex flex-col pr-5">
            <div className="text-lg text-gray-400">{item.label}</div>
            <div className="text-3xl">{item.value}</div>
          </div>
          <CircularProgressBar size={60} strokeWidth={5} percentage={75} />
        </div>
      ))}
    </div>

    <div className="flex items-center px-4 my-5 text-2xl text-deepblue">
      Overall info
    </div>

    <div className="flex flex-col md:flex-row justify-start gap-10">
      <div className="flex flex-col w-2/5">
        {dummyData2.slice(0, 3).map((item, index) => (
          <div key={index} className="flex items-center bg-white p-5 rounded-xl gap-10 mb-5 w-full justify-start">
            <FontAwesomeIcon icon={item.icon} size="xl" className="text-deepblue" />
            <div className="flex flex-col pr-5">
              <div className="text-lg text-gray-400">{item.label}</div>
              <div className="text-3xl">{item.value}</div>
            </div>
            <div className="ml-16">
              <FontAwesomeIcon icon={faArrowRight} size="xl" className="text-deepblue" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col w-2/5">
        {dummyData2.slice(0, 3).map((item, index) => (
          <div key={index} className="flex items-center bg-white p-5 rounded-xl gap-10 mb-5 w-full justify-start">
            <FontAwesomeIcon icon={item.icon} size="xl" className="text-deepblue" />
            <div className="flex flex-col pr-5">
              <div className="text-lg text-gray-400">{item.label}</div>
              <div className="text-3xl">{item.value}</div>
            </div>
            <div className="ml-18">
              <FontAwesomeIcon icon={faArrowRight} size="xl" className="text-deepblue" />
            </div>
          </div>
        ))}
      </div>
    </div>
          {/* Modal */}
          {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
        <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-deepblue">Clients Table</h2>
            <button
              onClick={closeModal}
              className="text-red-500 hover:text-red-700 transition"
            >
              Close
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="table-auto w-full border border-gray-200 rounded-lg shadow-sm">
              <thead className="bg-gradient-to-r from-blue-500 to-blue-700 text-white">
                <tr>
                  {columns.map((col, index) => (
                    <th
                      key={index}
                      className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider"
                    >
                      {col.header}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-left text-sm font-semibold uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client, index) => (
                  <tr
                    key={index}
                    className={`${
                      index % 2 === 0 ? "bg-gray-50" : "bg-white"
                    } hover:bg-gray-100 transition`}
                  >
                    {columns.map((col, colIndex) => (
                      <td
                        key={colIndex}
                        className="px-6 py-4 text-sm text-gray-700 border-b"
                      >
                        {col.accessor
                          .split(".")
                          .reduce((acc, key) => acc[key] || "", client)}
                      </td>
                    ))}
                    <td className="px-6 py-4 text-sm text-gray-700 border-b">
                      {renderActions(client)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
 

function setClients(arg0: (prevContacts: any) => any) {
  throw new Error("Function not implemented.");
}

