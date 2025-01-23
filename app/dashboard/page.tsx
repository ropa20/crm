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
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import Loader from "../components/loader";
import Pagination from "../components/pagination";
interface IUserDetails {
  studentReg: any;
  email: string;
  name: string;
}

const Dashboard = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // State
  const [loading, setLoading] = useState(false);
  const [modalData, setModalData] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filteredClients, setFilteredClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [todayInterested, setTodayInterested] = useState<number>(0);
  const [totalFollow, setTotalFollow] = useState<number>(0);;
  const [todayFollow, setTodayFollow] = useState<number>(0);
  const [totalInterested, setTotalInterested] = useState<number>(0);
  const [summary, setSummary] = useState<any | null>(null);
  const [loadingClients, setLoadingClients] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1)

  const columns2 = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    { header: "Employee", accessor: "employee.name", type: "text" },
    { header: "State", accessor: "state", type: "text" },
  ];
  const columns = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    // { header: "Email", accessor: "email", type: "text" },
    { header: "Employee", accessor: "employee.name", type: "text" },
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

 
  const [weeklyInterested, setWeeklyInterested] = useState<number>(0);
  const [monthlyInterested, setMonthlyInterested] = useState<number>(0);
  const [weeklyFollow, setWeeklyFollow] = useState<number>(0);
  const [monthlyFollow, setMonthlyFollow] = useState<number>(0);
 
  const handleButtonClick = async (status: string, timeFrame?: string) => {
    setLoadingClients(true);
    setError(null);
  
    try {
      const response = await axios.get(`/api/database/student-database/total?status=${status}`);
      let data = response.data?.students;
  
      // Get today's date components for comparison
      const today = new Date();
      const todayDate = today.toISOString().split("T")[0]; // Get today's date in YYYY-MM-DD format
      const todayYear = today.getFullYear();
      const todayMonth = today.getMonth();
      const todayDay = today.getDate();
  
      let startOfWeek: Date;
      let startOfMonth: Date;
  
      // For weekly comparison (last 7 days)
      const startOfLastWeek = new Date(today);
      startOfLastWeek.setDate(todayDay - 7);
  
      // For monthly comparison (first day of the current month)
      startOfMonth = new Date(todayYear, todayMonth, 1);
  
      if (timeFrame) {
        if (timeFrame === "TODAY") {
          // Filter data for today
          setLoading(true)
          data = data.filter((item: any) => {
            const statusDate = new Date(item.statusUpdatedAt).toISOString().split("T")[0];
            return status === item.status && statusDate === todayDate;
          });
  
          if (status === "INTERESTED") {
            setTodayInterested(data.length);
          } else if (status === "FOLLOW UP") {
            setTodayFollow(data.length);
          }
        }
  
        if (timeFrame === "WEEKLY") {
          // Filter data for the last 7 days (not just today)
          data = data.filter((item: any) => {
            const statusDate = new Date(item.statusUpdatedAt);
            return status === item.status && statusDate >= startOfLastWeek && statusDate;
          });
  
          if (status === "INTERESTED") {
            setWeeklyInterested(data.length);
          } else if (status === "FOLLOW UP") {
            setWeeklyFollow(data.length);
          }
        }
  
        if (timeFrame === "MONTHLY") {
          // Filter data for the current month
          data = data.filter((item: any) => {
            const statusDate = new Date(item.statusUpdatedAt);
            return status === item.status && statusDate >= startOfMonth && statusDate;
          });
  
          if (status === "INTERESTED") {
            setMonthlyInterested(data.length);
          } else if (status === "FOLLOW UP") {
            setMonthlyFollow(data.length);
          }
        }
        setLoading(false)
      }
  
      let totalCount = response?.data?.totalCount;
      if (status === "INTERESTED") {
        setTotalInterested(totalCount);
      }
      if (status === "FOLLOW UP") {
        setTotalFollow(totalCount);
      }
  
      setFilteredClients(data);
      setTotalPages(response?.data?.totalPages)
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
    handleButtonClick("INTERESTED", "TODAY")
    handleButtonClick("FOLLOW UP", "TODAY") 
  }, []);
  useEffect(() =>{
    handleButtonClick("INTERESTED", "WEEKLY")
    handleButtonClick("FOLLOW UP", "WEEKLY")

  },[])

  useEffect(() =>{
    handleButtonClick("INTERESTED", "MONTHLY")
    handleButtonClick("FOLLOW UP", "MONTHLY")

  }, [])

  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isModalOpen]);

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
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setModalData([]);
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
    }
  }; 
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
  const renderActions = (item: any) => (
    <>
      {/* <button
        className="h-5 w-5 text-bloodred hover:text-red-700 transition"
        onClick={() => {
          setSelectedItem(item); // Set the selected item to delete
          setShowModal(true); // Open the delete confirmation modal
        }}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button> */}
    </>
  );
  if(loading || loadingClients){
    return<Loader />
  }

  return (
    <RouteGuard requiredPermission="dashboard">   
      <div className="container max-w-8xl mx-auto my-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Section 1: Today's Achievement */}
          <div className="p-5 border rounded-lg shadow-lg bg-gradient-to-r from-blue-900 to-deepblue">
            <h2 className="text-lg mb-4 border-b pb-2 text-white">
              Today's Achievement
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick("INTERESTED", "TODAY");setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                  Interested Clients
                </button>
                <div className="text-white">{todayInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick("FOLLOW UP", "TODAY");setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                >
                  Follow-up Clients
                </button>
                <div className="text-white">{todayFollow} </div>
              </div>
            </div>
          </div>
          {/* Section 2: weekly Achievement */}
          <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-green-900 to-parrotgreen">
            <h2 className="text-lg text-white mb-4 border-b pb-2">
              Weekly Achievement
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <button
                  onClick={() => { handleButtonClick('INTERESTED', 'WEEKLY'); setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                  Interested Clients
                </button>
                <div className="text-white">{weeklyInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick("FOLLOW UP", "WEEKLY");setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                >
                  Follow-up Clients
                </button>
                <div className="text-white">{weeklyFollow} </div>
              </div>
            </div>
          </div>
        </div>
      </div>
        <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Section 1: monthly Achievement */}
          <div className="p-6 border rounded-lg shadow-lg bg-gradient-to-r from-blue-900 to-deepblue">
            <h2 className="text-lg mb-4 border-b pb-2 text-white">
              Monthly Achievement
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick('INTERESTED', 'MONTHLY');setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                  Interested Clients
                </button>
                <div className="text-white">{monthlyInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick('FOLLOW UP', 'MONTHLY');setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                >
                  Follow-up Clients
                </button>
                <div className="text-white">{monthlyFollow} </div>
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
                  onClick={() => {handleButtonClick("INTERESTED"); setIsModalOpen(true)}}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                >
                Interested Clients
                </button>
                <div className="text-white">{totalInterested} </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => {handleButtonClick("FOLLOW UP");setIsModalOpen(true)}}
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
       <div className="bg-transparent p-6 rounded-lg flex flex-col items-center">
         <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
         <p className="mt-4 text-blue-800 text-lg font-semibold">Loading, please wait...</p>
       </div>
     </div>
      
      ) : (
        <div className="h-[400px] overflow-y-auto">
          <Table
            data={filteredClients}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            // handleView={handleView}
          />
        <div className="flex items-center justify-center py-4">
        <button
          onClick={handlePreviousPage}
          className="bg-gradient-to-r from-green-900 to-parrotgreen text-white py-1 px-3 rounded hover:bg-blue-700"
          disabled={currentPage === 1} // Disable when on the first page
        >
          Previous
        </button>
        {/* Page number buttons */}
        <div className="flex space-x-2 mx-4 overflow-x-auto">
          {Array.from({ length: totalPages }, (_, index) => (
            <button
              key={index}
              onClick={() => handlePageChange(index + 1)}
              className={`py-1 px-3 rounded ${currentPage === index + 1 ? 'bg-deepblue text-white' : 'bg-gray-200 text-gray-800'} hover:bg-blue-500`}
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
      {/* <ECommerce /> */}
     
    </RouteGuard>
  );


  
};

export default Dashboard;
