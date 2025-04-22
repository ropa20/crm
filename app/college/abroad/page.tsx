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
import { faBuilding, faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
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
  const { activeTab } = usePersistentTab("ALL");

  // filters + pagination
  const [selectedCountry, setSelectedCountry] = useState<string>(activeTab);
  const [selectedState,   setSelectedState]   = useState<string>("");
  const [selectedCity,    setSelectedCity]    = useState<string>("");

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

  // Main fetch whenever filters or pagination change
  useEffect(() => {
    const fetchCollege = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (searchQuery)   params.append("search",searchQuery);
        params.append("page",  String(currentPage));
        params.append("limit", String(pageLimit));

        const { data } = await axios.get(`/api/college?${params.toString()}&country=ABROAD`);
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
    }, 500);  }, 
    [
    selectedCountry,
    selectedState,
    selectedCity,
    searchQuery,
    currentPage,
    pageLimit
  ]);

  const handleView = (item: any) => router.push(`/college/${item._id}`);
  const handleEdit = (item: any) => {
    setSelectedItem(item);
    setShowCollegeModal(true);
  };
  const handleNavigation = (tab: string) => {
    changePage(1);
    if (tab === "ALL") router.push("/college");
    if (tab === "INDIA") router.push("/college/india");
  };
  const handleOverView = (item: any) => {
    router.push(`/college/${item._id}/view`);
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };
  const handleDelete = async () => {
    if (!selectedItem) return;
    await axios.delete(`/api/college?id=${selectedItem._id}`);
    setShowDeleteModal(false);
    // refresh current page
    setCollege(col => col.filter(c => c._id !== selectedItem._id));
  };

  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="college">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center my-5">
          <h1 className="text-2xl md:text-3xl text-deepblue font-bold">Colleges</h1>
          {/* Add button */}
          {checkButtonVisibility(permissions, "college", "add") && (
            <button
              onClick={() => setShowCollegeModal(true)}
              className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-4 py-2 rounded-lg hover:opacity-90"
            >
              + Add College
            </button>
          )}
        </div>
        {/* Tabs */}
         <div className="flex space-x-2 mt-5 md:gap-3 items-center mx-2 w-full md:w-1/2">
          {options.map((location) => (
            <div
            key={location.value}
            onClick={() => handleNavigation(location.value)}
            className={`cursor-pointer px-1 py-1 md:px-2 md:py-2 rounded-lg shadow-sm transition-colors duration-200 md:w-1/3 ${
            location.value === "ABROAD"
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
        {/* Search */}
        <div className="flex flex-wrap gap-3 my-4 md:w-1/2">
          <input
            type="text"
            placeholder="Search by college or course or stream"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
            className="border p-2 rounded-lg flex-1"
          />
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
                  <button className="underline hover:text-bloodred" onClick={() => handleView(item)}>
                    {item?.courseCount} Courses
                  </button>)}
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
          onSave={() => {/* .. */}}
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
