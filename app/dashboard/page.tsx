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
  faBook,
  faArrowRight,
  faSyncAlt,
  faBlog,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import { useRouter } from "next/navigation";
import RouteGuard from "../components/routegaurd";
import ECommerce from "../components/Dashboard/E-commerce";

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
  const [summary, setSummary] = useState<any | null>(null);
  const [loadingClients, setLoadingClients] = useState(false);
  const columns2 = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    // { header: "Email", accessor: "email", type: "text" },
    { header: "State", accessor: "state", type: "text" },
  ];
  const columns = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    // { header: "Email", accessor: "email", type: "text" },
    { header: "State", accessor: "state", type: "text" },
    {
      header: "Called at",
      accessor: "calledAt",
      type: "dateTime",
    },
    { header: "Status", accessor: "status", type: "status" },
    { header: "Looking for", accessor: "course", type: "course" },
    { header: "Remark", accessor: "remark", type: "remark" },
  ];
  const dummyData2 = [
    {
      label: "Total Employees",
      value: summary?.employees || 0,
      icon: faPeopleGroup,
      link: "/employee",
    },
    {
      label: "Total Enqueries",
      value: summary?.enquiry || 0,
      icon: faPhone,
      link: "/enquiry",
    },
    {
      label: "Total Clients",
      value: summary?.clients || 0,
      icon: faStore,
      link: "/client",
    },
  ];
  const dummyData3 = [
    {
      label: "My DataBase",
      value: summary?.mydatabase || 0,
      icon: faSyncAlt,
      link: "/mydatabase",
    },
    {
      label: "Counselling",
      value: summary?.counselling || 0,
      icon: faBook,
      link: "/counselling",
    },
    { label: "Blogs", value: summary?.blogs || 0, icon: faBlog, link: "/blog" },
    /*     { label: "Total Employees", value: "15" }, */
    // { label: "Total Enqueries", value: "3" },
    // { label: "Total Clients", value: "10" },
  ];

  const handleRedirect = (link: string) => {
    router.push(link);
  };

  const handleButtonClick = async (status: string, today?: string) => {
    setIsModalOpen(true);
    setLoadingClients(true);
    setError(null);
  
    try {
      const response = await axios.get(
        `/api/database/student-database?status=${status}`
       
      );
      let data = response.data;
  
      if (today) {
        const todayDate = new Date().toISOString().split("T")[0];
        data = data.filter((item: any) => {
          if (!item.statusUpdatedAt) return false;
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
      setLoadingClients(false);
    }
  };
  
  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const response = await axios.get("/api/dashboard/summary");
        if (response.status === 200) {
          setSummary(response.data); // Ensure the API response matches the expected structure
        } else {
          setError("Failed to fetch summary data.");
        }
      } catch (err) {
        console.error("Error fetching summary:", err);
        setError("An error occurred while fetching summary data.");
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
      setData(data);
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
      {/* <button
        className="h-4 w-4 text-bloodred hover:text-red-700 transition"
        onClick={() => {
          setSelectedItem(item); // Set the selected item to delete
          setShowModal(true); // Open the delete confirmation modal
        }}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button> */}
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
        <div className="flex items-center mt-5 text-2xl text-deepblue">
          Current status
        </div>

        <div className="flex flex-col md:flex-row w-full justify-start gap-5 my-5">
          {summary &&
            Object.entries(summary).map(([label, value], index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white px-5 py-2 rounded-xl w-full bg-gradient-to-r from-blue-500 to-deepblue"
              >
                <div className="flex flex-col pr-5">
                  <div className="lg:text-m text-white">
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </div>
                </div>
                <CircularProgressBar
                  size={35}
                  strokeWidth={4}
                  //@ts-ignore
                  percentage={value?.toString()}
                />
              </div>
            ))}
        </div>

        {/* <div className="flex items-center px-4 my-5 text-2xl text-deepblue">
          Overall info
        </div>

        <div className="flex flex-col md:flex-row justify-start gap-10">
          <div className="flex flex-col w-2/5">
            {dummyData2.map((item, index) => (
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
                    className="text-deepblue cursor-pointer"
                    onClick={() => handleRedirect(item.link)} // Redirect when clicked
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col w-2/5">
            {dummyData3.map((item, index) => (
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
                    className="text-deepblue cursor-pointer"
                    onClick={() => handleRedirect(item.link)} // Redirect when clicked
                  />
                </div>
              </div>
            ))}
          </div>
        </div> */}
        {/* <div className="border"></div>
        <div className="flex justify-between items-center bg-gradient-to-r from-blue-500 to-deepblue shadow-lg h-[550px] w-full p-10 rounded-lg">
          <div className=""></div>
          <MyChart />
          <div className="bg-deepblue w-1/2 h-full rounded-lg">
            <Table
              data={data}
              //@ts-ignore
              columns={columns2}
              actions={renderActions}
              handleView={handleView}
            />
          </div>
        </div> */}
        {/* Modal */}
        {isModalOpen && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-deepblue">Clients Table</h2>
        <button
          onClick={closeModal}
          className="text-bloodred hover:text-red-700 transition"
        >
          Close
        </button>
      </div>

      {loadingClients ? (
       <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
       <div className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
         <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
         <p className="mt-4 text-blue-800 text-lg font-semibold">Loading, please wait...</p>
       </div>
     </div>
      
      ) : (
        <div className="overflow-x-auto">
          <Table
            data={filteredClients}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>
      )}

      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  </div>
)}

      </div>
      <ECommerce />
      <div className="container bg-deepblue w-1/2 h-full rounded-lg">
        <Table
          data={data}
          //@ts-ignore
          columns={columns2}
          actions={renderActions}
          handleView={handleView}
        />
      </div>
    </RouteGuard>
  );
};

export default Dashboard;
