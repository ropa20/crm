"use client";
import { useEffect, useState, useCallback, Suspense } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faHome } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import Loader from "../components/loader";
import { usePersistentTab } from "../hooks/usePersistentTab";

const columns = [
  { header: "Name", accessor: "studentInfo.name" },
  { header: "Reg No.", accessor: "studentInfo.regNo" },
  { header: "RM", accessor: "studentInfo.rm" },
  { header: "Email", accessor: "studentInfo.email" },
  { header: "Contact", accessor: "studentInfo.contact" },
];

const options = [
  { value: "ABROAD", label: "ABROAD", link:"client/add" },
  { value: "INDIA", label: "INDIAN", link:"client/india/add" },
  { value: "VISA", label: "WORKING VISA", link:"client/visa/add" },
  { value: "COACHING", label: "COACHING CLASSES", link:"client/coaching/add" },
];

const ClientPageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [addpageNav, setAddpageNav] = useState<string>("");
  const { activeTab, changeTab } = usePersistentTab("ABROAD");

  const [selectedTab, setSelectedTab] = useState(activeTab || ''); // Local state for dropdown value

  const fetchContacts = useCallback(async (clientType:any, search:any) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (clientType) params.append('clientType', clientType);
      if (search) params.append('search', search);

      const response = await axios.get(`/api/client?${params.toString()}`);
      const data = response.data;
      setClients(data);
    } catch (err) {
      setError("Failed to load clients.");
    } finally{
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchContacts(activeTab, searchTerm);
  }, [fetchContacts]);

  // Initialize the dropdown and navigation link based on activeTab
  useEffect(() => {
    const initialOption = options.find((option) => option.value === activeTab);
    if (initialOption) {
      setSelectedTab(activeTab); // Set the selected tab to the activeTab
      setAddpageNav(initialOption.link); // Set the initial navigation link
    }
  }, [activeTab, options]);

  // Handle dropdown change
  const handleDropdownChange = (e : any) => {
    const newValue = e.target.value;
    setSelectedTab(newValue); // Update selected tab
    const selectedOption = options.find((option) => option.value === newValue);
    setAddpageNav(selectedOption?.link || ''); // Update navigation link
  };

  // useEffect(() => {
  //   fetchContacts(activeTab, searchTerm);
  // }, [searchTerm]);
  const handleSearch = (term: string) => {
    setSearchTerm(term);
    fetchContacts(activeTab, term);
    console.log("term", term);
    
  };
  const handleTabChange = (tab: string) => {
    changeTab(tab);
  };
  const handleView = (item: any) => {
    const lowerTab = activeTab.toLowerCase(); // Convert activeTab to lowercase
    if (lowerTab === "abroad")
      router.push(`/client/${item._id}`);
    else
      router.push(`/client/${lowerTab}/${item._id}`);
  };  
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/client?id=${selectedItem._id}`);
        setClients((prevContacts) =>
          prevContacts.filter((client) => client._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting client:", error);
        setError("Failed to delete client.");
      }
    }
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const renderActions = (item: any) => (
    <>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
      {checkButtonVisibility(permissions, "client", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  if (loading && !searchTerm) {
    return <Loader />;
  }

  return (
    <RouteGuard requiredPermission="client">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue">Clients</div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "client", "add") && (
               <div className="flex items-center">
               {/* Dropdown and label */}
               <div className="bg-gradient-to-r from-blue-900 to-deepblue ml-2 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200 flex items-center">
                 <select
                   className="mx-2 bg-white text-black px-2 py-1 rounded-md text-sm md:text-base"
                   value={selectedTab} // Use local state for the dropdown value
                   onChange={handleDropdownChange} // Update state on change
                 >
                   {options.map((option) => (
                     <option key={option.value} value={option.value}>
                       {option.label}
                     </option>
                   ))}
                 </select>
                 Client
               </div>
         
               {/* ADD button */}
               <Link
                 href={addpageNav || '#'}
                 className="bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen ml-2 md:ml-4 text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200 flex items-center"
               >
                 ADD
               </Link>
             </div>       
            )}
          </div>
        </div>
        <div className="my-5 px-4">
          <input
            type="text"
            placeholder="Search by name, email, or contact"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full md:w-1/2 p-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-deepblue"
          />
        </div>
        <div className="flex space-x-4 md:mt-10 mt-5 px-4 md:gap-5">
          {options.map((location) => (
            <div
              key={location.value}
              onClick={() => handleTabChange(location.value)}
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
                  {location.label}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="md:my-10 my-10 px-2">
          <Table
            data={clients}
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};
const ClientPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ClientPageContent />
    </Suspense>
  );
};
export default ClientPage;
