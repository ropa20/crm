"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import RouteGuard from "../components/routegaurd";
import Table from "../components/table";
import CircularProgressBar from "../components/circularProgressBar";
import DeleteModal from "../components/deletemodel";
import Loader from "../components/loader";
import ECommerce from "../components/Dashboard/E-commerce";
import { usePermissions } from "../contexts/permissionContext";
import Pagination from "../components/pagination";

const Dashboard = () => {
    const router = useRouter();
    const { permissions } = usePermissions();

    // Define a strict type for achievementData
    type AchievementData = {
        [key in "today" | "weekly" | "monthly" | "total"]: {
            interested: number;
            followUp: number;
        };
    };

    const timeFrames = ["today", "weekly", "monthly", "total"] as const;

    // States
    const [loading, setLoading] = useState(false);
    const [loadingClients, setLoadingClients] = useState(false);
    const [achievementData, setAchievementData] = useState<AchievementData>({
        today: { interested: 0, followUp: 0 },
        weekly: { interested: 0, followUp: 0 },
        monthly: { interested: 0, followUp: 0 },
        total: { interested: 0, followUp: 0 },
    });
    const [summary, setSummary] = useState<any | null>(null);
    const [filteredClients, setFilteredClients] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [clickedButton, setClickedButton] = useState<{ status: string; timeFrame: keyof AchievementData } | null>(
        null
    );
    const [error, setError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [timeFrame, setTimeFrame] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageLimit, setPageLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const columns = [
        { header: "Name", accessor: "name", type: "text" },
        { header: "Mobile", accessor: "phoneNumber", type: "text" },
        { header: "Employee", accessor: "employee.name", type: "text" },
        { header: "Called at", accessor: "calledAt", type: "dateTime" },
        { header: "Status", accessor: "status", type: "status" },
        { header: "Looking for", accessor: "course", type: "course" },
        { header: "Remark", accessor: "remark", type: "remark" },
    ];

    // Fetch data dynamically
    const handleButtonClick = useCallback(
        async (status: string, timeFrame: keyof AchievementData, openModal = false) => {
            setLoadingClients(true);
            setError(null);

            try {
                const response = await axios.get(`/api/database/student-database/total?status=${status}&timeframe=${timeFrame}`);
                let data = response.data?.students;
                const today = new Date();
                const todayDate = today.toISOString().split("T")[0];
                setTotalPages(response.data?.totalPages)


                setAchievementData((prev) => ({
                    ...prev,
                    [timeFrame]: {
                        ...prev[timeFrame],
                        [status === "INTERESTED" ? "interested" : "followUp"]: response?.data?.totalCount,
                    },
                }));
                setFilteredClients(data);
                if (openModal) setClickedButton({ status, timeFrame });
            } catch (error) {
                console.error(error);
                setError("Failed to load data. Please try again.");
            } finally {
                setLoadingClients(false);
            }
        },
        []
    );

    useEffect(() => {
        let isMounted = true;
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const response = await axios.get("/api/dashboard/summary");
                setSummary(response.data);

                // Initialize achievements data
                for (const timeFrame of timeFrames) {
                    await handleButtonClick("INTERESTED", timeFrame);
                    await handleButtonClick("FOLLOW UP", timeFrame);
                }
            } catch (err) {
                console.error("Error fetching summary:", err);
                setError("An error occurred while fetching summary data.");
            } finally {
                setLoading(false);
            }
        };

  fetchInitialData();

  // Cleanup function to set isMounted to false when component unmounts
  return () => {
      isMounted = false;
  };
}, []);

    useEffect(() => {
        if (clickedButton) {
            setIsModalOpen(true);
        }
    }, [clickedButton]);


    useEffect(() => {
        if (isModalOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }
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
                setShowModal(false); // Close the modal
            } catch (error) {
                console.error("Error deleting client:", error);
                setError("Failed to delete client.");
            }
        }
    };
    const handleView = (item: any) => {
      
    };
    const handlePageChange = (page: number) => {
        if (page !== currentPage) {
          setCurrentPage(page);
          //@ts-ignore
          fetchTaskManage(page, searchQuery, selectedEmployee);
        }
      }; 
    const closeModal = () => {
        setIsModalOpen(false);
        setClickedButton(null);
    };
    const renderActions = (item: any) => (
        <>
            {/*  <button
                className="h-5 w-5 text-blue-500 hover:text-blue-700 transition"
                onClick={() => handleView(item)}
            >
              <FontAwesomeIcon icon={faEye} />
            </button> */}
        </>
    );
    if (loading || loadingClients) {
        return <Loader />;
    }

    return (
      <RouteGuard requiredPermission="dashboard">
       <div className="container max-w-8xl mx-auto my-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {timeFrames.map((timeFrame, index) => (
                  <div
                      key={index}
                      className={`p-6 border rounded-lg shadow-lg ${
                          timeFrame === "weekly"
                              ? " bg-gradient-to-r from-green-900 to-parrotgreen"
                              : timeFrame === "total"
                              ? " bg-gradient-to-r from-green-900 to-parrotgreen"
                              : "bg-gradient-to-r from-blue-900 to-deepblue"
                      }`}
                  >
                      <h2 className="text-lg mb-4 border-b pb-2 text-white">{`${timeFrame
                          .charAt(0)
                          .toUpperCase() + timeFrame.slice(1)} Achievement`}</h2>
                      <div className="space-y-2">
                          <div className="flex justify-between">
                              <button
                                  onClick={() => {
                                      handleButtonClick("INTERESTED", timeFrame, true);
                                      setTimeFrame(timeFrame)
                                  }}
                                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-blue-700 rounded-full shadow-md hover:from-blue-600 hover:to-blue-800 focus:outline-none"
                              >
                                  Interested Clients
                              </button>
                              <div className="text-white">{achievementData[timeFrame].interested}</div>
                          </div>
                          <div className="flex justify-between">
                              <button
                                  onClick={() => {
                                      handleButtonClick("FOLLOW UP", timeFrame, true);
                                      setTimeFrame(timeFrame)
                                  }}
                                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-green-700 rounded-full shadow-md hover:from-green-600 hover:to-green-800 focus:outline-none"
                              >
                                  Follow-up Clients
                              </button>
                              <div className="text-white">{achievementData[timeFrame].followUp}</div>
                          </div>
                      </div>
                  </div>
              ))}
              </div>
          <div className="flex items-center mt-5 text-2xl text-deepblue">
              Current status
          </div>
          <div className="flex flex-col md:flex-row w-full justify-start gap-5 my-5">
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
                              //@ts-ignore
                              percentage={value?.toString()}
                          />
                      </div>
                  ))}
          </div>
  
          {isModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                  <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
                      <div className="flex justify-between items-center mb-6">
                          <h2 className="text-2xl font-bold text-deepblue">Clients Table</h2>
                          <button
                              onClick={closeModal}
                              className="text-bloodred hover:text-red-700 transition"
                          >
                              Close
                          </button>
                      </div>
                      {loadingClients ? (
                          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                              <div className="bg-transparent p-6 rounded-lg flex flex-col items-center">
                                  <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
                                  <p className="mt-4 text-blue-800 text-lg font-semibold">Loading, please wait...</p>
                              </div>
                          </div>
                      ) : (
                          <div className="h-[400px] overflow-y-auto">
                              <Table
                                  data={filteredClients}
                                  //@ts-ignore
                                  columns={columns}
                                  actions={renderActions}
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
        <ECommerce />
  </div>
      
  </RouteGuard>
  
    );
};

export default Dashboard;
