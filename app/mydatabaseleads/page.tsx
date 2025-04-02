"use client";

import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { useEmployeeContext } from "../contexts/employeeContext";
import Loader from "../components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell, faDatabase, faEye, faFilter, faPhone, faTimes, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import CourseModal from "../components/courseModal";
import DbStatusModal from "../components/dbStatusModal";
import RemarkModal from "../components/remarkModal";
import CallModal from "../components/callModal";
import Pagination from "../components/pagination";
import TransferModal from "../components/transferModal";
import { usePersistentTab } from "../hooks/usePersistentTab";
import { usePersistentPage } from "../hooks/usePersistentPage";
import ReminderModal from "../components/reminderModal";

const options = [
  { value: "LEADS", label: "LEADS" },
  { value: "DATABASE LEADS", label: "DATABASE" },
];
const leadsOptions = [
  { value: "GROUND LEADS", label: "GROUND LEADS" },
  { value: "WALKING LEADS", label: "WALKING LEADS" },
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
const courseOptions = [
  { label: "BACHELORS", value: "BACHELORS" },
  { label: "MASTERS", value: "MASTERS" },
  { label: "MBA", value: "MBA" },
  { label: "MBBS", value: "MBBS" },
  { label: "MEDICAL", value: "MEDICAL" },
  { label: "SPOKEN ENGLISH", value: "SPOKEN ENGLISH" },
  { label: "IELTS COURSE", value: "IELTS COURSE" },
  { label: "TESTAS COURSE", value: "TESTAS COURSE" },
  { label: "GERMAN LANGUAGE COURSE", value: "GERMAN LANGUAGE COURSE" },
  { label: "WORKING VISA", value: "WORKING VISA" },
  { label: "OTHERS", value: "OTHERS" },
]
const leadsColumns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  {
    header: "Called at",
    accessor: "calledAt[0]",
    type: "dateTime",
  },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Transfer to", accessor: "transferTo.name", type: "transfer" },
  { header: "Remark", accessor: "remark", type: "remark" },
];

const DatabaseContentPage = () => {
  const router = useRouter();
  const { employeeId, employeeName } = useEmployeeContext();

  const [leads, setLeads] = useState<any[]>();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { activeTab, changeTab } = usePersistentTab("GROUND LEADS");
    
  const { currentPage, changePage } = usePersistentPage(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setPageLimit] = useState(10);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [totalStatus, setTotalStatus] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lookingFor, setLookingFor] = useState<string>("")
  // Fetch leads for a given status and page
  const fetchLeads = async (status: string, currentPage: number) => {
    setLoading(true);
    try {
      if (!employeeId) return;
      // Build the base URL with common query parameters
      let url = `/api/leads/student-leads?assignId=${employeeId}&status=${status}&page=${currentPage}&limit=${limit}&searchTerm=${searchQuery}&course=${lookingFor}&sort=sort`;
      // Append category based on the activeTab
      if (activeTab === "GROUND LEADS") {
        url += "&category=GROUND";
      } else if (activeTab === "WALKING LEADS") {
        url += "&category=WALKING";
      }
      console.log("Fetching leads from URL:", url); // Debug log
      const response = await axios.get(url);
      setLeads({
        //@ts-ignore
        data: response.data.students || [],
        totalStatusCount: response.data.totalStatusCount || 0,
        totalCount: response.data.totalCount || 0,
      });
      setTotalPages(response.data.totalPages);
    } catch (err) {
      console.error("Error fetching leads:", err);
      setError("Failed to fetch leads.");
    } finally {
      setLoading(false);
    }
  };
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    changePage(1)
    fetchLeads(statusFilter, currentPage)
  };
  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };
  const handleRemark = async (remark: string[], remarkUpdatedAt?: string[]) => {    
    if (selectedItem) {
      const payload = {
        ...selectedItem,
        remark: remark,
        remarkUpdatedAt: remarkUpdatedAt
      };
      try {
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage)
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        status: status,
        statusUpdatedAt: createdAt,
      };
      try {
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage)
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleCourse = async (course: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, course: course };
      try {
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          setShowCourseModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleCalling = async () => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const updatedCalledAt = Array.isArray(selectedItem.calledAt)
        ? [istDate.toISOString(),...selectedItem.calledAt]
        : [istDate.toISOString()];
      const payload = {
        ...selectedItem,
        calledAt: updatedCalledAt,
      };
      try {
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage)
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleTransfer = async (transferTo: any) => {
    if (selectedItem && employeeId) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const transferAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        transferAt,
        transferTo,
        transferFrom:{
          id : employeeId,
          //@ts-ignore
          name : employeeName
        }
      };
      try {
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage)
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating transfer:", error);
      }
    }
  };
  const handleView = (item: any) => {
    router.push(`/mydatabaseleads/myleads/${item._id}`);
  };
  const handleNavigation = (tab: string) => {
    changePage(1)
    if (tab === "DATABASE LEADS"){
      router.push("/mydatabaseleads/mydatabase");
    }
    else {
      changeTab(tab)
      setStatusFilter("ALL")
      fetchLeads("ALL", 1)
    }
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      // fetchClientsByStatus(statusFilter, searchQuery, page);
    }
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
  const openTransferModal = (item: any) => {
    setSelectedItem(item);
    setShowTransferModal(true);
  };
  const openReminderModal = (item: any) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };
  useEffect(() => {
    const timer = setTimeout(() => {
      if (employeeId) {
        fetchLeads(statusFilter, currentPage)
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [employeeId, activeTab, statusFilter, currentPage, limit,showCourseModal, searchQuery, lookingFor]);

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
      <button className="h-5 w-5" onClick={() => openReminderModal(item)}>
        <FontAwesomeIcon icon={faBell} />
      </button>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );
  if (loading && !searchQuery) {
    return <Loader />;
  }
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <h1 className="md:text-3xl text-lg text-deepblue w-full">My Database & Ground Leads</h1>
      </div>
      
      <div className="flex space-x-4 mt-10 px-4 md:gap-5 items-center">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => handleNavigation(location.value)}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-5 rounded-lg shadow-md transition-colors duration-200 ${
              location.value === "LEADS"
                ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <div className="flex items-center justify-start gap-2">
              <div className="flex items-center justify-center w-8 h-8 bg-white rounded-full p-1">
                <FontAwesomeIcon icon={faDatabase} className="text-green-800 h-5 w-5" />
              </div>
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.label}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex w-1/2 mt-5 mx-5 gap-4">
      {leadsOptions.map((lead, index) => (
        <div
          key={index}
          onClick={() => handleNavigation(lead.value)}
          className={`px-5 py-2 rounded-lg ${
            lead.value === "GROUND LEADS"
              ? "bg-green-400 hover:bg-green-900"
              : "bg-red-400 hover:bg-red-500"
          } text-white text-sm font-medium shadow-md cursor-pointer ${
            activeTab === lead.value ? "outline outline-2 outline-deepblue" : ""
          }`}
        >
          {lead.value}
        </div>
      ))}
      </div>
      <div className="flex space-x-4 overflow-x-auto p-2 mt-4 mx-4">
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
            const statusCount = totalStatus?.[status] || 0;
            let countToShow = 0;
            if (status === "ALL") {
              //@ts-ignore
              countToShow = leads?.totalCount || 0;
            } 
            else {
              { /* @ts-ignore */ }
              countToShow = leads?.totalStatusCount?.[status || 0];
            }
            return (
              <button
                key={status}
                className={`px-1 py-1 rounded-lg text-white ${statusColor} ${statusFilter === status ? "ring-2 ring-offset-1 ring-deepblue" : ""}`}
                onClick={() => handleStatusFilter(status)}
              >

                {status} ({countToShow})
              </button>
            );
          })}
      </div>
      <div className="flex flex-wrap gap-4 my-6">
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Search by name or mobile"
        className="mx-5 border p-2 w-full md:w-1/2 rounded-lg" />
      {/* Filters */}
        <div className="relative flex flex-col w-64">
          <div className="relative">
            <select
              value={lookingFor}
              onChange={(e) => setLookingFor(e.target.value)}
              className="border p-2 rounded-lg w-full"
            >
              <option value="">All Courses</option>
              {courseOptions.map((course, index) => (
                <option key={index} value={course.value}>
                  {course.value}
                </option>
                ))}
            </select>
            {lookingFor && (
            <button
              onClick={() => setLookingFor("")}
              className="absolute right-5 top-2 text-gray-500 hover:text-bloodred"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
              )}
          </div>
       </div>
      </div>
      <div className="my-2 px-2">
        {/* @ts-ignore */}
        <Table data={leads?.data}
         //@ts-ignore 
         columns={leadsColumns } 
        //  handleView={handleView}
         onStatusChangeClick={openStatusModal}
         onCourseChangeClick={openCourseModal}
         onRemarkChangeClick={openRemarkModal}
         actions={renderActions}
         pagination="manual"
         itemsPerPage={limit}
         onEmployeeSelect={openTransferModal}
         db={currentPage - 1}
         />
       <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onPageLimitChange={(limit) => {
            setPageLimit(limit); 
            changePage(1);    
        }}
        pageLimit={limit}
      />
      </div>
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
      />
      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
        initialValues={selectedItem?.remark}
        initialDates={selectedItem?.remarkUpdatedAt}
      />
      <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
      />
      <TransferModal
        show={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onTransferClient={handleTransfer}
      />
      {/* @ts-ignore */}
      {isModalOpen && <ReminderModal onClose={() => setIsModalOpen(false)} selectedItem={selectedItem} />}
    </div>
  );
};
const DatabasePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DatabaseContentPage />
    </Suspense>
  );
};
export default DatabasePage
