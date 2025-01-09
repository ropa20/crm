"use client"
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import Loader from "../components/loader";
import DatabaseModal from "../components/createdatabaseModal";
interface LeadsItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
  };
}

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "employee.name", type: "employee" },
];

const LeadsPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [leads, setLeads] = useState<any[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showLeadsModal, setShowLeadsModal] = useState<boolean>(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);
  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [showInterestedClients, setShowInterestedClients] = useState<boolean>(false);
  const [status, setStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [totalInterested, setTotalInterested] = useState<number>(0);
  const [totalFollowUp, setTotalFollowUp] = useState<number>(0);
  const [totalTransfer, setTotalTransfer] = useState<number>(0);
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);

  const fetchLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/leads");
      setLeads(response.data);
      setFilteredLeads(response.data);
    } catch (err) {
      setError("Failed to load leads.");
    } finally {
      setLoading(false);
    }
  };
  // Fetch the total number of students with status "INTERESTED" or "FOLLOW UP"
  const fetchTotalByStatus = async (status: string, searchTerm?: "") => {
    // setLoading(true);
    try {
      const response = await axios.get(`/api/leads/student-leads/total?status=${status}&searchTerm=${searchTerm}`);
      if (status === "INTERESTED") {
        setTotalInterested(response.data.totalCount);
        setInterestedFollowClients(response?.data?.students);
      } else if (status === "FOLLOW UP") {
        setTotalFollowUp(response.data.totalCount);
        setInterestedFollowClients(response?.data?.students);
      } else if (status === "TRANSFER"){
        setTotalTransfer(response.data.totalCount);
        setInterestedFollowClients(response?.data?.students);
      }
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    } finally {
      // setLoading(false);
    }
  };

  const handleEmployee = async (id: string, name: string, permissions: []) => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const payload = {
        ...selectedItem,
        employee: {
          id: id,
          name: name,
          permissions: permissions,
          assignedAt: istDate,
        },
      };
      try {
        const response = await axios.put(`/api/leads?id=${selectedItem._id}`, payload);
        if (response.status === 200) {
          setLeads(response.data);
          setShowEmployeeModal(false);
          fetchLeads();
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };

  useEffect(() => {
    fetchLeads();
    fetchTotalByStatus("INTERESTED", ""); // Fetch total interested on page load
    fetchTotalByStatus("FOLLOW UP", ""); // Fetch total follow-up on page load
    fetchTotalByStatus("TRANSFER", ""); // Fetch total follow-up on page load

  }, [showInterestedClients]);

  const handleView = (item: any) => {
    router.push(`/leads/${item._id}`);
  };

  const handleViewStudent = (item: any) => {
    router.push(`/leads/${item.leadsId}/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/leads?id=${selectedItem._id}`);
        setLeads((prevLeads) => prevLeads.filter((db) => db._id !== selectedItem._id));
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Error deleting leads:", error);
        setError("Failed to delete leads.");
      } finally {
        await fetchLeads();
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "leads", "delete") && (
        <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const renderStudent = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleViewStudent(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );

  const handleAddLeads = async (name: string) => {
    try {
      await axios.post("/api/leads", { name });
      await fetchLeads();
      setShowLeadsModal(false);
    } catch (error) {
      console.error("Error adding leads:", error);
      setError("Failed to add leads.");
    }
  };

  const handleInterestedClick = (status: any) => {
    setStatus(status);
    setShowInterestedClients(true);
    fetchTotalByStatus(status, ""); // Fetch total by status when tab is clicked
  };
  const handleCloseInterestedClientsModal = () => {
    setShowInterestedClients(false); // Close the modal
    setSearchQuery("");  // Optionally reset search query if modal is closed
  };
  const handleSearch = (query: string) => {
    setSearchQuery(query);  // Update search query immediately
    
    // Clear the previous timeout if it exists
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }
    
    // Set a new timeout to delay the API call
    const timeoutId = setTimeout(() => {
      //@ts-ignore
      fetchTotalByStatus(status ?? "INTERESTED", query);  // Fetch total by status after delay
    }, 500); // 500ms delay after the user stops typing
    
    setDebounceTimeout(timeoutId);  // Store the timeout ID for later clearing
  };
  

  if (loading) {
    return <Loader/>;
  }

  return (
    <RouteGuard requiredPermission="leads">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue w-full">
            Ground Leads Management
          </div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "leads", "add") && (
              <button
                className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen ml-2 md:ml-4 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
                onClick={() => setShowLeadsModal(true)}
              >
                + Add Ground Leads Database
              </button>
            )}
          </div>
        </div>

        <div className="flex w-1/2 mt-5 mx-5 gap-4">
          <div
            onClick={() => handleInterestedClick("INTERESTED")}
            className="px-5 py-4 rounded-lg bg-green-400 text-deepblue text-sm font-medium hover:bg-green-900 hover:text-white cursor-pointer"
          >
            Total Interested ({totalInterested})
          </div>
          <div
            onClick={() => handleInterestedClick("FOLLOW UP")}
            className="px-5 py-4 rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white cursor-pointer"
          >
            Total Follow up ({totalFollowUp})
          </div>
          <div
            onClick={() => handleInterestedClick("TRANSFER")}
            className="px-5 py-4 rounded-lg bg-purple-400 text-deepblue text-sm font-medium hover:bg-purple-500 hover:text-white cursor-pointer"
          >
            Total Transferred ({totalTransfer})
          </div>
        </div>

        <div className="my-5 px-2">
          <Table
            data={filteredLeads}
            //@ts-ignore
            columns={columns}
            onEmployeeSelect={openEmployeeSelectModal}
            actions={renderActions}
          />
        </div>

        {showInterestedClients && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-deepblue">Students Table</h2>
              <button
                onClick={handleCloseInterestedClientsModal} // Reusing the same close function
                className="text-bloodred hover:text-red-700 transition"
              >
                Close
              </button>
            </div>
            <div className="my-4 flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}  // Trigger debounced search
                placeholder="Search by name"
                className="border p-2 w-full lg:w-1/2 rounded-lg"
              />
            </div>
            <div className="h-[400px] overflow-y-auto">
              <Table
                data={interestedFollowClients}
                //@ts-ignore
                columns={[
                  { header: "Name", accessor: "name", type: "text" },
                  { header: "Mobile", accessor: "phoneNumber", type: "text" },
                  { header: "Status", accessor: "status", type: "text" },
                  { header: "Transferred to", accessor: "transferTo.name", type: "text" },
                  { header: "Transferred From", accessor: "transferFrom.name", type: "text" },

                ]}
                //@ts-ignore
                actions={renderStudent}
                handleView={handleViewStudent}
              />
            </div>
          </div>
        </div>
        )}

        {/* Delete Modal */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {/* Leads Modal */}
        <DatabaseModal
          show={showLeadsModal}
          onClose={() => setShowLeadsModal(false)}
          onSave={handleAddLeads}
          name={"Leads"}
        />

        <EmployeeListModal
          show={showEmployeeModal}
          onClose={() => setShowEmployeeModal(false)}
          //@ts-ignore
          handleEmployee={handleEmployee}
        />
      </div>
    </RouteGuard>
  );
};

export default LeadsPage;
