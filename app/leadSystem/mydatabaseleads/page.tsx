"use client";

import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../../components/table";
import { useRouter } from "next/navigation";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Loader from "../../components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell, faDatabase, faEye, faFilter, faPhone, faTimes, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import CourseModal from "../../components/courseModal";
import DbStatusModal from "../../components/dbStatusModal";
import RemarkModal from "../../components/remarkModal";
import CallModal from "../../components/callModal";
import Pagination from "../../components/pagination";
import TransferModal from "../../components/transferModal";
import { usePersistentTab } from "../../hooks/usePersistentTab";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import ReminderModal from "../../components/reminderModal";
import EmployeeListModal from "../../components/employeeModal";
import apiClient from "../../utils/apiClient";
import usePersistentState from "../../hooks/usePersistentState";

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
const updatedOptions = [
  { label: "UPDATED", value: "UPDATED" },
  { label: "NOT UPDATED", value: "NOT UPDATED" },
]
const types = ["GROUND", "WALKING"];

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
  const [searchQuery, setSearchQuery] = usePersistentState("mydatabaseleads-filter-search",  "");
  const [statusFilter, setStatusFilter] = usePersistentState("mydatabaseleads-filter-status",  "");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { activeTab, changeTab } = usePersistentTab("GROUND LEADS");

  const { currentPage, changePage } = usePersistentPage(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setPageLimit] = useState(20);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [totalStatus, setTotalStatus] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lookingFor, setLookingFor] = usePersistentState("mydatabaseleads-filter-course", "");
  const [updated, setUpdated] = usePersistentState("mydatabaseleads-filter-update", "");
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);
  const [selectedLeadCategory, setSelectedLeadCategory] = usePersistentState("leadmanage-filter-category", "");

  // Fetch leads for a given status and page
  const fetchLeads = async (status: string, page: number) => {
    setLoading(true);
    try {
    const params = {
      assignId: employeeId,
      status,
      page,
      limit,
      searchTerm: searchQuery,
      course: lookingFor,
      updated: updated,
      leadCategory: selectedLeadCategory,
    };
    const res = await apiClient.get('/api/merged/students', { params });
    setLeads(res.data);
    setTotalPages(res.data.totalPages);
     } catch (error) {
      console.error("Error fetching leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    changePage(1);
    fetchLeads(status, 1); // Reset to page 1 when changing status
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    changePage(1);
    fetchLeads(statusFilter, 1); // Reset to page 1 when searching
  };

  const handleRemark = async (remark: string[], remarkUpdatedAt?: string[]) => {
    if (selectedItem) {
      const payload = {
        ...selectedItem,
        remark: remark,
        remarkUpdatedAt: remarkUpdatedAt
      };
      try {
        const response = await apiClient.put(
          `/api/merged/students?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage);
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
        const response = await apiClient.put(
          `/api/merged/students?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage);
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
        const response = await apiClient.put(
          `/api/merged/students?id=${selectedItem._id}`,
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
        ? [istDate.toISOString(), ...selectedItem.calledAt]
        : [istDate.toISOString()];
      const payload = {
        ...selectedItem,
        calledAt: updatedCalledAt,
      };
      try {
        const response = await apiClient.put(
          `/api/merged/students?id=${selectedItem._id}`,
          payload
        );
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage);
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
        transferFrom: {
          id: employeeId,
          //@ts-ignore
          name: employeeName
        }
      };
      try {
        const response = await apiClient.put(
          `/api/merged/students?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchLeads(statusFilter, currentPage);
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating transfer:", error);
      }
    }
  };
  const handleSelectAll = (isChecked: boolean) => {
    //@ts-ignore
    const allIds = isChecked ? leads?.students?.map((item: any) => item._id) : [];
    setSelectedRows(allIds);
  };
  const handleRowSelect = (isChecked: boolean, rowId: string) => {
    setSelectedRows((prev) =>
      isChecked ? [...prev, rowId] : prev.filter((id) => id !== rowId)
    );
  };
  const handleView = (item: any) => {
    if (item.leadCategory)
      router.push(`/leadSystem/mydatabaseleads/myleads/${item._id}`);
    else
      router.push(`/leadSystem/mydatabaseleads/mydatabase/${item._id}`);
  };

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      fetchLeads(statusFilter, page);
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
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };

  useEffect(() => {
    if (employeeId) {
      fetchLeads(statusFilter, currentPage);
    }
  }, [employeeId, activeTab, statusFilter, currentPage, limit, showCourseModal, searchQuery, lookingFor, updated, selectedLeadCategory]);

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
    <div className="container my-10">
      <div className="flex items-center justify-between mt-5 mx-2">
        <h1 className="md:text-2xl text-base text-deepblue w-full">
          My Database & Ground Leads
        </h1>
      </div>

      <div className="flex space-x-2 overflow-x-auto p-1 mt-2 mx-2">
        {statusOptions.map((status) => {
          let statusColor = "bg-gray-300";
          if (status === "ALL") statusColor = "text-xs bg-yellow-500";
          if (status === "CONVERTED")
            statusColor =
              "rounded-lg bg-parrotgreen text-deepblue text-xs font-medium hover:bg-green-100 hover:text-white";
          if (status === "PAYMENT MODE")
            statusColor =
              "rounded-lg bg-green-800 text-green-900 text-xs font-medium hover:bg-green-400 hover:text-white";
          if (status === "INTERESTED")
            statusColor =
              "rounded-lg bg-green-500 text-green-900 text-xs font-medium hover:bg-green-900 hover:text-white";
          if (status === "NOT INTERESTED")
            statusColor =
              "rounded-lg bg-red-500 text-red-900 text-xs font-medium hover:bg-red-900 hover:text-white";
          if (status === "DNP")
            statusColor =
              "rounded-lg bg-orange-600 text-orange-900 text-xs font-medium hover:bg-orange-700 hover:text-white";
          if (status === "FOLLOW UP")
            statusColor =
              "rounded-lg bg-red-400 text-deepblue text-xs font-medium hover:bg-red-500 hover:text-white";
          if (status === "SWITCH OFF")
            statusColor =
              "rounded-lg bg-blue-400 text-deepblue text-xs font-medium hover:bg-blue-600 hover:text-white";
          if (status === "CALL DISCONNECTED")
            statusColor =
              "rounded-lg bg-purple-400 text-purple-700 text-xs font-medium hover:bg-purple-600 hover:text-white";
          if (status === "OTHERS")
            statusColor =
              "rounded-lg bg-teal-500 text-teal-800 text-xs font-medium hover:bg-teal-700 hover:text-white";
          if (status === "TOTAL CALLS")
            statusColor =
              "rounded-lg bg-green-900 text-white text-xs font-medium hover:bg-green-800 hover:text-white";
          //@ts-ignore
          const statusCount = leads?.totalStatusCount?.[status] || 0;
          let countToShow = 0;
          if (status === "ALL") {
            //@ts-ignore
            countToShow = leads?.totalCount || 0;
          } else {
            //@ts-ignore
            countToShow = statusCount;
          }
          return (
            <button
              key={status}
              className={`px-1 py-1 rounded-lg text-white ${statusColor} ${
                statusFilter === status ? "ring-1 ring-offset-1 ring-deepblue" : ""
              }`}
              onClick={() => handleStatusFilter(status)}
            >
              {status} ({countToShow || 0})
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 my-3 mx-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name or mobile"
          className="border p-1 w-full md:w-1/2 rounded-lg text-xs"
        />
        <div className="relative flex flex-col w-48">
          <div className="relative">
            <select
              value={lookingFor}
              onChange={(e) => {
                setLookingFor(e.target.value);
                changePage(1);
                fetchLeads(statusFilter, 1);
              }}
              className="border p-1 rounded-lg w-full text-xs"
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
                onClick={() => {
                  setLookingFor("");
                  changePage(1);
                  fetchLeads(statusFilter, 1);
                }}
                className="absolute right-3 top-1 text-gray-500 hover:text-bloodred text-xs"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            )}
          </div>
          <div className="relative">
            <select
              value={updated}
              onChange={(e) => {
                setUpdated(e.target.value);
                changePage(1);
                fetchLeads(statusFilter, 1);
              }}
              className="border p-1 rounded-lg w-full text-xs"
            >
              <option value="">All Statuses</option>
              {updatedOptions.map((status, index) => (
                <option key={index} value={status.value}>
                  {status.value}
                </option>
              ))}
            </select>
            {updated && (
              <button
                onClick={() => {
                  setUpdated("");
                  changePage(1);
                  fetchLeads(statusFilter, 1);
                }}
                className="absolute right-3 top-1 text-gray-500 hover:text-bloodred text-xs"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="relative w-full md:w-1/6">
          <select
            className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
            value={selectedLeadCategory || ""}
            onChange={(e) => {
              setSelectedLeadCategory(e.target.value);
              changePage(1);
              fetchLeads(statusFilter, 1);
            }}
          >
            <option value="" label="Lead Category" />
            {types.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {selectedLeadCategory && (
            <button
              onClick={() => {
                setSelectedLeadCategory("");
                changePage(1);
                fetchLeads(statusFilter, 1);
              }}
              className="absolute right-5 top-2 text-gray-400 hover:text-red-500 text-sm"
              type="button"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {/* Action Buttons */}
      <div className="flex mx-2 items-center mb-5">
        <button
          disabled={selectedRows.length <= 0}
          className={`py-2 px-4 rounded-lg ${
            selectedRows.length > 0 ? "bg-purple-500 text-white" : "bg-gray-200 text-gray-300"
          }`}
          onClick={openTransferModal}
        >
          Transfer to Employee
        </button>
      </div>
      <div className="my-1 mx-2">
        <Table
          //@ts-ignore
          data={leads?.students}
          //@ts-ignore
          columns={leadsColumns}
          onStatusChangeClick={openStatusModal}
          onCourseChangeClick={openCourseModal}
          onRemarkChangeClick={openRemarkModal}
          actions={renderActions}
          pagination="manual"
          itemsPerPage={limit * 2}
          onEmployeeSelect={openTransferModal}
          db={currentPage - 1}
          checkboxEnabled={true}
          //@ts-ignore
          handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageLimitChange={(limit) => {
            setPageLimit(limit);
            changePage(1);
            fetchLeads(statusFilter, 1); // Fetch with the new limit and reset to page 1
          }}
          pageLimit={limit}
        />
      </div>
      {/* <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        handleEmployee={handleEmployee}
      /> */}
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