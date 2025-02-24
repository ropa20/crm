"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPhone,
  faTrashCan,
  faDownload,
  faDatabase,
  faFilter,
} from "@fortawesome/free-solid-svg-icons";
import CallModal from "@/app/components/callModal";
import DbStatusModal from "@/app/components/dbStatusModal";
import CourseModal from "@/app/components/courseModal";
import RemarkModal from "@/app/components/remarkModal";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import { useEmployeeContext } from "../contexts/employeeContext";
import Loader from "../components/loader";
const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  // { header: "State", accessor: "state", type: "text", hideOnMobile: true },
  {
    header: "Called at",
    accessor: "calledAt",
    type: "dateTime",
  },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Transferred from", accessor: "transferFrom.name", type: "text" },

  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark", type: "remark" },
];
const statusOptions = [
  "ALL",
  "CONVERTED",
  "PAYMENT MODE",
  "INTERESTED",
  "NOT INTERESTED",
  "DNP",
  "FOLLOW UP",
  "SWITCH OFF",
  "CALL DISCONNECTED",
  "OTHERS",
  "TOTAL CALLS"
];
const options = [
  { value: "DATABASE LEADS", label: "DATABASE" },
  { value: "GROUND LEADS", label: "LEADS" },
];
const DatabasePage = () => {
  const router = useRouter();
  const params = useParams();
  const { employeeId } = useEmployeeContext();
  const [contacts, setContacts] = useState<any[]>([]);
  const [database, setDatabase] = useState<any>([]);
  const [filteredContacts, setFilteredContacts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStatus, setTotalStatus] = useState(1);
  const [totalCount, setTotalCount] = useState(1);
  const [totalAllCount, setTotalAllCount] = useState(1);
  const [totalCalls, setTotalCalls] = useState(1);
  const [activeTab, setActiveTab] = useState<string>("DATABASE LEADS"); 
  const [showFilter, setShowFilter] = useState<boolean>(false); 

  const fetchStudentDatabasebyEmployeeId = async (page = 1, status = "ALL", searchTerm = "") => {
    setLoading(true);
    setError(null);
  
    try {
      if (employeeId) {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/leads/student-leads"; // Change the base URL for the "GROUND LEADS" tab
        }
  
        // Fetch data for the specified status
        const response = await axios.get(
          `${baseUrl}?employeeId=${employeeId}&page=${page}&status=${status}&searchTerm=${searchTerm}`
        );
        // Fetch total calls
        const res = await axios.get(
          `${baseUrl}?employeeId=${employeeId}&page=${page}&status=TOTAL CALLS&searchTerm=${searchTerm}`
        );
  
        // Set total calls and other data
        setTotalCalls(res?.data?.totalCount);
  
        if (status === "ALL") {
          setTotalStatus(response?.data?.totalStatusCount);
          setTotalAllCount(response?.data?.totalCount);
          setTotalCount(response?.data?.totalCount);
        }
  
        setContacts(response?.data?.students);
        setFilteredContacts(response?.data?.students);
        setTotalPages(response?.data?.totalPages);
        console.log(response?.data?.students);
      }
    } catch (err) {
      console.error("Error fetching student database:", err);
      setError("Failed to load student database.");
    } finally {
      setLoading(false);
    }
  };
  
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchStudentDatabasebyEmployeeId(1, statusFilter,query)
  };

  useEffect(() => {
    fetchStudentDatabasebyEmployeeId();
  }, [employeeId]);

  useEffect(() => {
    fetchStudentDatabasebyEmployeeId();
  }, [activeTab]);
  // useEffect(() => {
  //   fetchStudentDatabasebyDatabaseId(1,"TOTAL CALLS");
  // }, []);
  // useEffect(() => {
  //   fetchStudentDatabasebyDatabaseId(1,"TOTAL CALLS", searchQuery);
  // }, [searchQuery]);
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/ground-leads/student-database";
        }
  
        await axios.delete(`${baseUrl}?id=${selectedItem._id}`);
        setContacts((prevContacts) =>
          prevContacts.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchStudentDatabasebyEmployeeId(currentPage, statusFilter);
      }
    }
  };
  
  const handleCalling = async () => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const payload = {
        ...selectedItem,
        calledAt: istDate,
      };
  
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/ground-leads/student-database";
        }
  
        const response = await axios.put(`${baseUrl}?id=${selectedItem._id}`, payload);
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
  
        if (response.status === 200) {
          fetchStudentDatabasebyEmployeeId(currentPage, statusFilter);
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        status: status,
        statusUpdatedAt: createdAt,
      };
  
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/ground-leads/student-database";
        }
  
        const response = await axios.put(`${baseUrl}?id=${selectedItem._id}`, payload);
  
        if (response.status === 200) {
          fetchStudentDatabasebyEmployeeId(currentPage, statusFilter);
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  
  const handleTransfer = async (employee: any) => {
    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const createdAt = new Date(now.getTime() + istOffset);
      employee.transferredAt = createdAt;
  
      const payload = {
        ...selectedItem,
        employee,
      };
  
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/ground-leads/student-database";
        }
  
        const response = await axios.put(`${baseUrl}?id=${selectedItem._id}`, payload);
  
        if (response.status === 200) {
          fetchStudentDatabasebyEmployeeId(currentPage, statusFilter);
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating transfer:", error);
      }
    }
  };
  
  const handleCourse = async (course: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, course: course };
  
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/ground-leads/student-database";
        }
  
        const response = await axios.put(`${baseUrl}?id=${selectedItem._id}`, payload);
  
        if (response.status === 200) {
          fetchStudentDatabasebyEmployeeId(currentPage, statusFilter);
          setShowCourseModal(false);
        }
      } catch (error) {
        console.error("Error updating course:", error);
      }
    }
  };
  
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, remark: remark };
  
      try {
        let baseUrl = "/api/database/student-database";
        if (activeTab === "GROUND LEADS") {
          baseUrl = "/api/leads/student-leads"; // Change base URL for "GROUND LEADS"
        }
  
        const response = await axios.put(`${baseUrl}?id=${selectedItem._id}`, payload);
  
        if (response.status === 200) {
          fetchStudentDatabasebyEmployeeId(currentPage, statusFilter); // Refresh data
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating remark:", error);
      }
    }
  };
  
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(1)
    fetchStudentDatabasebyEmployeeId(1, status, searchQuery)
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const openStatusModal = (item: any) => {
    setSelectedItem(item);
    setShowStatusModal(true);
  };
  const openCourseModal = (item: any) => {
    setSelectedItem(item);
    setShowCourseModal(true);
  };
  const openRemarkModal = (item: any) => {
    setSelectedItem(item);
    setShowRemarkModal(true);
  };
  const openCallModal = (item: any) => {
    setSelectedItem(item);
    setShowCallModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/database/${item._id}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchStudentDatabasebyEmployeeId(page, statusFilter, searchQuery);
    }
  }; 
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      fetchStudentDatabasebyEmployeeId(currentPage - 1, statusFilter, searchQuery);
    }
  }; 
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      fetchStudentDatabasebyEmployeeId(currentPage + 1, statusFilter, searchQuery);
    }
  };  
  if (loading) {
    return <Loader />;
  }
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <h1 className="md:text-3xl text-lg text-deepblue w-full">Transferred Leads</h1>
      </div>
      <div className="m-4 flex gap-1">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)} 
          placeholder="Search by name"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>
      <div className="flex space-x-4 mt-5 px-4 md:gap-5 items-center">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => {setActiveTab(location.value);setShowFilter(false)}}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
            activeTab === location.value
            ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
         >
            <div className="flex items-center justify-start gap-2">
              {/* Icon */}
              <div className="flex items-center justify-center w-8 h-8 bg-white rounded-full p-1">
                <FontAwesomeIcon icon={faDatabase} className="text-green-800 h-5 w-5" />
              </div>    
              {/* Tab Label */}
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.value}
              </div>
            </div>
          </div>
         ))}
      </div>
      <div className="flex gap-1 mx-4 mt-5 cursor-pointer" onClick={()=>setShowFilter(!showFilter)}>
        <FontAwesomeIcon icon={faFilter} className="text-green-800 h-5 w-5" />
        <div className="underline">{showFilter? "Hide Filters" : "Show Filters"}</div>
      </div>
      {/* Status Filter */}
      {showFilter && <div className="flex space-x-4 overflow-x-auto px-4 py-2">
        {statusOptions.map((status) => {
          // Determine the color for each status
          let statusColor = "bg-gray-300"; // Default color
          if (status === "ALL") statusColor = "text-sm bg-yellow-500";
          if (status === "CONVERTED")
            statusColor =
              "rounded-lg bg-parrotgreen text-deepblue text-sm font-medium hover:bg-green-100 hover:text-white";
          if (status === "PAYMENT MODE")
            statusColor =
              "rounded-lg bg-green-800 text-green-900 text-sm font-medium hover:bg-green-400 hover:text-white";
          if (status === "INTERESTED")
            statusColor =
              "rounded-lg bg-green-500 text-green-900 text-sm font-medium hover:bg-green-900 hover:text-white";
          if (status === "NOT INTERESTED")
            statusColor =
              "rounded-lg bg-red-500 text-red-900 text-sm font-medium hover:bg-red-900 hover:text-white";
          if (status === "DNP")
            statusColor =
              "rounded-lg bg-orange-600 text-orange-900 text-sm font-medium hover:bg-orange-700 hover:text-white";
          if (status === "FOLLOW UP")
            statusColor =
              "rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white";
          if (status === "SWITCH OFF")
            statusColor =
              "rounded-lg bg-blue-400 text-deepblue text-sm font-medium hover:bg-blue-600 hover:text-white";
          if (status === "CALL DISCONNECTED")
            statusColor =
              "rounded-lg bg-purple-400 text-purple-700 text-sm font-medium hover:bg-purple-600 hover:text-white";
          if (status === "OTHERS")
            statusColor =
              "rounded-lg bg-teal-500 text-teal-800 text-sm font-medium hover:bg-teal-700 hover:text-white";
          if (status === "TOTAL CALLS")
            statusColor =
              "rounded-lg bg-green-900 text-white text-sm font-medium hover:bg-green-800 hover:text-white";

          //@ts-ignore
          const statusCount = totalStatus?.[status] || 0; // Default to 0 if no count found
          let countToShow = 0;

          // Determine which count to display based on the status
          if (status === "ALL") {
            countToShow = totalAllCount;
          } else if (status === "TOTAL CALLS") {
            countToShow = totalCalls; // Assuming totalCalls is a variable holding the total call count
          } else {
            countToShow = statusCount;
          }
          return (
            <button
              key={status}
              className={`px-1 py-1 rounded-lg text-white ${statusColor} ${
                statusFilter === status ? "ring-2 ring-offset-1 ring-deepblue" : ""
              }`}
              onClick={() => handleStatusFilter(status)}
            >
              {status} ({countToShow})
            </button>
          );
        })}
      </div>}

      <div className="my-5">
        <Table
          data={contacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          onStatusChangeClick={openStatusModal}
          onCourseChangeClick={openCourseModal}
          onRemarkChangeClick={openRemarkModal}
          //@ts-ignore
          db={currentPage - 1}
          // handleView={handleView}
        />
      </div>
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

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
      <CourseModal
        show={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        //@ts-ignore
        onCourseChange={handleCourse}
      />
      <DbStatusModal
        show={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        //@ts-ignore
        onStatusChange={handleStatus}
        // onTransferClient={handleTransfer}
      />
      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
      />
      <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
      />
    </div>
  );
};

export default DatabasePage;
