// app/college/page.tsx
"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { usePermissions } from "../contexts/permissionContext";
import RouteGuard from "../components/routegaurd";
import DeleteModal from "../components/deletemodel";
import CollegeModal from "../components/createCollegeModal";
import Loader from "../components/loader";
import Pagination from "../components/pagination";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePersistentTab } from "../hooks/usePersistentTab";
import { usePersistentPage } from "../hooks/usePersistentPage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faEdit, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import SearchableSelect from "../components/searchableSelect";
import usePersistentState from "../hooks/usePersistentState";

const options = [
  { value: "ALL", label: "ALL" },
  { value: "ABROAD", label: "ABROAD" },
  { value: "INDIA", label: "INDIA" },
];

const CollegePageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { activeTab } = usePersistentTab("ALL");
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedState, setSelectedState] = usePersistentState<string>(
    "college-filter-state",
    ""
  );
  const [selectedCity, setSelectedCity] = usePersistentState<string>(
    "college-filter-city",
    ""
  );
  const [selectedCourse, setSelectedCourse] = usePersistentState<string>(
    "college-filter-course",
    ""
  );
  const [selectedStream, setSelectedStream] = usePersistentState<string>(
    "college-filter-stream",
    ""
  );
  const [searchQuery, setSearchQuery] = usePersistentState<string>(
    "college-filter-search",
    ""
  );

  // filters + pagination
  const [selectedCountry, setSelectedCountry] = useState<string>(activeTab);

  const [states, setStates] = useState<{ label: string; value: string }[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [courseOptions,  setCourseOptions]  = useState<string[]>([]);
  const [streamOptions,  setStreamOptions]  = useState<string[]>([]);

  // data + ui state
  const [college, setCollege]      = useState<any[]>([]);
  const [loading, setLoading]      = useState(false);
  const [error,   setError]        = useState<string | null>(null);
  const [selectedItem, setSelectedItem]          = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal]    = useState(false);
  const [showCollegeModal, setShowCollegeModal]  = useState(false);

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit]   = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);

  // load states once
  useEffect(() => {
    axios.get("/api/states")
      .then(r => setStates(r.data))
      .catch(console.error);
  }, []);

  // load cities when state changes
  useEffect(() => {
    if (!selectedState) return;
    axios.get(`/api/cities?state=${encodeURIComponent(selectedState)}`)
      .then(r => setCities(r.data.cities || []))
      .catch(console.error);
  }, [selectedState]);

  // load all courses once
  useEffect(() => {
    axios.get("/api/college/courses")
      .then(r => setCourseOptions(r.data))
      .catch(console.error);
  }, []);

  // when course selected, derive streams
  useEffect(() => {
    if (!selectedCourse) {
      setStreamOptions([]);
      setSelectedStream("");
      return;
    }
    axios.get(
      `/api/college?courseName=${encodeURIComponent(selectedCourse)}&limit=1000`
    ).then(({ data }) => {
      const s = new Set<string>();
      data.colleges.forEach((c: any) =>
        c.courses?.forEach((course: any) => {
          if (course.name === selectedCourse) {
            course.subcourses?.forEach((sc: any) => s.add(sc.name));
          }
        })
      );
      setStreamOptions(Array.from(s));
      setSelectedStream("");
    }).catch(console.error);
  }, [selectedCourse]);

  // fetch list whenever filters/pagination change
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          country: selectedCountry,
          page:    String(currentPage),
          limit:   String(pageLimit),
        });
        if (selectedState)  params.append("state",      selectedState);
        if (selectedCity)   params.append("city",       selectedCity);
        if (searchQuery)    params.append("search",     searchQuery);
        if (selectedCourse) params.append("courseName", selectedCourse);
        if (selectedStream) params.append("streamName", selectedStream);

        const { data } = await axios.get(`/api/college?${params}`);
        const enriched = data.colleges.map((c: any) => ({
          ...c,
          courseCount: c.courses?.length || 0,
        }));
        setCollege(enriched);
        setTotalPages(data.totalPages);
      } catch {
        setError("Failed to load colleges.");
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(load, 300);  // debounce filters
    return () => clearTimeout(timer);
  }, [
    selectedCountry,
    selectedState,
    selectedCity,
    searchQuery,
    selectedCourse,
    selectedStream,
    currentPage,
    pageLimit
  ]);

  const handleDeleteOpen = (it: any) => {
    setSelectedItem(it);
    setShowDeleteModal(true);
  };
  const handleDelete = async () => {
    if (!selectedItem) return;
    await axios.delete(`/api/college?id=${selectedItem._id}`);
    setShowDeleteModal(false);
    setCollege(c => c.filter(x => x._id !== selectedItem._id));
  };
  const handleNavigation= (tab: string) => {
    changePage(1);
    if (tab === "ABROAD") router.push("/college/abroad");
    if (tab === "INDIA")  router.push("/college/india");
  };
  const handleOverView  = (id: any) => router.push(`/college/${id}/view`);
  const handleView      = (item: any) => router.push(`/college/${item._id}`);

  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="college">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center my-6">
          <h1 className="text-3xl font-bold text-deepblue">Colleges</h1>
          {checkButtonVisibility(permissions, "college", "add") && (
            <button
              onClick={() => setShowCollegeModal(true)}
              className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-4 py-2 rounded-lg"
            >
              + Add College
            </button>
          )}
        </div>
        {/* Country Tabs */}
         <div className="flex space-x-2 mt-5 md:gap-3 items-center mx-2 w-full md:w-1/2 my-2">
          {options.map((location) => (
            <div
            key={location.value}
            onClick={() => handleNavigation(location.value)}
            className={`cursor-pointer px-1 py-1 md:px-2 md:py-2 rounded-lg shadow-sm transition-colors duration-200 md:w-1/3 ${
            location.value === "ALL"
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
        {/* Filters row */}
        <div className="flex flex-wrap gap-3 mb-6">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search by name / course / stream"
          className="border p-2 rounded-lg flex-1"
          value={searchQuery}
          onChange={e => {
            setSearchQuery(e.target.value);
            changePage(1);
            // re‑focus:
            setTimeout(() => inputRef.current?.focus(), 0);
          }}
        />
          {/* state */}
          <select
            className="border p-2 rounded-lg"
            value={selectedState}
            onChange={e => { setSelectedState(e.target.value); setSelectedCity(""); changePage(1); }}
          >
            <option value="">All States</option>
            {states.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          {/* city */}
          {selectedState && (
            <select
              className="border p-2 rounded-lg"
              value={selectedCity}
              onChange={e => { setSelectedCity(e.target.value); changePage(1); }}
            >
              <option value="">All Cities</option>
              {cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {/* course */}
          <select
            className="border p-2 rounded-lg"
            value={selectedCourse}
            onChange={e => { setSelectedCourse(e.target.value); changePage(1); }}
          >
            <option value="">All Courses</option>
            {courseOptions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {/* stream */}
          {selectedCourse && (
            <select
              className="border p-2 rounded-lg"
              value={selectedStream}
              onChange={e => { setSelectedStream(e.target.value); changePage(1); }}
            >
              <option value="">All Streams</option>
              {streamOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </div>

        {/* Card grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {college.map(col => (
            <div
              key={col._id}
              className="bg-white rounded-lg shadow p-5 flex flex-col cursor-pointer"
            >
              {/* Image container with overlays */}
              <div className="relative">
                <img src={col?.img || "university.png"} className="w-full h-auto rounded" />
                {/* Top University label */}
                {col.top && (
                  <div className="absolute bg-deepblue top-2 right-2 text-white text-xs font-semibold px-2 py-1 rounded">
                    TOP UNIVERSITY
                  </div>
                )}
              </div>

              <h3 className="text-xl font-bold text-deepblue mt-4">{col.name}</h3>
              <p className="text-sm text-gray-600">
                {col.country} • {col.state}, {col.city}
              </p>

              {/* Published green dot */}
              <div className="mt-2 flex items-center">
                {col.publish && (
                  <span
                    className="inline-block w-3 h-3 bg-green-500 rounded-full mr-2"
                    title="Published"
                  />
                )}
                <span className="text-sm font-medium text-gray-700">
                  {col.publish ? "Published" : "Unpublished"}
                </span>
              </div>

              <div className="my-4">
                <label
                  className="block mb-1 font-bold underline"
                  onClick={() => handleView(col)}
                >
                  {col?.courses?.length || 0} Courses
                </label>
                <SearchableSelect
                  options={col.courses?.map((c: any) => c.name) ?? []}
                  value={""} onChange={()=>{}}
                  placeholder="Search Courses"
                />
              </div>

              <div className="mt-auto flex justify-end space-x-2 my-2">
                {checkButtonVisibility(permissions, "college", "edit") && (
                  <button
                    onClick={() => {
                      setSelectedItem(col);
                      setShowCollegeModal(true);
                    }}
                  >
                    <FontAwesomeIcon icon={faEdit} className="text-deepblue" />
                  </button>
                )}
                {checkButtonVisibility(permissions, "college", "delete") && (
                  <button onClick={() => handleDeleteOpen(col)}>
                    <FontAwesomeIcon icon={faTrashCan} className="text-bloodred" />
                  </button>
                )}
                <button className="text-bold underline" onClick={() => handleOverView(col?._id)}>Overview</button>
              </div>
            </div>
          ))}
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
