"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import Table from "../../components/table";
import DeleteModal from "../../components/deletemodel";
import EmployeeListModal from "../../components/employeeModal";
import Pagination from "@/app/components/pagination";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Created at", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "to.name", type: "text" },
  { header: "Assigned at", accessor: "to.assignedAt", type: "dateTime" },
  {header: "Status", accessor:"status", type:"text"}
];
const statusOptions = [
  "ALL",
  "INTERESTED",
  "NOT INTERESTED",
  "DNP",
  "FOLLOW UP",
  "SWITCH OFF",
  "CALL DISCONNECTED",
  "OTHERS",
  "TOTAL CALLS"
];
const categories= [ "ASSIGNED", "UNASSIGNED"]
const types= [ "GROUND", "WALKING"]

const leadsPage = () => {
  const router = useRouter();
  const params = useParams();
  const { permissions } = usePermissions();
  
  const { id } = params;
  const [contacts, setContacts] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalAllCount, setTotalAllCount] = useState(0);
  const [assigned, setAssigned] = useState("");
  const [totalStatus, setTotalStatus] = useState<boolean>(false); 
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [selectedEmployee, setSelectedEmployee] = useState("")
  const [date, setDate] = useState("");
  const [selectedLeadCategory, setSelectedLeadCategory] = useState("")

  const fetchStudentleadsbyleadsId = async (page = 1, status="ALL", searchTerm="") => {
    setLoading(true);
    setError(null);
    if(id)
    {
        try {
            const response = await axios.get(
              `/api/leads/student-leads?employeeId=${id}&page=${page}&searchTerm=${searchTerm}&limit=${pageLimit}&status=${status}&assigned=${assigned}&assignId=${selectedEmployee}&category=${selectedLeadCategory}&date=${date}`
            );
            setContacts(response?.data?.students);
            setTotalPages(response?.data?.totalPages);
            setTotalStatus(response?.data?.totalStatusCount)
            setTotalAllCount(response?.data?.totalCount)
          } catch (err) {
            setError("Failed to load student leads.");
          } finally {
            setLoading(false);
          }
    }
  }; 
  const handleSearch = (query: string) => {
    setSearchQuery(query);
   fetchStudentleadsbyleadsId(1,statusFilter, query)
  };
  const fetchEmployees = async () => {
    setLoading(true); // Start loading state
    try {
      // Fetch employees from the API
      const response = await axios.get(`/api/employees`);
  
      // Validate the response data structure
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Unexpected API response format");
      }
  
      // Map employee data into label-value pairs for the dropdown
      const employeesData = response.data.map((employee: any) => {
        if (!employee.basicField?.email || !employee._id) {
          console.warn("Skipping employee with missing data:", employee);
          return null;
        }
        return {
          label: employee.basicField.email,
          value: employee._id,
        };
      }).filter(Boolean); // Remove null entries
  
      setEmployees(employeesData); // Update state with processed employees
      console.log(employeesData);
      
    } catch (error: any) {
      console.error("Error fetching employees:", error.message);
      setError(error.message || "Failed to fetch employee list.");
    } finally {
      setLoading(false); // End loading state
    }
  };
  useEffect(()=>{fetchEmployees()},[])
  useEffect(() => {
    fetchStudentleadsbyleadsId();
  }, [id, pageLimit, assigned, selectedEmployee, date, selectedLeadCategory]);
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(
          `/api/leads/student-leads?id=${selectedItem._id}`
        );
        setContacts((prevContacts) =>
          prevContacts.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchStudentleadsbyleadsId(currentPage, searchQuery); 

      }
    }
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/leadmanage/${id}/${item._id}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "lead", "delete") && (
        <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );
    // Assign employee to a lead
    const handleEmployee = async (id: string, name: string) => {
      console.log("Employee Details:", id, name);
      setLoading(true)
      if (!selectedRows || selectedRows.length === 0) {
        console.warn("No selected rows to assign.");
        return;
      }
    
      const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000); // Convert to IST
    
      const payload = {
        to: { id, name, assignedAt: istDate },
        ids: selectedRows,
      };
    
      console.log("Payload:", payload);
    
      try {
        const response = await axios.post(`/api/leads/student-leads/assign`, payload);
    
        if (response.status === 200) {
          console.log("API Response:", response.data);
          fetchStudentleadsbyleadsId(currentPage, searchQuery); // Refresh data
          setShowEmployeeModal(false); // Close modal
          setSelectedRows([])
          setLoading(false)
        } else {
          console.error("Failed to assign employee:", response.statusText);
          setLoading(false)
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    };
    const handleStatusFilter = (status: string) => {
      setStatusFilter(status);
      setCurrentPage(1)
      fetchStudentleadsbyleadsId(1, status, searchQuery)
    };
  const handleSelectAll = (isChecked : any) => {
    if (isChecked) {
      const allIds = contacts.map((item) => item._id);
      //@ts-ignore
      setSelectedRows(allIds);
    } else {
      setSelectedRows([]);
    }
    };
  // Handles individual row checkbox
  //@ts-ignore
  const handleRowSelect = (isChecked, rowId) => {
    //@ts-ignore
    setSelectedRows((prevSelected) => {
      if (isChecked) {
        return [...prevSelected, rowId]; // Add row ID
      }
      return prevSelected.filter((_id) => _id !== rowId); // Remove row ID
    });
  };
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };  
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchStudentleadsbyleadsId(page, searchQuery);
    }
  };   
  if (loading && !searchQuery) {
    return <Loader />;
  }
  return (
    <div className="container">
        <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Ground leadssss</div>
      </div>
            {/* Status Filter */}
            {<div className="flex space-x-4 overflow-x-auto px-4 py-2">
              {statusOptions.map((status) => {
                // Determine the color for each status
                let statusColor = "bg-gray-300"; // Default color
                if (status === "ALL") statusColor = "text-sm bg-yellow-500";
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
            <div className="flex space-x-4 py-2">
      </div>
      <div className="my-4 flex flex-wrap gap-1">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)} 
          placeholder="Search by name or mobile"
          className="border p-2 w-full lg:w-1/4 rounded-lg"
        />
        <div className="relative w-full md:w-1/4">
            <select
              className="border border-gray-300 rounded-lg px-3 py-4 w-full focus:ring focus:ring-deepblue focus:outline-none"
              value={assigned || ""}
              onChange={(e) => setAssigned(e.target.value)}
            >
              <option value="" label="Assigned/Unassigned" />
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {assigned && (
              <button
                className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                onClick={() => setAssigned("")}
              >
                ✕
              </button>
            )}
        </div>
        <div className="relative">
          {/* Date Input */}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-4 py-2 pr-10 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* Clear Button */}
          {date && (
            <button
              onClick={() => setDate("")}
              className="absolute top-1/3 right-3 transform -translate-y-1/2 text-gray-500 text-2xl"
              type="button"
            >
              ×
            </button>
          )}
        </div>
          {/* Lead Category Filter */}
          <div className="relative w-full md:w-1/3">
            <select
              className="border border-gray-300 rounded-lg px-3 py-4 w-full focus:ring focus:ring-deepblue focus:outline-none"
              value={selectedLeadCategory || ""}
              onChange={(e) => setSelectedLeadCategory(e.target.value)}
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
                className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                onClick={() => setSelectedLeadCategory("")}
              >
                ✕
              </button>
            )}
          </div>
        <div className="flex flex-col mb-4 relative w-1/4">
            <select
              className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedEmployee ? 'pr-8 appearance-none' : 'pr-4'}`}
              value={selectedEmployee || ""}
              onChange={(e: any) => setSelectedEmployee(e.target.value)}
            >
              <option value="" label="Select Employee" />
              {employees.map((employee) => (
                <option key={employee.value} value={employee.value}>
                  {employee.label}
                </option>
              ))}
            </select>
            {selectedEmployee && (
              <button
                className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                //@ts-ignore
                onClick={() => setSelectedEmployee("")}
              >
                ✕
              </button>
            )}
        </div>
      </div>
      <div className="my-5">
      <button className={`mx-4 py-2 px-4 rounded-lg ${selectedRows?.length > 0 ?`bg-purple-500 text-white`:`bg-gray-200 text-gray-300 disable`}`}
        onClick={openEmployeeSelectModal}>
        Assign to Employee
      </button>

        <Table
          data={contacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          //@ts-ignore
          db={currentPage - 1}
          pagination="manual"
          // handleView={handleView}
          checkboxEnabled={true}
          //@ts-ignore
          handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
          itemsPerPage={pageLimit}
        />
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onPageLimitChange={(limit) => {
        setPageLimit(limit);
        setCurrentPage(1); // Reset to first page when limit changes
        }}
        pageLimit={pageLimit}
      />

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
      <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        //@ts-ignore
        handleEmployee={handleEmployee}
      />
    </div>
  );
};

export default leadsPage;
