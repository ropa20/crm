"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faEye, faHome, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import CollegeModal from "../components/createCollegeModal";
import Image from "next/image";

const options = [
  { value: "ABROAD", label: "ABROAD" },
  { value: "INDIA", label: "INDIA" },
];
const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Country", accessor: "country", type: "text" },
];
const columnsInd = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "State", accessor: "state", type: "text" },
  { header: "District", accessor: "district", type: "text" },
];
const CollegePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [college, setCollege] = useState<any[]>([]);
  const [filteredCollege, setFilteredCollege] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showCollegeModal, setShowCollegeModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<string>("ABROAD");

  const fetchCollege = async (filterCountry: string | null = null) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        filterCountry ? `/api/college?country=${filterCountry}` : "/api/college"
      );
      const colleges = response.data;
  
      // Add courseCount to each college
      const collegesWithCourseCount = colleges.map((college: any) => ({
        ...college,
        courseCount: college.courses?.length || 0, // Add courseCount for each college
      }));

      setCollege(collegesWithCourseCount);
      setFilteredCollege(collegesWithCourseCount);
    } catch (err) {
      setError("Failed to load college.");
    } finally {
      setLoading(false);
    }
  };
  

  useEffect(() => {
    const countryFilter = activeTab === "ABROAD" ? "ABROAD" : "INDIA";
    fetchCollege(countryFilter);
  }, [activeTab]);

  useEffect(() => {
    const filteredData = college.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredCollege(filteredData);
  }, [searchQuery, college]);

  const handleView = (item: any) => {
    router.push(`/college/${item._id}`);
  };
  const handleOverView = (item: any) => {
    router.push(`/college/${item._id}/view`);
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/college?id=${selectedItem._id}`);
        setCollege((prevCollege) =>
          prevCollege.filter((db) => db._id !== selectedItem._id)
        );
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Error deleting college:", error);
        setError("Failed to delete college.");
      } finally {
        await fetchCollege(activeTab === "ABROAD" ? "ABROAD" : "INDIA");
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  const renderActions = (item: any) => (    
    <>
      <button className="underline hover:text-bloodred" onClick={() => handleView(item)}>
        {item?.courseCount} Courses
      </button>
      <button className="h-5 w-5">
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "college", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
      {/* <button className="flex gap-2 items-center bg-gradient-to-r from-green-900 to-parrotgreen p-2 rounded-lg" onClick={() => handleOverView(item)}>
        <FontAwesomeIcon className="text-green-800 p-2 rounded-full bg-white" icon={faBuilding} />
        <div className="text-white">Overview</div>
      </button> */}
      <button className="relative w-[100px] h-[60px]" onClick={() => handleOverView(item)}>
        <Image
          src="/university.png" // Replace with actual logo path
          alt="university"
          width={100}
          height={100}
          className="object-cover rounded-md"
        />
        <div className="absolute inset-0 flex items-center justify-center text-white hover:bg-opacity-50 bg-black bg-opacity-20 rounded-md">
          Overview
        </div>
      </button>
    </>
  );

  const handleAddCollege = async (data: any) => {
    try {
      await axios.post("/api/college", data);
      await fetchCollege(activeTab === "ABROAD" ? "ABROAD" : "INDIA");
      setShowCollegeModal(false);
    } catch (error) {
      console.error("Error adding college:", error);
      setError("Failed to add college.");
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);

    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }

    const timeoutId = setTimeout(() => {
      const filteredData = college.filter((item) =>
        item.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredCollege(filteredData);
    }, 500);

    setDebounceTimeout(timeoutId);
  };

  if (loading) {
    return <div>Loading colleges...</div>;
  }

  return (
    <RouteGuard requiredPermission="college">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue w-full">
            Colleges
          </div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "college", "add") && (
              <button
                className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen ml-2 md:ml-4 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
                onClick={() => setShowCollegeModal(true)}
              >
                + Add College
              </button>
            )}
          </div>
        </div>
        {/* Tabs */}
        <div className="flex space-x-4 mt-10 px-4 md:gap-5">
          {options.map((location) => (
            <div
              key={location.value}
              onClick={() => setActiveTab(location.value)}
              className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
                activeTab === location.value
                  ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
              }`}
            >
              <div className="flex items-center justify-start gap-2">
                <div className="flex items-center justify-center w-6 h-6 bg-white rounded-full p-1">
                  <FontAwesomeIcon icon={faHome} className="text-green-800" />
                </div>
                <div className="lg:text-sm text-[10px] font-semibold text-center">
                  {location.value}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="my-5 px-2">
          <Table
            data={filteredCollege}
            //@ts-ignore
            columns={activeTab=== "ABROAD" ? columns: columnsInd}
            actions={renderActions}
            handleView={handleView}
          />
        </div>

        {/* Delete Modal */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />

        {/* College Modal */}
        <CollegeModal
          show={showCollegeModal}
          onClose={() => setShowCollegeModal(false)}
          //@ts-ignore
          onSave={handleAddCollege}
        />
      </div>
    </RouteGuard>
  );
};

export default CollegePage;
