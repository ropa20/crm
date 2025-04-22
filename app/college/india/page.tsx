// app/college/page.tsx
"use client";
import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Table from "../../components/table";
import { useRouter } from "next/navigation";
import { usePermissions } from "../../contexts/permissionContext";
import RouteGuard from "../../components/routegaurd";
import DeleteModal from "../../components/deletemodel";
import CollegeModal from "../../components/createCollegeModal";
import Loader from "../../components/loader";
import Pagination from "../../components/pagination";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePersistentTab } from "../../hooks/usePersistentTab";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faEdit, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";

const options = [
  { value: "ALL", label: "ALL" },
  { value: "ABROAD", label: "ABROAD" },
  { value: "INDIA", label: "INDIA" },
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

  // filters + pagination
  const [selectedState,   setSelectedState]   = useState<string>("");
  const [selectedCity,    setSelectedCity]    = useState<string>("");

  // new filters
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [selectedStream, setSelectedStream] = useState<string>("");
  const [courseOptions, setCourseOptions]   = useState<string[]>([]);
  const [streamOptions, setStreamOptions]   = useState<string[]>([]);

  const [states, setStates] = useState<{ label: string; value: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [college,      setCollege]      = useState<any[]>([]);
  const [loading,      setLoading]      = useState<boolean>(false);
  const [error,        setError]        = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showCollegeModal,setShowCollegeModal]= useState<boolean>(false);

  const [searchQuery,  setSearchQuery]  = useState<string>("");
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit,    setPageLimit]    = useState<number>(10);
  const [totalPages,   setTotalPages]   = useState<number>(1);

  // Fetch states once
  useEffect(() => {
    axios.get("/api/states")
      .then(res => setStates(res.data))
      .catch(console.error);
  }, []);

  // Fetch cities when state changes
  useEffect(() => {
    if (!selectedState) return;
    axios.get(`/api/cities?state=${encodeURIComponent(selectedState)}`)
      .then(res => setCities(res.data.cities || []))
      .catch(console.error);
  }, [selectedState]);

  // Fetch all unique course names once
  useEffect(() => {
    axios.get("/api/college/courses")
      .then(res => setCourseOptions(res.data))
      .catch(console.error);
  }, []);

  // When a course is selected, pull its streams/subcourses
  useEffect(() => {
    if (!selectedCourse) {
      setStreamOptions([]);
      setSelectedStream("");
      return;
    }
    axios.get(`/api/college?courseName=${encodeURIComponent(selectedCourse)}&limit=1000`)
      .then(({ data }) => {
        const streams = new Set<string>();
        data.colleges.forEach((c: any) => {
          (c.courses || []).forEach((course: any) => {
            if (course.name === selectedCourse) {
              (course.subcourses || []).forEach((s: any) => streams.add(s.name));
            }
          });
        });
        setStreamOptions(Array.from(streams));
        setSelectedStream("");
      })
      .catch(console.error);
  }, [selectedCourse]);

  // Main fetch whenever any filter or pagination changes
  useEffect(() => {
    const fetchCollege = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedState)   params.append("state", selectedState);
        if (selectedCity)    params.append("city",  selectedCity);
        if (searchQuery)     params.append("search",searchQuery);
        if (selectedCourse)  params.append("courseName", selectedCourse);
        if (selectedStream)  params.append("streamName", selectedStream);
        params.append("page",  String(currentPage));
        params.append("limit", String(pageLimit));

        const { data } = await axios.get(`/api/college?${params.toString()}&country=INDIA`);
        const collegesWithCount = data.colleges.map((c: any) => ({
          ...c,
          courseCount: c.courses?.length || 0
        }));

        setCollege(collegesWithCount);
        setTotalPages(data.totalPages);
      } catch {
        setError("Failed to load colleges.");
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchCollege();
    }, 500);
  }, [
    selectedState,
    selectedCity,
    searchQuery,
    selectedCourse,
    selectedStream,
    currentPage,
    pageLimit
  ]);

  const handleView      = (item: any) => router.push(`/college/${item._id}`);
  const handleEdit      = (item: any) => { setSelectedItem(item); setShowCollegeModal(true); };
  const handleOverView  = (item: any) => router.push(`/college/${item._id}/view`);
  const handleNavigation= (tab: string) => {
    changePage(1);
    if (tab === "ABROAD") router.push("/college/abroad");
    if (tab === "ALL")  router.push("/college");
  };
  const openDeleteModal = (item: any) => { setSelectedItem(item); setShowDeleteModal(true); };
  const handleDelete    = async () => {
    if (!selectedItem) return;
    await axios.delete(`/api/college?id=${selectedItem._id}`);
    setShowDeleteModal(false);
    setCollege(col => col.filter(c => c._id !== selectedItem._id));
  };

  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="college">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center my-5">
          <h1 className="text-2xl md:text-3xl text-deepblue font-bold">Colleges</h1>
          {checkButtonVisibility(permissions, "college", "add") && (
            <button
              onClick={() => setShowCollegeModal(true)}
              className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-4 py-2 rounded-lg hover:opacity-90"
            >
              + Add College
            </button>
          )}
        </div>

        {/* Country Tabs */}
         <div className="flex space-x-2 mt-5 md:gap-3 items-center mx-2 w-full md:w-1/2">
          {options.map((location) => (
            <div
            key={location.value}
            onClick={() => handleNavigation(location.value)}
            className={`cursor-pointer px-1 py-1 md:px-2 md:py-2 rounded-lg shadow-sm transition-colors duration-200 md:w-1/3 ${
            location.value === "INDIA"
            ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
            : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
            >
              <div className="flex items-center justify-start gap-1">
                <div className="flex items-center justify-center w-6 h-6 bg-white rounded-full p-1">
                  <FontAwesomeIcon icon={faBuilding} className="text-green-800 h-4 w-4" />
                </div>
                <div className="lg:text-xs text-[8px] font-semibold text-center">
                  {location.label}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 my-4 md:w-2/3">
          <input
            type="text"
            placeholder="Search by college or course or stream"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
            className="border p-2 rounded-lg flex-1"
          />
          {/* State */}
          <select
            value={selectedState}
            onChange={e => { setSelectedState(e.target.value); setSelectedCity(""); changePage(1); }}
            className="border p-2 rounded-lg"
          >
            <option value="">All States</option>
            {states.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          {/* City */}
          {selectedState && (
            <select
              value={selectedCity}
              onChange={e => { setSelectedCity(e.target.value); changePage(1); }}
              className="border p-2 rounded-lg"
            >
              <option value="">All Cities</option>
              {cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {/* Course */}
          <select
            value={selectedCourse}
            onChange={e => { setSelectedCourse(e.target.value); changePage(1); }}
            className="border p-2 rounded-lg"
          >
            <option value="">All Courses</option>
            {courseOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          {/* Stream */}
          {selectedCourse && (
            <select
              value={selectedStream}
              onChange={e => { setSelectedStream(e.target.value); changePage(1); }}
              className="border p-2 rounded-lg"
            >
              <option value="">All Streams</option>
              {streamOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table
            data={college}
            //@ts-ignore
            columns={columnsInd}
            handleView={handleView}
            actions={(item: any) => (
              <div className="flex space-x-2">
                {checkButtonVisibility(permissions, "college", "edit") && (
                  <button className="underline" onClick={() => handleView(item)}>
                    {item.courseCount} Courses
                  </button>
                )}
                {checkButtonVisibility(permissions, "college", "edit") && (
                  <button onClick={() => handleEdit(item)}>
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                )}
                {checkButtonVisibility(permissions, "college", "delete") && (
                  <button onClick={() => openDeleteModal(item)}>
                    <FontAwesomeIcon icon={faTrashCan} />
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
              </div>
            )}
            pagination="manual"
            itemsPerPage={pageLimit}
          />
        </div>

        {/* Pagination */}
        <div className="flex justify-center my-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={changePage}
            onPageLimitChange={limit => { setPageLimit(limit); changePage(1); }}
            pageLimit={pageLimit}
          />
        </div>

        {/* Modals */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
        <CollegeModal
          show={showCollegeModal}
          onClose={() => { setShowCollegeModal(false); setSelectedItem(null); }}
          onSave={() => {/* ... */}}
          college={selectedItem}
        />
      </div>
    </RouteGuard>
  );
};

export default function CollegePage() {
  return (
    <Suspense fallback={<Loader />}>
      <CollegePageContent />
    </Suspense>
  );
}
