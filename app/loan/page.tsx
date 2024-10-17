"use client";
import { useEffect, useState } from "react";
import axios from "axios"; // Import Axios
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Email", accessor: "email" },
  { header: "Course", accessor: "course" },
  { header: "Action", accessor: "action" },
];

const LoanPage = () => {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]); // State to hold loan enqueries data
  const [loading, setLoading] = useState<boolean>(true); // Loading state
  const [error, setError] = useState<string | null>(null); // Error state

  // Fetch the loan enqueries data from the API
  const fetchLoanEnquiries = async () => {
    try {
      const response = await axios.get("/api/loan"); // Replace with your actual API endpoint
      setData(response.data); // Assuming the response contains an array of loan enqueries
    } catch (error) {
      console.error("Error fetching loan enqueries:", error);
      setError("Failed to load loan enqueries.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch data when the component mounts
  useEffect(() => {
    fetchLoanEnquiries();
  }, []);

  const handleView = (item: any) => {
    router.push(`/loan/${item._id}`);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button className="h-4 w-4">
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <div>Loading...</div>; // Show loading while data is being fetched
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Loan Enquiries</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/loan/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Loan Enquiries
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={data} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default LoanPage;
