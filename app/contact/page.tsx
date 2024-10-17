"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";

const columns = [
  { header: "Name", accessor: "name" },
  { header: "Mobile", accessor: "phoneNumber" },
  { header: "Email", accessor: "email" },
  { header: "Action", accessor: "action" },
];

const ContactPage = () => {
  const router = useRouter();
  const [contacts, setContacts] = useState<any[]>([]); // State to store fetched contacts
  const [loading, setLoading] = useState<boolean>(true); // Loading state
  const [error, setError] = useState<string | null>(null); // Error state

  useEffect(() => {
    // Fetch contacts when component mounts
    const fetchContacts = async () => {
      try {
        const response = await axios.get("/api/contact"); // Replace with your API endpoint
        setContacts(response.data);
        setLoading(false);
      } catch (err) {
        setError("Failed to load contacts.");
        setLoading(false);
      }
    };

    fetchContacts();
  }, []);

  const handleView = (item: any) => {
    console.log(item);
    router.push(`/contact/${item._id}`);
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
    return <div>Loading contacts...</div>; // Show loading state
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Contacts</div>
        <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/contact/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Contact
          </Link>
        </div>
      </div>
      <div className="my-20 px-2">
        <Table data={contacts} columns={columns} actions={renderActions} />
      </div>
    </div>
  );
};

export default ContactPage;
