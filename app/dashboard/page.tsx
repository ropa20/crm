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
import RouteGuard from "../components/routegaurd";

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
  const [todayInterested, setTodayInterested] = useState<number>(0);
  const [totalFollow, setTotalFollow] = useState<number>(0);
  const [todayFollow, setTodayFollow] = useState<number>(0);
  const [totalInterested, setTotalInterested] = useState<number>(0);
  const [summary, setSummary] = useState(null);

  const columns = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    // { header: "Email", accessor: "email", type: "text" },
    { header: "State", accessor: "state", type: "text" },
    { header: "Date", accessor: "date", type: "text" },
    { header: "Time", accessor: "time", type: "text" },
    { header: "Status", accessor: "status", type: "status" },
    { header: "Looking for", accessor: "course", type: "course" },
    { header: "Remark", accessor: "remark", type: "remark" },
  ];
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
  const handleButtonClick = async (status: string, today?: string) => {
    setIsModalOpen(true);
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(
        `/api/database/student-database?status=${status}`
      );
      let data = response.data;

      // If `today` is present, filter data by `statusUpdatedAt` for today's date
      if (today) {
        const todayDate = new Date().toISOString().split("T")[0]; // Get today's date in YYYY-MM-DD format
        data = data.filter((item: any) => {
          if (!item.statusUpdatedAt) return false; // Check if `statusUpdatedAt` exists
          const statusDate = new Date(item.statusUpdatedAt)
            .toISOString()
            .split("T")[0];
          return statusDate === todayDate;
        });
      }

      setFilteredClients(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load data. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await fetch("/api/dashboard/summary");
        const data = await response.json();
        if (response.ok) {
          setSummary(data);
        } else {
          setError(data.error);
        }
      } catch (error) {
        setError("Failed to fetch summary.");
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  useEffect(() => {
    fetchAndSetData();
  }, []);
  useEffect(() => {
    if (isModalOpen) {
      // Disable body scrolling when modal is open
      document.body.style.overflow = "hidden";
    } else {
      // Enable body scrolling when modal is closed
      document.body.style.overflow = "auto";
    }

    // Cleanup: Ensure that the body overflow is reset when the component unmounts
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isModalOpen]);
  const fetchAndSetData = async () => {
    try {
      const response = await axios.get("/api/database/student-database"); // Replace with your actual API endpoint
      const data = response.data;

      // Get today's date in 'YYYY-MM-DD' format
      const todayDate = new Date().toISOString().split("T")[0];

      // Filter data based on today's date and status
      const todayData = data.filter((item: any) => {
        if (!item.statusUpdatedAt) return false; // Check if `statusUpdatedAt` exists
        const statusDate = new Date(item.statusUpdatedAt)
          .toISOString()
          .split("T")[0];
        return statusDate === todayDate;
      });
      // Set the state values based on the filtered data
      setTodayInterested(
        todayData.filter((item: any) => item.status === "INTERESTED").length
      );
      setTotalFollow(
        data.filter((item: any) => item.status === "FOLLOW UP").length
      );
      setTodayFollow(
        todayData.filter((item: any) => item.status === "FOLLOW UP").length
      );
      setTotalInterested(
        data.filter((item: any) => item.status === "INTERESTED").length
      );
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        console.log("Deleting item:", selectedItem);
        await axios.delete(
          `/api/database/student-database?id=${selectedItem._id}`
        );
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
    router.push(`/database/${item.databaseId}/${item._id}`);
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
    <RouteGuard requiredPermission="dashboard">
      <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Section 1: Today's Achievement */}
          <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-blue-900 to-deepblue">
            <h2 className="text-lg mb-4 border-b pb-2 text-white">
              Today's Achievement
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <button
                  onClick={() => handleButtonClick("INTERESTED", "TODAY")}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                  Interested Clients
                </button>
                <div className="text-white">{todayInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => handleButtonClick("FOLLOW UP", "TODAY")}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                >
                  Follow-up Clients
                </button>
                <div className="text-white">{todayFollow} </div>
              </div>
            </div>
          </div>
          {/* Section 2: Total Achievement */}
          <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-green-900 to-parrotgreen">
            <h2 className="text-lg text-white mb-4 border-b pb-2">
              Total Achievement
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <button
                  onClick={() => handleButtonClick("INTERESTED")}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                  Interested Clients
                </button>
                <div className="text-white">{totalInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => handleButtonClick("FOLLOW UP")}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                >
                  Follow-up Clients
                </button>
                <div className="text-white">{totalFollow} </div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center px-4 mt-5 text-2xl text-deepblue">
          Current status
        </div>

        <div className="flex flex-col md:flex-row px-4 w-full justify-start gap-5 my-5">
          {summary &&
            Object.entries(summary).map(([label, value], index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white p-5 rounded-xl md:w-1/3 w-full bg-gradient-to-r from-blue-300 to-blue-100"
              >
                <div className="flex flex-col pr-5">
                  <div className="lg:text-2xl text-deepblue">
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </div>
                  {/* @ts-ignore */}
                  <div className="text-3xl text-deepblue">{value}</div>
                </div>
                <CircularProgressBar
                  size={60}
                  strokeWidth={5}
                  //@ts-ignore
                  percentage={value?.toString()}
                />
              </div>
            ))}
        </div>

        <div className="flex items-center px-4 my-5 text-2xl text-deepblue">
          Overall info
        </div>

        <div className="flex flex-col md:flex-row justify-start gap-10">
          <div className="flex flex-col w-2/5">
            {dummyData2.slice(0, 3).map((item, index) => (
              <div
                key={index}
                className="flex items-center p-5 rounded-xl gap-10 mb-5 w-full justify-start bg-gradient-to-r from-green-100 to-parrotgreen"
              >
                <FontAwesomeIcon
                  icon={item.icon}
                  size="xl"
                  className="text-deepblue"
                />
                <div className="flex flex-col pr-5">
                  <div className="text-lg text-deepblue">{item.label}</div>
                  <div className="text-3xl">{item.value}</div>
                </div>
                <div className="ml-16">
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    size="xl"
                    className="text-deepblue"
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col w-2/5">
            {dummyData2.slice(0, 3).map((item, index) => (
              <div
                key={index}
                className="flex items-center p-5 rounded-xl gap-10 mb-5 w-full justify-start bg-gradient-to-r from-green-100 to-parrotgreen"
              >
                <FontAwesomeIcon
                  icon={item.icon}
                  size="xl"
                  className="text-deepblue"
                />
                <div className="flex flex-col pr-5">
                  <div className="text-lg text-deepblue">{item.label}</div>
                  <div className="text-3xl">{item.value}</div>
                </div>
                <div className="ml-18">
                  <FontAwesomeIcon
                    icon={faArrowRight}
                    size="xl"
                    className="text-deepblue"
                  />
                </div>
              </div>
            ))}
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
                  //@ts-ignore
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
    </RouteGuard>
  );
};

export default Dashboard;
