"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import Table from "../../components/table";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPhone,
  faTrashCan,
  faDownload,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import CallModal from "@/app/components/callModal";
import DbStatusModal from "@/app/components/dbStatusModal";
import CourseModal from "@/app/components/courseModal";
import RemarkModal from "@/app/components/remarkModal";
import TransferModal from "@/app/components/transferModal";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
const columns = [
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
const leadsPage = () => {
  const router = useRouter();
  const params = useParams();
  const { permissions } = usePermissions();
  
  const { id } = params;
  const { employeeId, fetchEmployeeId, employeeName } = useEmployeeContext();
  const [contacts, setContacts] = useState<any[]>([]);
  const [leads, setleads] = useState<any>([]);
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
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStatus, setTotalStatus] = useState(1);
  const [totalCount, setTotalCount] = useState(1);
  const [totalAllCount, setTotalAllCount] = useState(1);
  const [totalCalls, setTotalCalls] = useState(1);
  const [employees, setEmployees] = useState({})

  const fetchEmployee = async (id: any) => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/employees?id=${id}`);
      setEmployees(response.data);
    } catch (error) {
      console.error("Error fetching employee data:", error);
      setLoading(false);
    }
  };

  const fetchStudentleadsbyleadsId = async (page = 1, status="ALL", searchTerm="") => {
    // setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `/api/leads/student-leads?leadsId=${id}&page=${page}&status=${status}&searchTerm=${searchTerm}`
      );
      const res = await axios.get(
        `/api/leads/student-leads?leadsId=${id}&page=${page}&status=TOTAL CALLS&searchTerm=${searchTerm}`
      );
      setTotalCalls(res?.data?.totalCount)
      if(status === "ALL")
      {
        setTotalStatus(response?.data?.totalStatusCount)
        setTotalAllCount(response?.data?.totalCount)
        setTotalCount(response?.data?.totalCount)
      }
      setContacts(response?.data?.students);
      setFilteredContacts(response?.data?.students);
      setTotalPages(response?.data?.totalPages);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      // setLoading(false);
    }
  }; 
  const handleSearch = (query: string) => {
    setSearchQuery(query);
   fetchStudentleadsbyleadsId(1, statusFilter,query)
  };
  const fetchleads = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/leads?id=${id}`);
      setleads(response?.data);
      console.log("leads", response?.data);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      fetchleads();
    }
  }, [id]);
  useEffect(() => {
    if (employeeId) {
      fetchEmployee(employeeId);
    }
  }, [id]);
  useEffect(() => {
    fetchStudentleadsbyleadsId();
    fetchEmployeeId()
  }, []);
  // useEffect(() => {
  //   fetchStudentleadsbyleadsId(1,"TOTAL CALLS");
  // }, []);
  // useEffect(() => {
  //   fetchStudentleadsbyleadsId(1,"TOTAL CALLS", searchQuery);
  // }, [searchQuery]);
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
        await fetchStudentleadsbyleadsId(currentPage, statusFilter); 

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
          fetchStudentleadsbyleadsId(currentPage, statusFilter); 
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
          fetchStudentleadsbyleadsId(currentPage, statusFilter); // Fetch data for previous page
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
          fetchStudentleadsbyleadsId(currentPage, statusFilter); // Fetch data for previous page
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
        const response = await axios.put(
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentleadsbyleadsId(currentPage, statusFilter); // Fetch data for previous page
          setShowCourseModal(false);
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
          `/api/leads/student-leads?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentleadsbyleadsId(currentPage, statusFilter); // Fetch data for previous page
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(1)
   fetchStudentleadsbyleadsId(1, status, searchQuery)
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
  const openTransferModal = (item: any) => {
    setSelectedItem(item);
    setShowTransferModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/leads/${id}/${item._id}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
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
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file) {
    // Check if the file is a CSV or Excel file
    if (file.name.endsWith(".csv")) {
      Papa.parse(file, {
        header: true,
        complete: (results: any) => {
          const importedData = results.data.map((row: any) => {
            // Get the headers from the CSV file (from the first row)
            const headers = results.meta.fields;
            const rowWithEmptyValues: any = {};

            // For each header, ensure the value is set, even if missing
            headers.forEach((header: string) => {
              rowWithEmptyValues[header] = row[header] || ""; // Replace missing data with ""
            });

            return rowWithEmptyValues;
          });

          importContacts(importedData);
        },
        error: (error: any) => {
          console.error("Error parsing CSV file:", error);
        },
      });
    } else if (file.name.endsWith(".xlsx")) {
      const reader = new FileReader();
      reader.onload = (event: any) => {
        const data = event.target.result;
        const workbook = XLSX.read(data, { type: "binary" });

        // Assuming you want to parse the first sheet
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const sheetData = XLSX.utils.sheet_to_json(sheet, { header: 1 }); // Load as array of arrays

        // Get headers (first row of the Excel sheet)
        const headers:any = sheetData[0];
        //@ts-ignore
        const processedData = sheetData.slice(1).map((row: any[]) => {
          const rowWithEmptyValues: any = {};

          headers.forEach((header:any, index:any) => {
            // Map the value from the row to the header, if the value is missing, set it to ""
            rowWithEmptyValues[header] = row[index] !== undefined ? row[index] : "";
          });

          return rowWithEmptyValues;
        });

        importContacts(processedData);
      };
      reader.readAsBinaryString(file);
    }
  }
  };
  const importContacts = async (data: any[]) => {
    console.log("excelsheet", data);
    try {
      // Add `employee: leads.employee` to each object
      const updatedData = data.map((contact: any) => ({
        ...contact,
        employee: leads?.employee || null, // Add employee key from leads.employee or null
      }));
  
      console.log("Updated Data with Employee:", updatedData);
  
      // Send the updated data array in the request
      await axios.post(`/api/leads/student-leads/import?id=${id}`, updatedData);
  
      fetchStudentleadsbyleadsId(currentPage); // Fetch data for the current page
    } catch (error) {
      console.error("Error importing contacts:", error);
      alert("Missing required headers");
    }
  };
  const handleDownload = async () => {
    const url = "https://europassimmigration.s3.us-east-1.amazonaws.com/excelSheet/ExcelSheet.xlsx"; // Static URL
    const label = "downloaded-file"; // Static label
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = label;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading the file", error);
    }
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchStudentleadsbyleadsId(page, statusFilter, searchQuery);
    }
  }; 
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      fetchStudentleadsbyleadsId(currentPage - 1, statusFilter, searchQuery);
    }
  }; 
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      fetchStudentleadsbyleadsId(currentPage + 1, statusFilter, searchQuery);
    }
  };  
  if (loading) {
    return <Loader />;
  }
  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">{leads?.name}</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/leads/add?id=${id}`}
            className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Lead
          </Link>
          <label className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white p-2 lg:px-6 lg:py-4 rounded-xl cursor-pointer">
            + Import
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <label
            className="ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white p-2 lg:px-6 lg:py-4 rounded-xl cursor-pointer"
            onClick={handleDownload}
          >
            <FontAwesomeIcon icon={faDownload} className="h-5 w-5 text-xl pr-2" />
            Sample excel sheet
          </label>
        </div>
      </div>
      <div className="my-4 flex gap-1">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)} 
          placeholder="Search by name"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>
      {/* Status Filter */}
      <div className="flex space-x-4 overflow-x-auto p-2">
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
      </div>

      <div className="my-10">
        <Table
          data={filteredContacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          onStatusChangeClick={openStatusModal}
          onCourseChangeClick={openCourseModal}
          onRemarkChangeClick={openRemarkModal}
          onEmployeeSelect={openTransferModal}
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
      />
      <TransferModal
        show={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onTransferClient={handleTransfer}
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

export default leadsPage;
