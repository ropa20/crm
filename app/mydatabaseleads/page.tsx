"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import DeleteModal from "../components/deletemodel";
import { useEmployeeContext } from "../contexts/employeeContext";
import Loader from "../components/loader";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDatabase, faEye, faFilter, faPhone, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import InterestedClientsModal from "../components/interestedClientModal";
import { contactFields } from "../dummy/database";
import CourseModal from "../components/courseModal";
import DbStatusModal from "../components/dbStatusModal";
import RemarkModal from "../components/remarkModal";
import CallModal from "../components/callModal";
import Pagination from "../components/pagination";
import TransferModal from "../components/transferModal";
import { usePersistentTab } from "../hooks/usePersistentTab";

interface DatabaseItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
  };
}

const options = [
  { value: "GROUND LEADS", label: "GROUND LEADS" },
  { value: "WALKING LEADS", label: "WALKING LEADS" },
  { value: "DATABASE LEADS", label: "DATABASE" },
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
const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned At", accessor: "employee.assignedAt", type: "dateTime" },
];
const leadsColumns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  {
    header: "Called at",
    accessor: "calledAt",
    type: "dateTime",
  },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Transfer to", accessor: "transferTo.name", type: "transfer" },
  { header: "Remark", accessor: "remark", type: "remark" },
];

const DatabasePage = () => {
  const router = useRouter();
  const { employeeId, employeeName } = useEmployeeContext();

  const [database, setDatabase] = useState<DatabaseItem[]>([]);
  const [leads, setLeads] = useState<any[]>();
  const [clientsByStatus, setClientsByStatus] = useState({
    INTERESTED: { clients: [], total: 0 },
    "FOLLOW UP": { clients: [], total: 0 },
  });
  const [counts, setCounts] = useState({
    interested: 0,
    followUp: 0,
  });
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showClientsModal, setShowClientsModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { activeTab, changeTab } = usePersistentTab("GROUND LEADS");
    
  const [isEditing, setIsEditing] = useState(false)
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [initialData, setInitialData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setPageLimit] = useState(10);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [totalAllCount, setTotalAllCount] = useState(0);
  const [totalStatus, setTotalStatus] = useState(1);

  const contactFieldsEdit = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
    },
    {
      label: "Email",
      name: "email",
      type: "text",
      placeholder: "Email",
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
      placeholder: "Mobile",
    },
    {
      label: "State",
      name: "state",
      type: "text",
      placeholder: "State",
    },
    {
      label: "Status",
      name: "status",
      type: "select",
      options: [
        { label : "CONVERTED", value: "CONVERTED"},
        { label: "PAYMENT MODE", value: "PAYMENT MODE"},
        { label: "INTERESTED", value: "INTERESTED" },
        { label: "NOT INTERESTED", value: "NOT INTERESTED" },
        { label: "DNP", value: "DNP" },
        { label: "FOLLOW UP", value: "FOLLOW UP" },
        { label: "SWITCH OFF", value: "SWITCH OFF" },
        { label: "CALL DISCONNECTED", value: "CALL DISCONNECTED" },
        { label: "OTHERS", value: "OTHERS" },
      ],
    },
    {
      label: "Looking for",
      name: "course",
      type: "select",
      options: [
        { label: "UG", value: "UG" },
        { label: "PG", value: "PG" },
      ],
    },
    {
      label: "Remark",
      name: "remark",
      type: "textarea",
      placeholder: "Remark",
    },
    {
      label: "Transfer to",
      name: "transferTo.id",
      type: "select",
      options: employees, // Ensure `employees` is an array
    },
  ];
  // Fetch all databases for the employee
  const fetchDatabase = async (page=1) => {
    setLoading(true);
    try {
      if (employeeId) {
        let url = `/api/database?employeeId=${employeeId}&page=${page}&limit=${limit}`;
        const response = await axios.get(url);
        setDatabase(response?.data?.database);
        setTotalPages(response?.data?.totalPages);
      }
    } catch (err) {
      console.error("Error fetching database:", err);
      setError("Failed to fetch database.");
    } finally {
      setLoading(false);
    }
  };
// Fetch leads for a given status and page
const fetchLeads = async (status: string, currentPage: number) => {
  setLoading(true);
  try {
    if (!employeeId) return;
    // Build the base URL with common query parameters
    let url = `/api/leads/student-leads?assignId=${employeeId}&status=${status}&page=${currentPage}&limit=${limit}&searchTerm=${searchQuery}&sort=sort`;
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

// Fetch clients by status for detailed view modal
const fetchClientsByStatus = async (status: string, searchTerm = "", page: number) => {
  try {
    if (!employeeId) return;
    // Fetch the databases for the given employeeId
    const databaseUrl = `/api/database?employeeId=${employeeId}`;
    const response = await axios.get(databaseUrl);
    // Map database IDs (fallback to an empty array if none found)
    const databaseIds: string[] = response.data?.database?.map((db: DatabaseItem) => db._id) || [];
    if (databaseIds.length === 0) {
      setClientsByStatus((prev) => ({
        ...prev,
        [status]: { clients: [], total: 0 },
      }));
      return;
    }
    // Construct the payload and call the client endpoint
    const clientUrl = `/api/database/student-database`;
    const payload = { databaseIds, status, searchTerm, page, limit: limit };
    const clientResponse = await axios.post(clientUrl, payload);
    const clients = clientResponse.data.students || [];
    setClientsByStatus((prev) => ({
      ...prev,
      [status]: {
        clients,
        total: clientResponse.data.totalCount,
        totalPages: clientResponse.data.totalPages,
      },
    }));
  } catch (err) {
    console.error(`Error fetching ${status} clients:`, err);
    setError(`Failed to fetch ${status} clients.`);
  }
};

  useEffect(() => {
    fetchEmployees();
  }, []);
  const fetchEmployees = async () => {
    setLoading(true); // Set loading true when fetching employees
    try {
      const response = await axios.get(`/api/employees`);
      let employeesData = response.data || [];

      // Map the data into { label, value } format
      const segmentedData = employeesData.map((employee: any) => ({
        label: employee.basicField.name,
        value: employee._id,
      }));

      setEmployees(segmentedData);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false); // Set loading to false after employee data is fetched
    }
  };
  // Unified click handler for statuses
  const handleStatusClick = (status: string) => {
    setStatusFilter(status);
    fetchClientsByStatus(status, searchQuery, currentPage);
    setShowClientsModal(true);
  };
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(1)
    fetchLeads(statusFilter, currentPage)
  };
  const handleCloseModal = () => {
    setShowClientsModal(false);
    setTotalPages(1);
    setCurrentPage(1);
    setPageLimit(10);
    setSearchQuery("");
  };
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchClientsByStatus(statusFilter, query, currentPage);
  };
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, remark: remark };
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
          fetchDatabase(currentPage);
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
  const fetchContactData = async () => {
    if (selectedItem) {
      setLoading(true); // Set loading true when fetching contact data
      try {
        const response = await axios.get(`/api/database/student-database?id=${selectedItem?._id}`);
        setInitialData(response.data);
      } catch (error) {
        console.error("Error fetching contact data:", error);
      } finally {
        setLoading(false); // Set loading to false after contact data is fetched
      }
    }
  };
  const handleView = (item: any) => {
    if (activeTab === "DATABASE LEADS") {
      router.push(`/mydatabaseleads/mydatabase/${item._id}`);
    } else {
      router.push(`/mydatabaseleads/myleads/${item._id}`);
    }
  };
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (selectedItem?._id) {
        delete data._id;
      }
      // Check if transferTo.id exists in the data
      if (data.transferTo?.id) {
        try {
          // Fetch employee details using transferTo.id
          const employeeResponse = await fetch(`/api/employees?id=${data.transferTo.id}`);
          if (employeeResponse.ok) {
            const employeeData = await employeeResponse.json();
            // Update transferTo.name with the employee's name
            data.transferTo.name = employeeData?.basicField?.name;
            fetchContactData()
          } else {
            console.error("Error fetching employee details:", await employeeResponse.json());
            return; // Stop submission if fetching employee fails
          }
        } catch (error) {
          console.error("Error fetching employee details:", error);
          return; // Stop submission if there's an error
        }
      }

      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      if(data.transferTo?.id)
        {
          data.transferFrom = {
            id: employeeId,
            //@ts-ignore
            name: employeeName,
          };
          data.transferAt = createdAt;
        }
      const payload = data;
      const method = "PUT";
      const url = `/api/database/student-database?id=${selectedItem?._id}`;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
  
      if (response.ok) {
        const result = await response.json();
        alert("Data has been updated");
        setIsEditing(false)
        // setSelectedItem(null)
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };
  const handleViewStudent = (item: any) => {
    router.push(`/mydatabase/${item.databaseId}/${item._id}`);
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
  useEffect(() => { 
    fetchContactData();
    fetchClientsByStatus(statusFilter, searchQuery, currentPage)
  }, [!isEditing, selectedItem, limit]);
  useEffect(() => {
    if (employeeId) {
      fetchDatabase(currentPage);
      fetchLeads(statusFilter, currentPage)
    }
  }, [employeeId, activeTab, statusFilter, currentPage, limit,showCourseModal, searchQuery]);

  useEffect(() => {
    fetchClientsByStatus("INTERESTED", searchQuery, currentPage);
    fetchClientsByStatus("FOLLOW UP", searchQuery, currentPage);
  }, [activeTab === "DATABASE LEADS"]);

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchClientsByStatus(statusFilter, searchQuery, page);
    }
  }; 
  const handlePageChangeDb = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchDatabase(page)
    }
  }; 
  const handlePageChangeLd = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchClientsByStatus(statusFilter, searchQuery, page);
    }
  }; 
  const renderActions = (item: any) => (
    <>
      {activeTab !=="DATABASE LEADS" && <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>}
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
            onClick={() => {
              changeTab(location.value);
              setCurrentPage(1);
              setPageLimit(10);
              setTotalPages(1)
            }}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
              activeTab === location.value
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
        {activeTab === "DATABASE LEADS" &&<div className="flex w-1/2 mt-5 mx-5 gap-4">
          {["INTERESTED", "FOLLOW UP"].map((status) => (
            <div
              key={status}
              onClick={() => handleStatusClick(status)}
              className={`px-5 py-2 rounded-lg ${
                status === "INTERESTED"
                  ? "bg-green-400 hover:bg-green-900"
                  : status === "FOLLOW UP"
                  ? "bg-red-400 hover:bg-red-500"
                  : "bg-purple-400 hover:bg-purple-500"
              } text-white text-sm font-medium shadow-md cursor-pointer`}
            >
              {/* @ts-ignore */}
              Total {status} ({clientsByStatus[status]?.total || 0})
            </div>
          ))}
          
        </div>}
        {activeTab !=="DATABASE LEADS" && 
        <>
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
            const statusCount = totalStatus?.[status] || 0; // Default to 0 if no count found
            let countToShow = 0;
            // Determine which count to display based on the status
            if (status === "ALL") {
              //@ts-ignore
              countToShow = leads?.totalCount || 0;
            } // Assuming totalCalls is a variable holding the total call count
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
        <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name or mobile"
            className="mx-5 border p-2 w-full md:w-1/2 rounded-lg" />
        </>}
      <div className="my-2 px-2">
        {/* @ts-ignore */}
        <Table data={activeTab === "DATABASE LEADS"? database : leads?.data}
         //@ts-ignore 
         columns={activeTab==="DATABASE LEADS" ? columns : leadsColumns } 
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
        onPageChange={activeTab === "DATABASE LEADS" ? handlePageChangeDb : handlePageChangeLd}
        onPageLimitChange={(limit) => {
            setPageLimit(limit);  // Set the limit for DATABASE LEADS tab
            setCurrentPage(1);     // Reset to first page for DATABASE LEADS
        }}
        pageLimit={limit}
      />

      </div>

      {showClientsModal && (
        <InterestedClientsModal
        isVisible={showClientsModal}
        onClose={handleCloseModal}
        searchQuery={searchQuery}
        onSearch={handleSearch}
        //@ts-ignore
        data={clientsByStatus[statusFilter]?.clients}
        selectedItem={selectedItem}
        setSelectedItem={setSelectedItem}
        setPageLimit={setPageLimit}
        setCurrentPage={setCurrentPage}
        isEditing={isEditing}
        onEditToggle={setIsEditing}
        initialData={initialData}
        contactFields={contactFields}
        //@ts-ignore
        contactFieldsEdit={contactFieldsEdit}
        onSubmit={handleFormSubmit}
        onPageChange={handlePageChange}
        currentPage={currentPage}
        //@ts-ignore
        totalPages={(clientsByStatus[statusFilter]?.totalPages)}
        pageLimit={limit}/>
      )}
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
    </div>
  );
};

export default DatabasePage


