"use client";
import { Suspense, useEffect, useState, useCallback } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import Table from "../../../components/table";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPhone,
  faTrashCan,
  faDownload,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../../components/deletemodel";
import CallModal from "@/app/components/callModal";
import DbStatusModal from "@/app/components/dbStatusModal";
import CourseModal from "@/app/components/courseModal";
import RemarkModal from "@/app/components/remarkModal";
import TransferModal from "@/app/components/transferModal";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import { usePermissions } from "@/app/contexts/permissionContext";
import Pagination from "@/app/components/pagination";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";
import apiClient from "@/app/utils/apiClient";
import { usePersistentView } from "@/app/hooks/usePersistentView";
import usePersistentState from "@/app/hooks/usePersistentState";
import SearchableSelect from "@/app/components/searchableSelect";
import EmployeeListModal from "@/app/components/employeeModal";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  { header: "State", accessor: "state", type: "text", hideOnMobile: true },
  { header: "Assigned to", accessor: "employee.name", type: "text" },
  { header: "Assigned at", accessor: "employee.assignedAt", type: "dateTime" },
  {
    header: "Called at",
    accessor: "calledAt[0]",
    type: "dateTime",
  },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Transfer to", accessor: "transferTo.name", type: "transfer" },
  { header: "Remark", accessor: "remark", type: "remark" },
];
const statusOptions = [
  "ALL",
  "CONVERTED",
  "PAYMENT MODE",
  "INTERESTED",
  "NOT INTERESTED",
  "DNP",
  "FOLLOW UP",
  "SWITCH OFF",
  "CALL DISCONNECTED",
  "OTHERS",
  "TOTAL CALLS"
];
const categories = ["ASSIGNED", "UNASSIGNED"];
const types = ["GROUND", "WALKING"];
const courses = [
  { label: "BACHELORS", value: "BACHELORS" },
  { label: "MASTERS", value: "MASTERS" },
  { label: "MBA", value: "MBA" },
  { label: "MBBS", value: "MBBS" },
  { label: "MEDICAL", value: "MEDICAL" },
  { label: "SPOKEN ENGLISH", value: "SPOKEN ENGLISH" },
  { label: "IELTS COURSE", value: "IELTS COURSE" },
  { label: "TESTAS COURSE", value: "TESTAS COURSE" },
  { label: "GERMAN LANGUAGE COURSE", value: "GERMAN LANGUAGE COURSE" },
  { label: "WORKING VISA", value: "WORKING VISA" },
  { label: "OTHERS", value: "OTHERS" },
];
const DatabasePageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const id = searchParams.get("id");
  const { employeeId, employeeName } = useEmployeeContext();

  const [contacts, setContacts] = useState<any[]>([]);
  const [database, setDatabase] = useState<any>([]);
  const [filteredContacts, setFilteredContacts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState<boolean>(false);  // Main loading state
  const [searchLoading, setSearchLoading] = useState<boolean>(false); // Loading state for search
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [showTransferModal, setShowTransferModal] = useState<boolean>(false);
  const [totalStatus, setTotalStatus] = useState(1);
  const [totalCount, setTotalCount] = useState(1);
  const [totalAllCount, setTotalAllCount] = useState(1);
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);

  // Filter States
  const [assigned, setAssigned] = useState("");  // Use useState instead of usePersistentState
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("shared-filter-employee", null);
  const [date, setDate] = usePersistentState("shared-filter-date", "");
  const [employees, setEmployees] = useState<any[]>([]);

  const fetchStudentDatabasebyDatabaseId = async (page = currentPage, status = "ALL", searchTerm = "", assignedFilter = "", selectedEmployeeFilter: any = null, dateFilter = "") => {
    setSearchLoading(true); // Start loading for search

    try {
      let url = `/api/database/student-database?databaseId=${id}&page=${page}&limit=${pageLimit}&status=${status}&searchTerm=${searchTerm}`;

      if (assignedFilter) {
        url += `&assigned=${assignedFilter}`;
      }

      if (selectedEmployeeFilter) {
        url += `&employeeId=${selectedEmployeeFilter?.value}`;
      }

      if (dateFilter) {
        url += `&date=${dateFilter}`;
      }

      const response = await apiClient.get(url);

      setTotalStatus(response?.data?.totalStatusCount);
      setTotalAllCount(response?.data?.totalCount);
      setTotalCount(response?.data?.totalCount);
      setContacts(response?.data?.students);
      setFilteredContacts(response?.data?.students);
      setTotalPages(response?.data?.totalPages);
    } catch (err) {
      setError("Failed to load student database.");
    } finally {
      setSearchLoading(false); // Stop loading for search
    }
  };

  const fetchDatabase = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/api/database?id=${id}`);
      setDatabase(response?.data);
      console.log("database", response?.data);
    } catch (err) {
      setError("Failed to load student database.");
    } finally {
      setLoading(false);
    }
  };

  // Debounce the handleSearch function
  const debouncedHandleSearch = useCallback(
    (query: string) => {
      fetchStudentDatabasebyDatabaseId(1, statusFilter, query, assigned, selectedEmployee, date);
    },
    [statusFilter, assigned, selectedEmployee, date]
  );

  // Function to handle search input changes
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    debouncedHandleSearch(query);  // Call the debounced function
  };

  // This useEffect is crucial: it ensures the data is fetched when the component mounts
  // with the initial filter values from persistent storage.
  useEffect(() => {
    if (id) {
      fetchDatabase();
      fetchStudentDatabasebyDatabaseId(
        currentPage,
        statusFilter,
        searchQuery,
        assigned,
        selectedEmployee,
        date
      );
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date);
    }, 500);
    return () => clearTimeout(timer);
  }, [pageLimit, currentPage, assigned, selectedEmployee, date, statusFilter, searchQuery]);

  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/api/employees`);
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Unexpected API response format");
      }
      const employeesData = response.data
        .map((employee: any) =>
          employee.basicField?.email && employee._id
            ? { label: employee.basicField.email, value: employee._id }
            : null
        )
        .filter(Boolean);
      setEmployees(employeesData);
    } catch (error: any) {
      console.error("Error fetching employees:", error.message);
      setError(error.message || "Failed to fetch employee list.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchEmployees();
  }, []);

  // useEffect(() => {
  //   fetchStudentDatabasebyDatabaseId(1,"TOTAL CALLS");
  // }, []);
  // useEffect(() => {
  //   fetchStudentDatabasebyDatabaseId(1,"TOTAL CALLS", searchQuery);
  // }, [searchQuery]);
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await apiClient.delete(
          `/api/database/student-database?id=${selectedItem._id}`
        );
        setContacts((prevContacts) =>
          prevContacts.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date);

      }
    }
  };
  const handleCalling = async () => {
    if (selectedItem) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      // Ensure calledAt is an array and add the new timestamp (as a string)
      const updatedCalledAt = Array.isArray(selectedItem.calledAt)
        ? [istDate.toISOString(), ...selectedItem.calledAt]
        : [istDate.toISOString()];
      const payload = {
        ...selectedItem,
        calledAt: updatedCalledAt,
      };
      try {
        const response = await apiClient.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        const phoneNumber = selectedItem.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date);
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        status: status,
        statusUpdatedAt: createdAt,
      };
      try {
        const response = await apiClient.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date); // Fetch data for previous page
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleTransfer = async (transferTo: any) => {
    if (selectedItem && employeeId) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const transferAt = new Date(now.getTime() + istOffset);

      const payload = {
        ...selectedItem,
        transferAt,
        transferTo,
        transferFrom: {
          id: employeeId,
          //@ts-ignore
          name: employeeName
        }
      };
      try {
        const response = await apiClient.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date); // Fetch data for previous page
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating transfer:", error);
      }
    }
  };
  const handleCourse = async (course: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, course: course };
      try {
        const response = await apiClient.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date); // Fetch data for previous page
          setShowCourseModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string[], remarkUpdatedAt?: string[]) => {
    if (selectedItem) {
      const payload = {
        ...selectedItem,
        remark: remark,
        remarkUpdatedAt: remarkUpdatedAt
      };
      try {
        const response = await apiClient.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date); // Fetch data for previous page
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    changePage(1)
    fetchStudentDatabasebyDatabaseId(1, status, searchQuery, assigned, selectedEmployee, date)
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const openStatusModal = (item: any) => {
    setSelectedItem(item);
    setShowStatusModal(true);
  };
  const openCourseModal = (item: any) => {
    setSelectedItem(item);
    setShowCourseModal(true);
  };
  const openRemarkModal = (item: any) => {
    setSelectedItem(item);
    setShowRemarkModal(true);
  };
  const openTransferModal = (item: any) => {
    setSelectedItem(item);
    setShowTransferModal(true);
  };
  const openCallModal = (item: any) => {
    setSelectedItem(item);
    setShowCallModal(true);
  };
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/leadSystem/database/${id}/${item._id}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check if the file is a CSV or Excel file
      if (file.name.endsWith(".csv")) {
        Papa.parse(file, {
          header: true,
          complete: (results: any) => {
            const importedData = results.data.map((row: any) => {
              // Get the headers from the CSV file (from the first row)
              const headers = results.meta.fields;
              const rowWithEmptyValues: any = {};

              // For each header, ensure the value is set, even if missing
              headers.forEach((header: string) => {
                rowWithEmptyValues[header] = row[header] || ""; // Replace missing data with ""
              });

              return rowWithEmptyValues;
            });

            importContacts(importedData);
          },
          error: (error: any) => {
            console.error("Error parsing CSV file:", error);
          },
        });
      } else if (file.name.endsWith(".xlsx")) {
        const reader = new FileReader();
        reader.onload = (event: any) => {
          const data = event.target.result;
          const workbook = XLSX.read(data, { type: "binary" });

          // Assuming you want to parse the first sheet
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const sheetData = XLSX.utils.sheet_to_json(sheet, { header: 1 }); // Load as array of arrays

          // Get headers (first row of the Excel sheet)
          const headers: any = sheetData[0];
          //@ts-ignore
          const processedData = sheetData.slice(1).map((row: any[]) => {
            const rowWithEmptyValues: any = {};

            headers.forEach((header: any, index: any) => {
              // Map the value from the row to the header, if the value is missing, set it to ""
              rowWithEmptyValues[header] = row[index] !== undefined ? row[index] : "";
            });

            return rowWithEmptyValues;
          });

          importContacts(processedData);
        };
        reader.readAsBinaryString(file);
      }

    }
  };
  const importContacts = async (data: any[]) => {
    try {
      // Add employee: database.employee to each object
      const updatedData = data.map((contact: any) => ({
        ...contact,
      }));

      console.log("Updated Data with Employee:", updatedData);

      // Send the updated data array in the request
      await apiClient.post(`/api/database/student-database/shared-import?id=${id}`, updatedData);

      fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date); // Fetch data for the current page
    } catch (error) {
      console.error("Error importing contacts:", error);
      alert("Missing required headers: name, email, phoneNumber, state");
    }
  };
  const handleDownload = async () => {
    const url = "https://europassimmigration.s3.us-east-1.amazonaws.com/excelSheet/example.xlsx"; // Static URL
    const label = "downloaded-file"; // Static label
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = label;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading the file", error);
    }
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      //@ts-ignore
      fetchStudentDatabasebyDatabaseId(page, statusFilter, searchQuery, assigned, selectedEmployee, date);
    }
  };
  const handleEmployee = async (empId: string, empName: string) => {
    if (!selectedRows.length) {
      console.warn("No selected rows to assign.");
      return;
    }
    const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const payload = { employee: { id: empId, name: empName, assignedAt: istDate, permissions: ["edit", "delete"] }, ids: selectedRows };
    try {
      const response = await apiClient.post(`/api/database/student-database/assign`, payload);
      if (response.status === 200) {
        fetchStudentDatabasebyDatabaseId(currentPage, statusFilter, searchQuery, assigned, selectedEmployee, date);
        setShowEmployeeModal(false);
        setSelectedRows([]);
      } else {
        console.error("Failed to assign employee:", response.statusText);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };
  const handleSelectAll = (isChecked: boolean) => {
    const allIds = isChecked ? filteredContacts.map((item) => item._id) : [];
    setSelectedRows(allIds);
  };
  const handleRowSelect = (isChecked: boolean, rowId: string) => {
    setSelectedRows((prev) =>
      isChecked ? [...prev, rowId] : prev.filter((id) => id !== rowId)
    );
  };
  if (loading && !searchQuery) {
    return <Loader/>;
  }
  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue cursor-pointer mx-2"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">{database?.name}</div>
        <div className="flex w-full justify-end pr-2 sm:pr-4 gap-2 sm:gap-3">

          {/* Import Button */}
          <label className="relative cursor-pointer bg-gradient-to-r from-blue-900 to-deepblue
hover:from-green-900 hover:to-parrotgreen text-white rounded-lg
text-xs sm:text-sm md:text-base px-3 py-1 sm:px-4 sm:py-2 md:px-6 md:py-2.5 transition">
            + Import
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {/* Sample Sheet Download Button */}
          <button
            className="flex items-center bg-gradient-to-r from-blue-900 to-deepblue
hover:from-green-900 hover:to-parrotgreen text-white rounded-lg
text-xs sm:text-sm md:text-base px-3 py-1 sm:px-4 sm:py-2 md:px-6 md:py-2.5
transition"
            onClick={handleDownload}
          >
            <FontAwesomeIcon icon={faDownload} className="text-sm sm:text-base md:text-lg pr-1" />
            Sample Sheet
          </button>

        </div>
      </div>
      <div className="my-4 flex gap-1">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>
      {/* Status Filter */}
      <div className="flex space-x-2 overflow-x-auto p-1 mt-2 mx-2">
        {statusOptions.map((status) => {
          // Determine the color for each status
          let statusColor = "bg-gray-300"; // Default color
          if (status === "ALL") statusColor = "text-sm bg-yellow-500";
          if (status === "CONVERTED")
            statusColor =
              "rounded-lg bg-parrotgreen text-deepblue text-sm font-medium hover:bg-green-100 hover:text-white";
          if (status === "PAYMENT MODE")
            statusColor =
              "rounded-lg bg-green-800 text-green-900 text-sm font-medium hover:bg-green-400 hover:text-white";
          if (status === "INTERESTED")
            statusColor =
              "rounded-lg bg-green-500 text-green-900 text-sm font-medium hover:bg-green-900 hover:text-white";
          if (status === "NOT INTERESTED")
            statusColor =
              "rounded-lg bg-red-500 text-red-900 text-sm font-medium hover:bg-red-900 hover:text-white";
          if (status === "DNP")
            statusColor =
              "rounded-lg bg-orange-600 text-orange-900 text-sm font-medium hover:bg-orange-700 hover:text-white";
          if (status === "FOLLOW UP")
            statusColor =
              "rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white";
          if (status === "SWITCH OFF")
            statusColor =
              "rounded-lg bg-blue-400 text-deepblue text-sm font-medium hover:bg-blue-600 hover:text-white";
          if (status === "CALL DISCONNECTED")
            statusColor =
              "rounded-lg bg-purple-400 text-purple-700 text-sm font-medium hover:bg-purple-600 hover:text-white";
          if (status === "OTHERS")
            statusColor =
              "rounded-lg bg-teal-500 text-teal-800 text-sm font-medium hover:bg-teal-700 hover:text-white";
          if (status === "TOTAL CALLS")
            statusColor =
              "rounded-lg bg-green-900 text-white text-sm font-medium hover:bg-green-800 hover:text-white";
          //@ts-ignore
          const statusCount = totalStatus?.[status] || 0; // Default to 0 if no count found
          let countToShow = 0;
          // Determine which count to display based on the status
          if (status === "ALL") {
            countToShow = totalAllCount;
          } else {
            countToShow = statusCount;
          }
          return (
            <button
              key={status}
              className={`px-1 py-1 rounded-lg text-white ${statusColor} ${statusFilter === status ? "ring-2 ring-offset-1 ring-deepblue" : ""
                }`}
              onClick={() => handleStatusFilter(status)}
            >
              {status} ({countToShow})
            </button>
          );
        })}
      </div>
      {/* Filters */}
      <div className="mx-2 my-3 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-4">
        {/* Search Input */}
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search..."
          className="border px-2 py-1 w-full md:w-1/6 rounded-md text-xs md:text-sm"
        />
        {/* Assigned Filter */}
        <div className="relative w-full md:w-1/6">
          <select
            className="border rounded-md px-2 py-1 w-full text-xs md:text-sm"
            value={assigned || ""}
            onChange={(e) => { setAssigned(e.target.value); changePage(1); }}
          >
            <option value="">Assigned/Unassigned</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          {assigned && (
            <button
              onClick={() => { setAssigned(""); changePage(1); }}
              className="absolute right-8 top-1 text-gray-400 hover:text-red-500 text-sm"
            >
              ✕
            </button>
          )}
        </div>

        {/* Date Filter */}
        <div className="relative w-full md:w-1/6">
          <input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); changePage(1); }}
            className="px-2 py-1 border rounded-md w-full text-xs md:text-sm"
          />
          {date && (
            <button
              onClick={() => { setDate(""); changePage(1); }}
              className="absolute right-8 top-2 text-gray-400 hover:text-red-500 text-sm"
            >
              ✕
            </button>
          )}
        </div>
        {/* Employee Selection */}
        <div className="relative w-full md:w-1/6">
          <SearchableSelect
            options={employees}
            //@ts-ignore
            value={selectedEmployee} onChange={setSelectedEmployee}
            placeholder="Select Employee"
          />
          {selectedEmployee && (
            <button
              className="absolute right-1 top-3 text-gray-500 hover:text-red-500 text-xs"
              //@ts-ignore
              onClick={() => setSelectedEmployee(null)}
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 md:gap-4 items-center mb-5 mx-2">
        <button
          disabled={selectedRows.length <= 0}
          className={`px-4 py-2 rounded-lg text-sm ${selectedRows.length > 0 ? "bg-purple-500 text-white" : "bg-gray-200 text-gray-500"
            }`}
          onClick={openEmployeeSelectModal}
        >
          Assign to Employee
        </button>
      </div>
      {loading ? (
        <Loader />
      ) : (
        <div className="my-10 mx-2">
          <Table
            data={filteredContacts}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            onStatusChangeClick={openStatusModal}
            onCourseChangeClick={openCourseModal}
            onRemarkChangeClick={openRemarkModal}
            onEmployeeSelect={openTransferModal}
            //@ts-ignore
            db={currentPage - 1}
            // handleView={handleView}
            pagination="manual"
            itemsPerPage={pageLimit}
            checkboxEnabled={true}
            //@ts-ignore
            handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageLimitChange={(limit) => {
              setPageLimit(limit);
              changePage(1); // Reset to first page when limit changes
            }}
            pageLimit={pageLimit}
          />
        </div>
      )}

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
      <CourseModal
        show={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        //@ts-ignore
        onCourseChange={handleCourse}
      />
      <DbStatusModal
        show={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        //@ts-ignore
        onStatusChange={handleStatus}
      />
      <TransferModal
        show={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        //@ts-ignore
        onTransferClient={handleTransfer}
      />
      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
        initialDates={selectedItem?.remarkUpdatedAt}
        initialValues={selectedItem?.remark}
      />
      <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
      />
      <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        handleEmployee={handleEmployee}
      />
    </div>
  );
};
const DatabasePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DatabasePageContent />
    </Suspense>
  );
};
export default DatabasePage;