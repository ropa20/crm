"use client";
import { useState } from "react";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";

const data = [
  {
    id: 1,
    title: "Software Engineer",
    company: "Tech Solutions",
    location: "New York, NY",
    salary: "$120,000",
    action: "Applied",
  },
  {
    id: 2,
    title: "Product Manager",
    company: "Innovate Corp",
    location: "San Francisco, CA",
    salary: "$130,000",
    action: "Interview Scheduled",
  },
  {
    id: 3,
    title: "UI/UX Designer",
    company: "Creative Minds",
    location: "Remote",
    salary: "$90,000",
    action: "Contacted",
  },
  {
    id: 4,
    title: "Data Analyst",
    company: "Data Wizards",
    location: "Austin, TX",
    salary: "$85,000",
    action: "Rejected",
  },
  {
    id: 5,
    title: "DevOps Engineer",
    company: "CloudTech",
    location: "Seattle, WA",
    salary: "$115,000",
    action: "Offer Received",
  },
  // Add more jobs data here if necessary
];
const columns = [
  { header: "Job Title", accessor: "title" },
  { header: "Company", accessor: "company" },
  { header: "Location", accessor: "location" },
  { header: "Salary", accessor: "salary" },
  { header: "Action", accessor: "action" },
];

const JobPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [showModal, setShowModal] = useState<boolean>(false); // Modal visibility
  const handleView = (item: any) => {
    console.log(item);

    setSelectedItem(item);
    router.push(`/job/${item.id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/job?id=${selectedItem.id}`); // Make DELETE request with ID
        setJob(data.filter((item) => item.id !== selectedItem.id)); // Remove from state
        setShowModal(false); // Close modal
      } catch (error) {
        console.error("Error deleting jobs:", error);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item); // Set the selected visit for deletion
    setShowModal(true); // Show modal
  };
  const renderActions = (item: any) => (
    <>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
      {checkButtonVisibility(permissions, "job", "delete") && (
        <button
          className="h-4 w-4 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  return (
    <RouteGuard requiredPermission="job">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue">Jobs</div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "employee", "add") && (
              <Link
                href={`/job/add`}
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Job
              </Link>
            )}
          </div>
        </div>
        <div className="md:my-20 my-10 px-2">
          <Table
            data={data}
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>
        {/* Delete Modal */}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default JobPage;
function setJob(
  arg0: {
    id: number;
    title: string;
    company: string;
    location: string;
    salary: string;
    action: string;
  }[]
) {
  throw new Error("Function not implemented.");
}
