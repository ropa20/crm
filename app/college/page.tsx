"use client";
import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faEdit, faEye, faHome, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import CollegeModal from "../components/createCollegeModal";
import Image from "next/image";
import Loader from "../components/loader";
import { usePersistentTab } from "../hooks/usePersistentTab";

const countries = [
  "AUSTRALIA",
  "AUSTRIA",
  "BANGLADESH",
  "BHUTAN",
  "CANADA",
  "CHINA",
  "FINLAND",
  "GEORGIA",
  "GERMANY",
  "INDIA",
  "ITALY",
  "LUXEMBOURG",
  "MALTA",
  "NEPAL",
  "NEW ZEALAND",
  "RUSSIA",
  "SINGAPORE",
  "SWEDEN",
  "SWITZERLAND",
  "UK",
  "USA"
];

const options = [
  { value: "ALL", label: "ALL" },
  { value: "ABROAD", label: "ABROAD" },
  { value: "INDIA", label: "INDIA" },
];
const columns = [
  { header: "College Name", accessor: "name", type: "text" },
  { header: "Country", accessor: "country", type: "text" },
  { header: "Published", accessor: "publish", type: "boolean" },
];
const columnsInd = [
  { header: "College Name", accessor: "name", type: "text" },
  { header: "Country", accessor: "country", type: "text" },
  { header: "State", accessor: "state", type: "text" },
  { header: "City", accessor: "city", type: "text" },
  { header: "Published", accessor: "publish", type: "boolean" },
  { header: "Top University", accessor: "top", type: "boolean" },
];
const CollegePageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [college, setCollege] = useState<any[]>([]);
  const [filteredCollege, setFilteredCollege] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showCollegeModal, setShowCollegeModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(
    null
  );
  const { activeTab, changeTab } = usePersistentTab("ALL");
  
  const [courses, setCourses] = useState<any[]>([]);
  const [streams, setStreams] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedStream, setSelectedStream] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");

  const [states, setStates] = useState<{ label: string; value: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);

   const fetchCollege = async (filterCountry: string | null = null, course?: string, stream?: string,state?: string,city?: string, searchTerm?: string) => {
     setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterCountry) params.append('country', filterCountry);
      if (searchTerm) params.append('search', searchTerm);
      if (course) params.append('courseName', course);
      if (stream) params.append('streamName', stream);
      if (state) params.append('state', state);
      if (city) params.append('city', city);

      const response = await axios.get(`/api/college?${params.toString()}`);
      const colleges = response.data;
  
      // Add courseCount to each college
      const collegesWithCourseCount = colleges.map((college: any) => ({
        ...college,
        courseCount: college.courses?.length || 0, // Add courseCount for each college
      }));

      setCollege(collegesWithCourseCount);
      setFilteredCollege(collegesWithCourseCount);
      //@ts-ignore
    } catch (err) {
      setError("Failed to load college.");
    } finally {
     
      if (!searchQuery) setLoading(false);
    }
  };
  const fetchCourses = async () => {
    try {
      const response = await axios.get('/api/college'); // API to fetch colleges, including courses
      const fetchedColleges = response.data;
  
      // Extract unique course names from the response data
      const extractedCourses = new Set(
        fetchedColleges.flatMap((college: any) =>
          (college.courses || []) // Ensure courses is an array, even if empty
            .filter((course: any) => course?.name?.trim()) // Filter courses with valid names
            .map((course: any) => course.name) // Extract course names
        )
      );
  
      // Convert the Set back to an array and sort alphabetically
      const sortedCourses = Array.from(extractedCourses)
      .map((item) => String(item).trim()) // Ensure items are trimmed strings
      .sort((a: string, b: string) =>
        a.localeCompare(b, 'en', { sensitivity: 'base' })
      );

      setCourses(sortedCourses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      setError("Failed to load courses.");
    }
  };
  const fetchStreams = async (selectedCourse: any) => {
    try {
      const response = await axios.get(`/api/college?courseName=${selectedCourse}`);
      const colleges = response?.data || [];
  
      // Extract subcourses for matching courses
      const matchingSubcourses = colleges?.flatMap((college: any) =>
        college.courses?.filter((course: any) => course?.name === selectedCourse)?.flatMap((course: any) => course.subcourses || []) // Get subcourses if available
      );
  
      console.log("Matching Subcourses:", matchingSubcourses);
  
      // If subcourses are objects with a "name" property, use this sort instead:
      const sortedStreams = Array.from(matchingSubcourses).sort((a : any, b: any) =>
        a.name.localeCompare(b.name)
      );
  
      setStreams(sortedStreams); // Set the sorted subcourses in state
    } catch (error) {
      console.error("Error fetching streams:", error);
      setError("Failed to load streams.");
      setStreams([]); // Clear streams on error
    }
  };
  // Fetch states from the API
  const fetchStates = async () => {
      try {
        const response = await axios.get("/api/states"); // Replace with actual API URL
        setStates(response.data);
      } catch (error) {
        console.error("Error fetching states:", error);
      }
  }; 
  // Fetch cities based on the state selected
  const fetchCities = async (state: string) => {
      try {
        const response = await axios.get(`/api/cities?state=${state}`); // Replace with actual API URL
        setCities(response.data?.cities || []);
        console.log(response);
        
      } catch (error) {
        console.error("Error fetching cities:", error);
      }
  };
  
  useEffect(() => {
    fetchStates()
  },[]) 
  useEffect(() => {
    fetchCities(selectedState)
    fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  },[selectedState])
  useEffect(() => {
    fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  },[selectedCity])
  useEffect(() => {
      fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
      fetchCourses()
      fetchStreams(selectedCourse)
  }, [activeTab]);
  useEffect(() => {    
    fetchStreams(selectedCourse)
    fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  }, [selectedCourse]);
  useEffect(() => {    
    fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  }, [selectedStream, activeTab]);
  useEffect(() => {    
    fetchCollege(selectedCountry, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  }, [selectedCountry]);
  
  const handleView = (item: any) => {
    router.push(`/college/${item._id}`);
  };
  const handleEdit = (item: any) => {    
    setSelectedItem(item)
    setShowCollegeModal(true)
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
      {checkButtonVisibility(permissions, "college", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
      {checkButtonVisibility(permissions, "college", "edit") && (
        <button
          className="h-5 w-5 text-deepblue"
          onClick={() => handleEdit(item)}
        >
          <FontAwesomeIcon icon={faEdit} />
        </button>
      )}
      <button className="relative w-[100px] h-[60px]" onClick={() => handleOverView(item)}>
        <img
          src={item?.img || "/university.png"}
          alt="university"
          className="object-cover rounded-md w-full h-[60px]"
        />
        <div className="absolute inset-0 flex items-center justify-center text-white hover:bg-opacity-50 bg-black bg-opacity-20 rounded-md">
          Overview
        </div>
      </button>
    </>
  );
  const handleAddCollege = async (data: any) => {
    try {
      if (data._id) {
        const id = data._id
        delete data._id
        await axios.put(`/api/college?id=${id}`, data);
      } else {
        await axios.post("/api/college", data);
      }
      await fetchCollege("ALL");
      setShowCollegeModal(false);
    } catch (error) {
      console.error("Error adding college:", error);
      setError("Failed to add college.");
    }
  };
  
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    // Filter the colleges based on multiple criteria
    const filtered = college.filter((item) => {
      const nameMatch = item.name.toLowerCase().includes(query.toLowerCase());
      const countryMatch = item.country?.toLowerCase().includes(selectedCountry?.toLowerCase() || "");
      const stateMatch = item.state?.toLowerCase().includes(selectedState?.toLowerCase() || "");
      const cityMatch = item.city?.toLowerCase().includes(selectedCity?.toLowerCase() || "");
      const courseMatch = item.courses?.some((course: any) =>
        course.name.toLowerCase().includes(selectedCourse?.toLowerCase() || "")
      );
  
      return nameMatch || countryMatch || stateMatch || cityMatch || courseMatch;
    });
    setFilteredCollege(filtered);
  };
  
  const handleFilterChange = (filter: string, value: string) => {
    setLoading(true); // Set loading only if filters change
    setError(null);

    if (filter === "country") {
      setStates([]); // Reset states when country changes
      setCities([]); // Reset cities when country changes
    }

    // Fetch filtered data based on selected filter
    fetchCollege(
      filter === "country" ? value : null,
      filter === "course" ? value : undefined,
      filter === "stream" ? value : undefined,
      filter === "state" ? value : undefined,
      filter === "city" ? value : undefined,
      searchQuery
    );
  };
  
  useEffect(() => {
    // Fetch colleges and apply search and filters
    fetchCollege(activeTab, selectedCourse, selectedStream, selectedState, selectedCity, searchQuery);
  }, [selectedCountry, selectedState, selectedCity, selectedCourse, selectedStream, searchQuery, activeTab]);
  
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await fetchCollege(activeTab);
      setLoading(false);
    };

    fetchData();
  }, [activeTab]);
  useEffect(() => {
    // if (searchQuery.trim() === "") {
    //   setFilteredCollege(college); // If search is cleared, reset the filter
    // } else {
      handleSearch(searchQuery);
    // }
  }, [searchQuery, college]); // Only call this when searchQuery or college changes

  if (loading && !searchQuery) {
    return <Loader />;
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
    <div className="my-5 px-4">
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Search by college"
        className="border p-2 w-full lg:w-1/3 rounded-lg"
      />
    </div>
    {/* Tabs */}
    <div className="flex space-x-4 mt-10 px-4 md:gap-5">
      {options.map((location) => (
        <div
          key={location.value}
          onClick={() => {changeTab(location.value); setSelectedCountry(""); setSelectedState(""); setSelectedCity("")}}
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

    {/* Filters */}
    <div className="flex mx-4 my-4 gap-2 flex-wrap">
      {activeTab !== "INDIA" && (
        <div className="flex flex-col mb-4 relative w-48">
          <select
            className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedCountry ? 'pr-8 appearance-none' : 'pr-4'}`}
            value={selectedCountry || ""}
            onChange={(e) => setSelectedCountry(e.target.value)}
          >
            <option value="" label="Select Country" />
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
          {selectedCountry && (
            <button
              className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
              onClick={() => setSelectedCountry("")}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {activeTab === "INDIA" || activeTab === "ALL" && (
        <>
          {/* State Dropdown */}
          <div className="flex flex-col mb-4 relative w-48">
            <select
              name="state"
              className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedState ? 'pr-8 appearance-none' : 'pr-4'}`}
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedCity(""); // Reset city when state changes
              }}
            >
              <option value="" label="Select state" />
              {states.map((state) => (
                <option key={state.value} value={state.value}>
                  {state.label}
                </option>
              ))}
            </select>
            {selectedState && (
              <button
                className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                onClick={() => setSelectedState("")}
              >
                ✕
              </button>
            )}
          </div>

          {/* City Dropdown */}
          {selectedState && (
            <div className="flex flex-col mb-4 relative w-48">
              <select
                name="city"
                className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedCity ? 'pr-8 appearance-none' : 'pr-4'}`}
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                <option value="" label="Select city" />
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {selectedCity && (
                <button
                  className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                  onClick={() => setSelectedCity("")}
                >
                  ✕
                </button>
              )}
            </div>
          )}
        </>
      )}

  {/* Course Dropdown */}
  <div className="flex flex-col mb-4 relative w-48">
    <select
      className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedCourse ? 'pr-8 appearance-none' : 'pr-4'}`}
      value={selectedCourse || ""}
      onChange={(e) => {
        setSelectedCourse(e.target.value);
      }}
    >
      <option value="" label="Select Course" />
      {courses?.map((course) => (
        <option key={course} value={course}>
          {course}
        </option>
      ))}
    </select>
    {selectedCourse && (
      <button
        className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
        onClick={() => setSelectedCourse("")}
      >
        ✕
      </button>
    )}
  </div>

  {/* Stream Dropdown */}
  {selectedCourse && (
    <div className="flex flex-col mb-4 relative w-48">
      <select
        className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedStream ? 'pr-8 appearance-none' : 'pr-4'}`}
        value={selectedStream || ""}
        onChange={(e) => setSelectedStream(e.target.value)}
      >
        <option value="" label="Select Stream" />
        {streams.map((stream) => (
          <option key={stream.id} value={stream.id}>
            {stream.name}
          </option>
        ))}
      </select>
      {selectedStream && (
        <button
          className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
          onClick={() => setSelectedStream("")}
        >
          ✕
        </button>
      )}
    </div>
  )}
  </div>

    {/* College Table */}
    <div className="my-5 px-2">
      <Table
        data={filteredCollege}
        //@ts-ignore
        columns={activeTab === "ABROAD" ? columns : columnsInd}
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
      onClose={() => {setShowCollegeModal(false); setSelectedItem(null)}}
      //@ts-ignore
      onSave={handleAddCollege}
      college={selectedItem}
    />
  </div>
</RouteGuard>
  );
};

const CollegePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CollegePageContent />
    </Suspense>
  );
};

export default CollegePage;
