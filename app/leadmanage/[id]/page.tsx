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
import Table from "../../components/table";
import DeleteModal from "../../components/deletemodel";
import EmployeeListModal from "../../components/employeeModal";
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

const leadsPage = () => {
  const router = useRouter();
  const params = useParams();
  const { permissions } = usePermissions();
  
  const { id } = params;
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
    if(id)
    {
        try {
            const response = await axios.get(
              `/api/leads/student-leads?employeeId=${id}&page=${page}&searchTerm=${searchTerm}`
            );
            setContacts(response?.data?.students);
            setTotalPages(response?.data?.totalPages);
          } catch (err) {
            setError("Failed to load student leads.");
          } finally {
            setLoading(false);
          }
    }
  }; 
  const handleSearch = (query: string) => {
    setSearchQuery(query);
   fetchStudentleadsbyleadsId(1,query)
  };
  useEffect(() => {
    fetchStudentleadsbyleadsId();
  }, [id]);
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
        <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer"
        onClick={() => {
          router.back();
        }}
      >
        Back
      </button>
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Ground leads</div>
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
