"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import dynamic from "next/dynamic";
import RouteGuard from "../../components/routegaurd";
import { usePermissions } from "../../contexts/permissionContext";
import View from "../../components/view";
import PaidAmountChart from "@/app/components/paidAmountChart";

// Dynamic Imports for Code Splitting (load these components only when needed)
const Table = dynamic(() => import("../../components/table"), { ssr: false });
const Loader = dynamic(() => import("../../components/loader"), { ssr: false });
const DeleteModal = dynamic(() => import("../../components/deletemodel"), { ssr: false });
const Pagination = dynamic(() => import("../../components/pagination"), { ssr: false });
const CircularProgressBar = dynamic(() => import("../../components/circularProgressBar"), { ssr: false });

// Define available time frames as a constant outside the component.
const timeFrames: Array<"today" | "weekly" | "monthly" | "total"> = [
  "today",
  "weekly",
  "monthly",
  "total",
];

// Table columns definition.
const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Employee", accessor: "employee.name", type: "text" },
  { header: "Called at", accessor: "calledAt", type: "dateTime" },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark", type: "remark" },
];
const columnsGround = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Employee", accessor: "to.name", type: "text" },
  { header: "Called at", accessor: "calledAt", type: "dateTime" },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark", type: "remark" },
];
const contactFields = [
  {
    label: "Name",
    value: "name",
  },
  {
    label: "Mobile",
    value: "phoneNumber",
  },
  {
    label: "Email",
    value: "email",
  },
  {
    label: "Date",
    value: "date",
    type: "date",
  },
  {
    label: "10th Percentage",
    value: "tenthPercent",
  },
  {
    label: "12th Percentage",
    value: "twelfthPercent",
  },
  {
    label: "UG Percentage",
    value: "ugPercent",
  },
  {
    label: "PG Percentage",
    value: "pgPercent",
  },
  {
    label: "Apply for Course",
    value: "course",
  },
  {
    label: "Apply for Country",
    value: "country",     
  },
  {
    label: "Gender",
    value: "gender",
  },
  {
    label: "Counseller name",
    value: "counsellorName",
  },
  {
    label: "Address",
    value: "address",
  },
  {
    label: "Lead Category",
    value: "leadCategory",     
  },
  {
    label: "Created at",
    value: "createdAt",
    type: "dateTime"
  },
  {
    label: "Assigned by",
    value: "by.employeeName",
  },
  {
    label: "Status",
    value: "status",
  },
  {
    label: "Status",
    value: "statusUpdatedAt",
    type: "dateTime"
  },
  {
    label: "Assigned to",
    value: "to.name",
  },
  {
    label: "Assigned at",
    value: "to.assignedAt",
    type: "dateTime"
  },
  {
    label: "Remark",
    value: "remark",
  },
  {
    label: "Profile picture",
    value: "profilePic",
    type: "file",
  },
]
// Achievement data type per timeframe.
type AchievementData = {
  [key in "today" | "weekly" | "monthly" | "total"]: {
    interested: number;
    followUp: number;
    payment : number;
  };
};

// We store achievement data separately for each client type.
type ClientAchievementData = {
  database: AchievementData;
  ground: AchievementData;
};

type ClientType = "database" | "ground";

// INTERFACE IS NOW EXPLICITLY DEFINED (VERY IMPORTANT)
interface SummaryData {
  employees: { value: number; maxValue: number };
  clients: { value: number; maxValue: number };
  enquiry: { value: number; maxValue: number };
  blogs: { value: number; maxValue: number };
  counselling: { value: number; maxValue: number };
  mydatabase: { value: number; maxValue: number };
}

const Dashboard = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // STATE IS NOW EXPLICITLY TYPED (VERY IMPORTANT)
  const [loading, setLoading] = useState(false);
  const [loadingClients, setLoadingClients] = useState(false);
  const [achievementData, setAchievementData] = useState<ClientAchievementData>({
    database: {
      today: { interested: 0, followUp: 0, payment: 0 },
      weekly: { interested: 0, followUp: 0, payment: 0 },
      monthly: { interested: 0, followUp: 0, payment: 0 },
      total: { interested: 0, followUp: 0, payment: 0 },
    },
    ground: {
      today: { interested: 0, followUp: 0, payment: 0 },
      weekly: { interested: 0, followUp: 0, payment: 0 },
      monthly: { interested: 0, followUp: 0, payment: 0 },
      total: { interested: 0, followUp: 0, payment: 0 },
    },
  });
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [filteredClients, setFilteredClients] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clickedButton, setClickedButton] = useState<{
    status: string;
    timeFrame: keyof AchievementData;
    clientType: ClientType;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [timeFrameState, setTimeFrameState] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [invoices, setInvoices] = useState<any[]>([]);

  /**
   * Updated handleButtonClick accepts a clientType parameter.
   * It updates achievement data and fetches the filtered clients from the appropriate endpoint.
   */
  const fetchCombined = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/dashboard/total-leads?search=${searchQuery}&page=${currentPage}&limit=${pageLimit}`);
      setFilteredClients(response.data?.documents);
      setTotalPages(response?.data?.totalPages)
    } catch (err) {
      setError("Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    const fetchInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/invoice?pagination=manual`);
      setInvoices(response.data?.invoices);
    } catch (err) {
      setError("Failed to load invoices.");
    } finally {
      setLoading(false);
    }
    };
    fetchInvoices()
  }, []);

  const handleButtonClick = useCallback(
    async (
      status: string,
      timeFrame: keyof AchievementData,
      openModal = false,
      pageParam: number = 1,
      clientType: ClientType = "database"
    ) => {
      setLoadingClients(true);
      setError(null);
      try {
        const endpoint =
          clientType === "ground"
            ? "/api/leads/student-leads/total"
            : "/api/database/student-database/total";
        const response = await axios.get(
          `${endpoint}?status=${status}&timeframe=${timeFrame}&page=${pageParam}&limit=${pageLimit}`
        );
        const data = response.data?.students;
        setTotalPages(response.data?.totalPages);
        // Update achievement data for the correct client type and timeframe.
        setAchievementData((prev) => ({
          ...prev,
          [clientType]: {
            ...prev[clientType],
            [timeFrame]: {
              ...prev[clientType][timeFrame],
              [status === "INTERESTED" ? "interested" : status === "FOLLOW UP" ? "followUp" : "payment"]:
                response?.data?.totalCount,
            },
          },
        }));
        setFilteredClients(data);
        if (openModal) {
          setClickedButton({ status, timeFrame, clientType });
        }
      } catch (error) {
        console.error(error);
        setError("Failed to load data. Please try again.");
      } finally {
        setLoadingClients(false);
      }
    },
    [pageLimit]
  );

  // On initial load, fetch summary data and initialize achievement data for both client types.
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const response = await axios.get("/api/dashboard/summary");
        setSummary(response.data);

        // Initialize achievements for both Client types.
        await Promise.all(
          timeFrames.flatMap((tf) => [
            handleButtonClick("PAYMENT MODE", tf, false, 1, "database"),
            handleButtonClick("INTERESTED", tf, false, 1, "database"),
            handleButtonClick("FOLLOW UP", tf, false, 1, "database"),
            handleButtonClick("PAYMENT MODE", tf, false, 1, "ground"),
            handleButtonClick("INTERESTED", tf, false, 1, "ground"),
            handleButtonClick("FOLLOW UP", tf, false, 1, "ground"),
          ])
        );
      } catch (err) {
        console.error("Error fetching summary:", err);
        setError("An error occurred while fetching summary data.");
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [handleButtonClick]);

  useEffect(() => {
    if (clickedButton) {
      setIsModalOpen(true);
    }
  }, [clickedButton]);

  useEffect(() => {
    document.body.style.overflow = isModalOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isModalOpen]);

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        console.log("Deleting item:", selectedItem);
        await axios.delete(
          `/api/database/student-database?id=${selectedItem._id}`
        );
        setFilteredClients((prevClients) =>
          prevClients.filter((client) => client._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting client:", error);
        setError("Failed to delete client.");
      }
    }
  };

  const handleView = (item: any) => {
    setSelectedItem(item)
  };
  const handleSearchClick = () => {
    setIsModalOpen(true)
    fetchCombined()
  };

  // When the page changes, re-fetch the modal data with the new page and client type.
      const handlePageChange = (page: number) => {
        if (page !== currentPage && clickedButton) {
            setCurrentPage(page);
            handleButtonClick(
                clickedButton.status,
                clickedButton.timeFrame,
                true,
                page,
                clickedButton.clientType
            );
        }
    };

    const closeModal = () => {
      setIsModalOpen(false);
      setClickedButton(null);
      setSelectedItem(null)
      setPageLimit(10)
    };

    const backModal = () => {
      setSelectedItem(null)
  };

    const renderActions = (item: any) => (
        <>
            {/* Uncomment and implement view action if needed */}
            {/* <button className="h-5 w-5 text-blue-500 hover:text-blue-700 transition" onClick={() => handleView(item)}>
            <FontAwesomeIcon icon={faEye} />
          </button> */}
        </>
    );

    if (loading || loadingClients) {
        return <Loader />;
    }

  const renderSummary = (clientType: ClientType) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {timeFrames.map((tf, index) => (
        <div
          key={index}
          className={`p-5 border rounded-md shadow-md transition-all duration-200 ${tf === "today" ? "bg-emerald-100" : tf === "weekly" ? "bg-sky-100" : tf === "monthly" ? "bg-orange-100" : "bg-purple-100"}`}
        >
          <h2 className="text-md mb-3 border-b pb-2 font-semibold text-gray-800 capitalize">
            {`${tf} Achievement`}
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  handleButtonClick("PAYMENT MODE", tf, true, 1, clientType);
                  setTimeFrameState(tf);
                }}
                className={`px-4 py-2 text-sm font-semibold text-white rounded-full shadow-md transition duration-200 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-deepblue hover:to-blue-900 focus:outline-none`}
              >
                Payment Mode Clients
              </button>
              <div className="text-gray-700 text-sm font-medium">
                {achievementData[clientType][tf].payment}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  handleButtonClick("INTERESTED", tf, true, 1, clientType);
                  setTimeFrameState(tf);
                }}
                className={`px-4 py-2 text-sm font-semibold text-white rounded-full shadow-md transition duration-200 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-deepblue hover:to-blue-900 focus:outline-none`}
              >
                Interested Clients
              </button>
              <div className="text-gray-700 text-sm font-medium">
                {achievementData[clientType][tf].interested}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  handleButtonClick("FOLLOW UP", tf, true, 1, clientType);
                  setTimeFrameState(tf);
                }}
                className={`px-4 py-2 text-sm font-semibold text-white rounded-full shadow-md transition duration-200 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-deepblue hover:to-blue-900 focus:outline-none`}
              >
                Follow-up Clients
              </button>
              <div className="text-gray-700 text-sm font-medium">
                {achievementData[clientType][tf].followUp}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <RouteGuard requiredPermission="dashboard">
      <div className="container max-w-8xl mx-auto my-10">
        <div className="my-6 flex items-center">
          <input
            type="text"
            placeholder="Search all clients by name or mobile or email ..."
            className="border rounded-md px-4 py-2 flex-grow"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            className="ml-4 bg-deepblue text-white px-4 py-2 rounded-md"
            onClick={handleSearchClick}
          >
            Search
          </button>
        </div>
        {/* Database Clients Summary */}
        <h1 className="my-5 text-lg font-bold">Database Clients Summary</h1>
        {renderSummary("database")}

        {/* Ground Clients Summary */}
        <h1 className="my-5 text-lg font-bold">Ground Clients Summary</h1>
        {renderSummary("ground")}

        {/* Current Status Summary */}
        <div className="flex items-center mt-5 text-2xl text-deepblue">
          Current status
        </div>
        <div className="flex flex-col md:flex-row w-full justify-start gap-5 my-5 overflow-x-auto">
          {summary &&
            Object.entries(summary).map(([label, value], index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white px-5 py-2 rounded-xl w-full bg-gradient-to-r from-blue-500 to-deepblue"
              >
                <div className="flex flex-col pr-5">
                  <div className="lg:text-m text-white">
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </div>
                </div>
                <CircularProgressBar
                  size={35}
                  strokeWidth={4}
                  value={value.value}
                  maxValue={value.maxValue}
                />
              </div>
            ))}
        </div>

        {/* Modal for displaying the Clients Table */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-deepblue">
                  Clients Table
                </h2>
                <button
                  onClick={selectedItem ? backModal : closeModal}
                  className="text-bloodred hover:text-red-700 transition"
                >
                  {selectedItem ? "Back" : "Close"}
                </button>
              </div>
              {loadingClients ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                  <div className="bg-transparent p-6 rounded-lg flex flex-col items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
                    <p className="mt-4 text-blue-800 text-lg font-semibold">
                      Loading, please wait...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="h-[400px] overflow-y-auto">
                  {selectedItem ? <View item={selectedItem}
                    //@ts-ignore
                    fields={contactFields}/> :
                    <>
                    <Table
                      data={ filteredClients}
                      //@ts-ignore
                      columns={clickedButton?.clientType === "database" ? columns :columnsGround}
                      actions={renderActions}
                      pagination="manual"
                      itemsPerPage={pageLimit}
                      handleView={handleView}
                    />
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                      onPageLimitChange={(limit) => {
                        setPageLimit(limit);
                        setCurrentPage(1); // Reset to first page when limit changes
                      }}
                      pageLimit={pageLimit}
                    />
                    </>}
                </div>
              )}
              <DeleteModal
                show={showModal}
                onClose={() => setShowModal(false)}
                onDelete={handleDelete}
              />
            </div>
          </div>
        )}
        <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Revenue</h1>
      <PaidAmountChart invoices={invoices} />
    </div>
      </div>
    </RouteGuard>
  );
};

export default Dashboard;