"use client";
import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan, faStore, faPhone } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import StatusModal from "../components/statusModal";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import CallModal from "../components/callModal";
import RemarkModal from "../components/remarkModal";
import CourseModal from "../components/courseModal";
import DbStatusModal from "../components/dbStatusModal";
import Loader from "../components/loader";
import { usePersistentTab } from "../hooks/usePersistentTab";
import { usePersistentPage } from "../hooks/usePersistentPage";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Enquired At", accessor: "createdAt", type: "dateTime" },
  {
    header: "Called at",
    accessor: "calledAt[0]",
    type: "dateTime",
  },
  { header: "Status", accessor: "action", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark[0]", type: "remark" },
];
const options = [
  { value: "FREE COUNSELLING", label: "FREE COUNSELLING", url: "contact" },
  { value: "EXPERT", label: "TALK TO EXPERT", url: "checkout" },
  { value: "VISIT", label: "VISIT US", url: "visit" },
  { value: "CONTACT", label: "CONTACT US", url: "contact" },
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
const EnquiryPageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [filteredEnquiries, setFilteredEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);

  const [filterDate, setFilterDate] = useState<string>("");

  const { activeTab, changeTab } = usePersistentTab("FREE COUNSELLING");
  
  const { currentPage, changePage } = usePersistentPage(1);
  const [totalPages, setTotalPages] = useState(1);

  const [totalAllCount, setTotalAllCount] = useState(1);
  const [totalCalls, setTotalCalls] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [totalStatus, setTotalStatus] = useState<any>([]); 

  function getUrlByValue(value: string): string | undefined {
    const option = options.find(opt => opt.value === value);
    return option?.url;
  }
  const fetchEnquiries = async (page= currentPage) => {
    setLoading(true);
    setError(null);    
    const activeurl = getUrlByValue(activeTab)
    try {
      // Build the API URL based on the tab
      let url = `/api/${activeurl}?page=${page}`;
      if (activeurl === "contact") {
        url += `&flag=${activeTab}`;
      }
  
      // Fetch data from the API
      const response = await axios.get(url);
      let data = response.data?.contacts || [];
      const totalPages = response?.data?.totalPages || 0;
  
      // Filter data for "contact" tab
      if (activeurl === "contact") {
        data = data.filter((enquiry: any) => enquiry.flag === activeTab);
      }
  
      // Update state variables
      setEnquiries(data);
      setTotalPages(totalPages);
      setTotalStatus(response?.data?.statusCounts)      
      setTotalAllCount(response?.data?.totalStatusCount)
    } catch (err) {
      console.error("Error fetching enquiries:", err);
      setError("Failed to load enquiries.");
    } finally {
      setLoading(false);
    }
  }; 
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEnquiries(currentPage);
    }, 500); // Delay of 500 milliseconds
  
    // Clear the timeout if the effect is re-run or the component unmounts
    return () => clearTimeout(timer);
  }, [activeTab, currentPage]);
  
  useEffect(() => {
    if (filterDate) {      
      const filtered = enquiries?.filter((enquiry) => {
        const enquiryDate = new Date(enquiry?.createdAt)
          .toISOString()
          .split("T")[0];
          console.log(enquiryDate, enquiry?.createdAt);
        return enquiryDate === filterDate;
      });
      setFilteredEnquiries(filtered);
    } else {
      setFilteredEnquiries(enquiries);
    }
  }, [filterDate, enquiries]);
  const handleView = (item: any) => {
    const url = getUrlByValue(activeTab)
    router.push(`/${url}/${item._id}`);
  };
  const handleDelete = async () => {
    if (selectedItem) {
      const url = getUrlByValue(activeTab)
      try {
        await axios.delete(`/api/${url}?id=${selectedItem._id}`);
        setEnquiries((prevEnquiries) =>
          prevEnquiries.filter((enquiry) => enquiry._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting enquiry:", error);
        setError("Failed to delete enquiry.");
      } finally {
        await fetchEnquiries(currentPage);
      }
    }
  };
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, action: status };
      const url = getUrlByValue(activeTab)
      try {
        const response = await axios.put(
          `/api/${url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(currentPage); // Refresh the list after successful update
          setShowStatusModal(false); // Close the modal
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleCourse = async (course: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, course: course };
      const url = getUrlByValue(activeTab)
      try {
        const response = await axios.put(
          `/api/${url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(currentPage); 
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
      const url = getUrlByValue(activeTab)
      try {
        const response = await axios.put(
          `/api/${url}?id=${selectedItem._id}`,
          payload
        );
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchEnquiries(currentPage); 
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const remarkUpdatedAt = Array.isArray(selectedItem.remarkUpdatedAt)
        ? [istDate.toISOString(),...selectedItem.remarkUpdatedAt]
        : [istDate.toISOString()];

      const updatedRemark = Array.isArray(selectedItem.remark)
        ? [remark,...selectedItem.remark]
        : [remark];
        
      const payload = {
        ...selectedItem,
        remark: updatedRemark,
        remarkUpdatedAt: remarkUpdatedAt
      };
      const url = getUrlByValue(activeTab)
      try {
        const response = await axios.put(
          `/api/${url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(currentPage); 
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    changePage(1)
    fetchEnquiries(currentPage);
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      fetchEnquiries(page); 
    }
  }; 
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      changePage(currentPage - 1);
      fetchEnquiries(currentPage - 1);
    }
  }; 
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      changePage(currentPage + 1);
      fetchEnquiries(currentPage + 1);
    }
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const openRemarkModal = (item: any) => {
    setSelectedItem(item);
    setShowRemarkModal(true);
  };
  const openStatusModal = (item: any) => {
    setSelectedItem(item);
    setShowStatusModal(true);
  };
  const openCallModal = (item: any) => {
    setSelectedItem(item);
    setShowCallModal(true);
  };
  const openCourseModal = (item: any) => {
    setSelectedItem(item);
    setShowCourseModal(true);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "enquiry", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={(e) => {
            e.stopPropagation(); 
            openDeleteModal(item);
          }}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return <div>{error}</div>;
  }

  return (
    <RouteGuard requiredPermission="enquiry">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue">Enquiries</div>
        </div>
        <div className="flex overflow-x-auto space-x-4 mt-5 px-2 md:px-4 gap-3 md:gap-5 scrollbar-hide">
          {options.map((tab) => (
            <div
              key={tab.value}
              onClick={() => {changeTab(tab.value); changePage(1)}}
              className={`flex-shrink-0 w-38 md:w-auto my-1 rounded-lg cursor-pointer text-gray-600 p-2 ${
                (activeTab === tab.value)
                  ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                  : "bg-gray-200 hover:bg-gray-300"
              }`}
            >
              <div className="flex gap-2 items-center px-2">
                <div className="flex border border-white rounded-full p-2 md:p-5">
                  <FontAwesomeIcon icon={faStore} />
                </div>
                <div className="text-xs md:text-sm font-semibold">
                  {tab?.value}
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* Status Filter */}
        {<div className="flex space-x-4 overflow-x-auto px-4 p-2">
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
                const filteredItem = totalStatus?.find(item => item.status === status);
                const statusCount= filteredItem?.count;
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
                    onClick={() => {handleStatusFilter(status)}}
                  >
                    {status} ({countToShow})
                  </button>
                );
              })}
        </div>}
        <div className="my-5 px-2">
          <Table
            data={filteredEnquiries}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            onStatusChangeClick={openStatusModal}
            onRemarkChangeClick={openRemarkModal}
            onCourseChangeClick={openCourseModal}
            //@ts-ignore
            db={currentPage - 1}
          />
        </div>
        {totalPages > 1 &&<div className="flex items-center justify-center py-4">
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
        </div>}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
        <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
        />
        <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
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
      />
      </div>
    </RouteGuard>
  );
};
const EnquiryPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EnquiryPageContent />
    </Suspense>
  );
};
export default EnquiryPage;
