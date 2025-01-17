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
} from "@fortawesome/free-solid-svg-icons";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import EmployeeListModal from "../components/employeeModal";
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
  { header: "Remark", accessor: "remark", type: "remark" },

];

const leadsPage = () => {
  const router = useRouter();
  const params = useParams();
  const { permissions } = usePermissions();
  
  const { id } = params;
  const { employeeId, fetchEmployeeId, employeeName } = useEmployeeContext();
  const [contacts, setContacts] = useState<any[]>([]);
  const [leads, setleads] = useState<any>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRows, setSelectedRows] = useState([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);


  const fetchStudentleadsbyleadsId = async (page = 1, searchTerm="") => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `/api/leads/student-leads?employeeId=${employeeId}&page=${page}&searchTerm=${searchTerm}`
      );
      setContacts(response?.data?.students);
      setTotalPages(response?.data?.totalPages);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      setLoading(false);
    }
  }; 
  const handleSearch = (query: string) => {
    setSearchQuery(query);
   fetchStudentleadsbyleadsId(1,query)
  };
  useEffect(() => {
    fetchStudentleadsbyleadsId();
    fetchEmployeeId()
  }, [employeeId]);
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
    router.push(`/leads/${id}/${item._id}`);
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
        by: {
          employeeId: employeeId,
          employeeName: employeeName
        }, // Add employee key from leads.employee or null
      }));
  
      console.log("Updated Data with Employee:", updatedData);
  
      // Send the updated data array in the request
      await axios.post(`/api/leads/student-leads/import`, updatedData);
  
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
    // Assign employee to a lead
    const handleEmployee = async (id: string, name: string, permissions: []) => {
      console.log("Employee Details:", id, name, permissions);
      setLoading(true)
      if (!selectedRows || selectedRows.length === 0) {
        console.warn("No selected rows to assign.");
        return;
      }
    
      const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000); // Convert to IST
    
      const payload = {
        to: { id, name, permissions, assignedAt: istDate },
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
    
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      setCurrentPage(page);
      fetchStudentleadsbyleadsId(page, searchQuery);
    }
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
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      fetchStudentleadsbyleadsId(currentPage - 1, searchQuery);
    }
  }; 
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      fetchStudentleadsbyleadsId(currentPage + 1, searchQuery);
    }
  };  
  if (loading) {
    return <Loader />;
  }
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Ground leads</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/leads/add?id=${employeeId}`}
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
      <div className="my-10">
      <button className={`py-2 px-4 rounded-lg ${selectedRows?.length > 0 ?`bg-purple-500 text-white`:`bg-gray-200 text-gray-300 disable`}`}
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
          // handleView={handleView}
          checkboxEnabled={true}
          //@ts-ignore
          handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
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
