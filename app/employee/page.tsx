"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import apiRequest from "../api";
const columns = [
  { header: "Name", accessor: "name" },
  { header: "Role", accessor: "jobRole" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Email", accessor: "email" },
  { header: "Gender", accessor: "gender" },
];

const EmployeePage = () => {
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false); // Modal visibility state

  // Fetch employees data from API using Axios
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await apiRequest("/api/employees", "GET"); // Update with your actual API endpoint
        setEmployees(response.data); // Set the data from the API response
        setLoading(false);
      } catch (error: any) {
        setError(error.message);
        setLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  const handleView = (item: any) => {
    setSelectedItem(item);
    router.push(`/employee/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/employees?id=${selectedItem._id}`); // Replace with actual delete API
        setEmployees(employees.filter((emp) => emp._id !== selectedItem._id)); // Remove deleted employee from the list
        setShowModal(false); // Close the modal after deletion
      } catch (error) {
        console.error("Error deleting employee:", error);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item); // Set the item to delete
    setShowModal(true); // Show the modal
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button className="h-4 w-4" onClick={() => openDeleteModal(item)}>
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  // Loading state
  if (loading) {
    return <div>Loading employees...</div>;
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Employees</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/employee/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Employee
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={employees} columns={columns} actions={renderActions} />
      </div>

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default EmployeePage;
