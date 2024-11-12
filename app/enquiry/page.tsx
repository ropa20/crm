"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan, faStore } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Email", accessor: "email", type: "text" },
  { header: "Created At", accessor: "createdAt", type: "dateTime" },
  { header: "Action", accessor: "action", type: "text" },
];
const options = [
  {
    value: "FREE COUNSELLING",
    label: "BOOK FREE COUNSELLING",
    url: "contact",
  },
  { value: "EXPERT", label: "TALK TO EXPERT", url: "checkout" },
  { value: "VISIT", label: "VISIT US", url: "visit" },
  { value: "CONTACT", label: "CONTACT US", url: "contact" },
];

const EnquiryPage = () => {
  const router = useRouter();
  const [enquirys, setEnquirys] = useState<any[]>([]);
  const [filteredEnquirys, setFilteredEnquirys] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [filterDate, setFilterDate] = useState<string>("");
  const [activeTab, setActiveTab] = useState<any>({
    value: "FREE COUNSELLING",
    label: "BOOK FREE COUNSELLING",
    url: "contact",
  }); // Default tab

  const fetchEnquirys = async (tab: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/${tab.url}`);
      let data = response.data;
      console.log(data);

      // Only apply filtering if URL is shared by multiple tabs
      if (tab.url === "contact") {
        // Replace "shared-url" with the actual shared URL string
        switch (tab.value) {
          case "FREE COUNSELLING":
            data = data.filter(
              (enquiry: any) => enquiry.flag === "FREE COUNSELLING"
            );
            break;
          case "CONTACT":
            data = data.filter((enquiry: any) => enquiry.flag === "CONTACT");
            break;
          default:
            break;
        }
      }

      setEnquirys(data);
      setFilteredEnquirys(data);
    } catch (err) {
      setError("Failed to load enquirys.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquirys(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (filterDate) {
      const filtered = enquirys.filter((enquiry) => {
        const isValidDate =
          enquiry.createdAt && !isNaN(new Date(enquiry.createdAt).getTime());
        if (!isValidDate) return false;

        const enquiryDate = new Date(enquiry.createdAt)
          .toISOString()
          .split("T")[0];
        return enquiryDate === filterDate;
      });
      setFilteredEnquirys(filtered);
    } else {
      setFilteredEnquirys(enquirys); // Show all enquirys if no filter is applied
    }
  }, [filterDate, enquirys]);

  const handleView = (item: any) => {
    router.push(`/${activeTab.url}/${item._id}`);
  };

  const handleDelete = async () => {
    console.log(selectedItem);

    if (selectedItem) {
      try {
        await axios.delete(`/api/${activeTab.url}?id=${selectedItem._id}`);
        setEnquirys((prevEnquirys) =>
          prevEnquirys.filter((enquiry) => enquiry._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting enquiry:", error);
        setError("Failed to delete enquiry.");
      } finally {
        await fetchEnquirys(activeTab);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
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

  if (loading) {
    return <div>Loading enquirys...</div>;
  }

  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Enquirys</div>
        {/* <div className="flex items-center w-full justify-end pr-4">
          <Link
            href={`/enquiry/add`}
            className="ml-4 bg-deepblue text-white px-6 py-4 rounded-xl hover:bg-parrotgreen"
          >
            + Add Enquiry
          </Link>
        </div> */}
      </div>
      <div className="flex justify-start mt-5 px-4">
        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="px-4 py-2 border rounded-md"
        />
      </div>

      {/* Tabs */}
      <div className="flex space-x-4 mt-5 px-4 gap-5">
        {options.map((tab) => (
          <div
            key={tab.value}
            onClick={() => setActiveTab(tab)}
            className={`my-1 rounded-lg cursor-pointer text-gray-600 w-[200px] p-2 ${
              activeTab.label === tab.label
                ? "bg-deepblue text-white"
                : "bg-gray-200"
            }`}
          >
            <div className="flex gap-2 items-center w-11/12 h-16 px-2">
              <div className="flex border border-white rounded-full p-5">
                <FontAwesomeIcon icon={faStore} />
              </div>
              <div className="text-sm font-semibold">{tab.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter by Date */}
      <div className="my-10 px-2">
        <Table
          data={filteredEnquirys}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
        />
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

export default EnquiryPage;
