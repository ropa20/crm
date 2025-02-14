"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "@/app/components/loader";
import Table from "../components/table";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import DeleteModal from "../components/deletemodel";
import StatusTab from "../components/statusTab";
import { leadFields, leadsFieldEdit, statusTabs } from "../dummy/leads";
import InterestedClientsModal from "../components/interestedClientModal";

const columns = [
  { header: "Employee Name", accessor: "employeeName", type: "text" },
];
const columnsModal = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Email", accessor: "email", type: "text" },
  { header: "Assigned to", accessor: "to.name", type: "text" },
  {header: "Status", accessor:"status", type:"text"}
];
const leadsPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  
  const [contacts, setContacts] = useState<any[]>([]);
  const [leads, setleads] = useState<any>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [counts, setCounts] = useState();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [showInterestedClients, setShowInterestedClients] = useState(false);
  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isEditing, setIsEditing] = useState(false)
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [initialData, setInitialData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLeadsGroup = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `/api/leads`
      );
      const reversedData = Array.isArray(response?.data) ? [...response?.data].reverse() : [];
      setContacts(reversedData);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      setLoading(false);
    }
  }; 
  const fetchTotalByStatus = async (page=1,status: string,search: string ) => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/leads/student-leads/total?page=${page}&status=${status}&searchTerm=${search}&limit=${pageLimit}`);  
      const { students, statusCounts, totalPages } = response.data;
      setInterestedFollowClients(students)
      setTotalPages(totalPages)
      // Map the counts to their corresponding statuses
      const counts = Object.entries(statusCounts).reduce((acc, [status, count]) => {
        const normalizedStatus = status.toUpperCase();
        if (normalizedStatus === "INTERESTED") {
          //@ts-ignore
          acc.INTERESTED = count || 0;
        } else if (normalizedStatus === "FOLLOW UP") {
          //@ts-ignore
          acc["FOLLOW UP"] = count || 0;
        }
        return acc;
      }, { INTERESTED: 0, "FOLLOW UP": 0 });
            
      console.log(counts, totalPages);
      //@ts-ignore
      setCounts(counts); // Update the counts state
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    } finally {
      setLoading(false);
    }
  };  
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(
          `/api/leads?id=${selectedItem._id}`
        );
        setContacts((prevContacts) =>
          prevContacts.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchLeadsGroup(); 

      }
    }
  };
  useEffect(() => {
    fetchLeadsGroup();
    fetchTotalByStatus(currentPage, statusFilter, searchQuery)
  }, []);
  const handleView = (item: any) => {
    router.push(`/leadmanage/${item?.employeeId}`);
  };
  const handleInterestedClick = (status: string) => {
    setStatusFilter(status);
    setShowInterestedClients(true);
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const handleCloseInterestedClientsModal = () => {
    setSearchQuery("");  // Optionally reset search query if modal is closed
    setCurrentPage(1)
    setIsEditing(false)
    setSelectedItem(null)
    setShowInterestedClients(false);
  };
  const handleFormSubmit = async (data: { [key: string]: any }) => {
    try {
      if (selectedItem?._id) {
        delete data._id;
      }
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = data;
      const method = "PUT";
      const url = `/api/leads/student-leads?id=${selectedItem?._id}`;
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
  const handleSearch = (query: string) => {    
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
    }, 500);
    setDebounceTimeout(timeoutId);
    fetchTotalByStatus(currentPage, statusFilter, query)
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "leadmanage", "delete") && (
        <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
        )}
    </>
  );
  const fetchLeadData = async () => {
    if (selectedItem) {
      setLoading(true); // Set loading true when fetching contact data
      try {
        const response = await axios.get(`/api/leads/student-leads?id=${selectedItem?._id}`);
        setInitialData(response.data);
      } catch (error) {
        console.error("Error fetching contact data:", error);
      } finally {
        setLoading(false); // Set loading to false after contact data is fetched
      }
    }
  };
  useEffect(() => { 
    fetchLeadData();
    fetchTotalByStatus(currentPage, statusFilter, searchQuery)
  }, [!isEditing, selectedItem, pageLimit]);
  useEffect(() => {
    fetchTotalByStatus(currentPage, statusFilter, searchQuery)
  }, [isEditing, showInterestedClients]);
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchTotalByStatus(page, statusFilter, searchQuery);
    }
  };  
  if (loading && !searchQuery) {
    return <Loader />;
  }  
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Ground Leads Management</div>
      </div>
      <div className="flex gap-4 mt-5 mx-4 w-1/2">
        {statusTabs.map((tab) => (
          <StatusTab
            key={tab.status}
            //@ts-ignore
            label={`${tab.label} (${counts?.[tab.status] || 0})`}
            onClick={() => handleInterestedClick(tab.status)}
            bgColor={tab.bgColor}
            hoverColor={tab.hoverColor}
          />
        ))}
      </div>
      <div className="my-5">
        <Table
          data={contacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          handleView={handleView}
        />
      </div>
        {/* Interested Clients Modal */}
        {showInterestedClients && (
          <InterestedClientsModal
          isVisible={showInterestedClients}
          onClose={handleCloseInterestedClientsModal}
          searchQuery={searchQuery}
          onSearch={handleSearch}
          data={interestedFollowClients}
          selectedItem={selectedItem}
          setCurrentPage={setCurrentPage}
          setPageLimit={setPageLimit}
          setSelectedItem={setSelectedItem}
          isEditing={isEditing}
          onEditToggle={setIsEditing}
          initialData={initialData}
          contactFields={leadFields}
          //@ts-ignore
          contactFieldsEdit={leadsFieldEdit}
          onSubmit={handleFormSubmit}
          onPageChange={handlePageChange}
          currentPage={currentPage}
          totalPages={totalPages}
          pageLimit={pageLimit}
          columns={columnsModal}
        />
        )}
       {/* Delete Modal */}
       <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default leadsPage;
