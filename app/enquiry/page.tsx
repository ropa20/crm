"use client";
import { useEffect, useState } from "react";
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

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Enquired At", accessor: "createdAt", type: "dateTime" },
  {
    header: "Called at",
    accessor: "calledAt",
    type: "dateTime",
  },
  { header: "Status", accessor: "action", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark", type: "remark" },
];
const options = [
  { value: "FREE COUNSELLING", label: "FREE COUNSELLING", url: "contact" },
  { value: "EXPERT", label: "TALK TO EXPERT", url: "checkout" },
  { value: "VISIT", label: "VISIT US", url: "visit" },
  { value: "CONTACT", label: "CONTACT US", url: "contact" },
];

const EnquiryPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [filteredEnquiries, setFilteredEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);

  const [filterDate, setFilterDate] = useState<string>("");
  const [activeTab, setActiveTab] = useState<any>(options[0]);

  const fetchEnquiries = async (tab: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/${tab.url}`);
      let data = response.data;
      if (tab.url === "contact") {
        data = data.filter((enquiry: any) => enquiry.flag === tab.value);
      }
      setEnquiries(data);
      setFilteredEnquiries(data);
    } catch (err) {
      setError("Failed to load enquiries.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (filterDate) {
      const filtered = enquiries.filter((enquiry) => {
        const enquiryDate = new Date(enquiry.createdAt)
          .toISOString()
          .split("T")[0];
        return enquiryDate === filterDate;
      });
      setFilteredEnquiries(filtered);
    } else {
      setFilteredEnquiries(enquiries);
    }
  }, [filterDate, enquiries]);

  const handleView = (item: any) => {
    router.push(`/${activeTab.url}/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/${activeTab.url}?id=${selectedItem._id}`);
        setEnquiries((prevEnquiries) =>
          prevEnquiries.filter((enquiry) => enquiry._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting enquiry:", error);
        setError("Failed to delete enquiry.");
      } finally {
        await fetchEnquiries(activeTab);
      }
    }
  };
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, action: status }; // Set status from the argument
      try {
        const response = await axios.put(
          `/api/${activeTab.url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(activeTab); // Refresh the list after successful update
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
      try {
        const response = await axios.put(
          `/api/${activeTab.url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(activeTab); 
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
      const payload = {
        ...selectedItem, // Include other fields if needed
        calledAt: istDate, // Add the full date and time
      };
      try {
        const response = await axios.put(
          `/api/${activeTab.url}?id=${selectedItem._id}`,
          payload
        );
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchEnquiries(activeTab); 
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, remark: remark };
      try {
        const response = await axios.put(
          `/api/${activeTab.url}?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchEnquiries(activeTab); 
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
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
    return <div>Loading enquiries...</div>;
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
        <div className="flex justify-start mt-5 md:px-4 px-2">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="md:px-4 md:py-2 p-2 border rounded-md"
          />
        </div>
        <div className="flex overflow-x-auto space-x-4 mt-5 px-2 md:px-4 gap-3 md:gap-5 scrollbar-hide">
          {options.map((tab) => (
            <div
              key={tab.value}
              onClick={() => setActiveTab(tab)}
              className={`flex-shrink-0 w-38 md:w-auto my-1 rounded-lg cursor-pointer text-gray-600 p-2 ${
                activeTab.label === tab.label
                  ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                  : "bg-gray-200 hover:bg-gray-300"
              }`}
            >
              <div className="flex gap-2 items-center px-2">
                <div className="flex border border-white rounded-full p-2 md:p-5">
                  <FontAwesomeIcon icon={faStore} />
                </div>
                <div className="text-xs md:text-sm font-semibold">
                  {tab.label}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="my-10 px-2">
          <Table
            data={filteredEnquiries}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            onStatusChangeClick={openStatusModal}
            onRemarkChangeClick={openRemarkModal}
            onCourseChangeClick={openCourseModal}
          />
        </div>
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

export default EnquiryPage;
