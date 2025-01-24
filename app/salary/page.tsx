"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import Loader from "../components/loader";  // Import the Loader component

const columns = [
  { header: "Employee", accessor: "employeeName", type: "text" },
  { header: "Salary Date", accessor: "salaryDate", type: "date" },
  { header: "Designation", accessor: "designation", type: "text" },
  { header: "Location", accessor: "location", type: "text" },
];

const SalaryPage = () => {
  const router = useRouter();
  const [salary, setSalary] = useState<any[]>([]);
  const [filteredSalary, setFilteredSalary] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [filterDate, setFilterDate] = useState<string>("");

  const fetchSalary = async () => {
    setLoading(true);
    setError(null);
    try {
     const response = await axios.get("/api/salary");
      setSalary(response.data);
    } catch (err) {
      setError("Failed to load salary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalary();
  }, []);

  useEffect(() => {
    if (filterDate) {
      const filtered = salary.filter((salary) => {
        // Ensure createdAt is a valid date before proceeding
        const isValidDate =
          salary.createdAt && !isNaN(new Date(salary.createdAt).getTime());
        if (!isValidDate) return false;

        const invoiceDate = new Date(salary.createdAt)
          .toISOString()
          .split("T")[0];
        return invoiceDate === filterDate;
      });
      setFilteredSalary(filtered);
    } else {
      setFilteredSalary(salary); // Show all salary if no filter is applied
    }
  }, [filterDate, salary]);

  const handleView = (item: any) => {
   router.push(`/salary/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/salary?id=${selectedItem._id}`);
        setSalary((prevSalary) =>
          prevSalary.filter((salary) => salary._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting salary:", error);
        setError("Failed to delete salary.");
      } finally {
        await fetchSalary();
      }
    }
  };
  const handlePdf = async (item: any) => {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...item,
        download: true,
        pdfDownloadedAt: createdAt,
      };
      try {
        const response = await axios.put(
          `/api/database/student-database?id=${item._id}`,
          payload
        );
        if (response.status === 200) {
         fetchSalary(); // Fetch data for previous page
        handleDownload(item);
      }
      } catch (error) {
        console.error("Error updating status:", error);
      }
  };


   const handleDownload = async (item: any) => {
    try {
      const response = await axios.post("/api/salary/generate-pdf", { id: item._id }, {
        responseType: "blob", // Expect binary data
      });
  
      if (response.status === 200) {
        // Create a download link for the PDF
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `Invoice_${item.invoiceNumber}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (error) {
      console.error("Error downloading PDF:", error);
    }
  };
  
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
      <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <Loader />; // Show full-screen loader when loading is true
  }

  return (
    // <RouteGuard requiredPermission="profile">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue">Salary</div>
          <div className="flex items-center w-full justify-end pr-4">
            <Link
              href={`/salary/add`}
              className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
              + Add Salary
            </Link>
          </div>
        </div>

        <div className="my-10 px-2">
          <Table
            data={salary}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={handleView}
            handlePdf={handlePdf}
          />
        </div>

        {/* Delete Modal */}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    // </RouteGuard>
  );
};

export default SalaryPage;
