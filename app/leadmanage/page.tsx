"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDatabase,
  faEye,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import Loader from "@/app/components/loader";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import Pagination from "../components/pagination";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import { usePersistentPage } from "../hooks/usePersistentPage";
import { usePersistentView } from "../hooks/usePersistentView";

interface Counts {
  [key: string]: number;
}

interface Option {
  value: string;
  label: string;
}

const statusOptions: string[] = [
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

const options: Option[] = [
  { value: "ALL LEADS", label: "ALL LEADS" },
  { value: "EMPLOYEE LEADS", label: "EMPLOYEE LEADS" },
  { value: "WALKING LEADS", label: "WALKING LEADS" },
];

const categories = ["ASSIGNED", "UNASSIGNED"];
const types = ["GROUND", "WALKING"];

const columnsModal = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "Created at", accessor: "createdAt", type: "dateTime" },
  { header: "Assigned to", accessor: "to.name", type: "text" },
  { header: "Assigned at", accessor: "to.assignedAt", type: "dateTime" },
  { header: "Status", accessor: "status", type: "text" },
];
const detailedColumns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  { header: "State", accessor: "state", type: "text", hideOnMobile: true },
  { header: "Called at", accessor: "calledAt[0]", type: "dateTime" },
  { header: "Status", accessor: "status", type: "text" },
  { header: "Looking for", accessor: "course", type: "text" },
  { header: "Remark", accessor: "remark[0]", type: "text" },
];

const LeadsPageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // Core States
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [counts, setCounts] = useState<Counts | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [employees, setEmployees] = useState<any[]>([]);
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);
  const { activeView, changeView } = usePersistentView("leadView");

  // Filter States
  const [assigned, setAssigned] = useState<string>("");
  const [course, setCourse] = useState<string>("");
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [calledAtDate, setCalledAtDate] = useState<string>("");
  const [selectedLeadCategory, setSelectedLeadCategory] = useState<string>("");

  // useRef for debouncing
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchTotalByStatus = async (page = currentPage, status: string, search: string) => {
    try {
      setLoading(true);
      let url = `/api/leads/student-leads/total?page=${page}&status=${status}&searchTerm=${search}&limit=${pageLimit}&assigned=${assigned}&assignId=${selectedEmployee}&date=${date}&calledAtDate=${calledAtDate}&course=${course}&category=${selectedLeadCategory}`;
      const response: any = await axios.get(url);
      const { students, statusCounts, totalPages, totalCount } = response.data;
      setInterestedFollowClients(students);
      setTotalPages(totalPages);
      const mappedCounts: Counts = Object.entries(statusCounts).reduce(
        (acc, [key, count]) => {
          //@ts-ignore
          acc[key] = count;
          return acc;
        },
        {} as Counts
      );
      mappedCounts["ALL"] = totalCount;
      setCounts(mappedCounts);
    } catch (err) {
      console.error("Error fetching total by status:", err);
      setError("Failed to fetch total by status.");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get(`/api/employees`);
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
    }
  };

  // --- Handlers ---
  const handleNavigation = (tab: string) => {
    if (tab === "EMPLOYEE LEADS") router.push("/leadmanage/employeeLead");
    if (tab === "WALKING LEADS") router.push("/leadmanage/walkingLead");
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current);
    debounceTimeoutRef.current = setTimeout(() => {
      fetchTotalByStatus(1, statusFilter, query);
    }, 500);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/leads/student-leads?id=${selectedItem._id}`);
        setContacts((prev) =>
          prev.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      }
    }
  };

  const handleStatusFilter = (status: string) => {
    if (status === "ALL") {
      setStatusFilter("");
      fetchTotalByStatus(1, "", "");
    } else {
      setStatusFilter(status);
      fetchTotalByStatus(1, status, "");
    }
  };

  const handleSelectAll = (isChecked: boolean) => {
    const allIds = isChecked ? interestedFollowClients.map((item) => item._id) : [];
    setSelectedRows(allIds);
  };

  const handleRowSelect = (isChecked: boolean, rowId: string) => {
    setSelectedRows((prev) =>
      isChecked ? [...prev, rowId] : prev.filter((id) => id !== rowId)
    );
  };

  const handleEmployee = async (empId: string, empName: string) => {
    if (!selectedRows.length) {
      console.warn("No selected rows to assign.");
      return;
    }
    const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    const payload = { to: { id: empId, name: empName, assignedAt: istDate }, ids: selectedRows };
    try {
      const response = await axios.post(`/api/leads/student-leads/assign`, payload);
      if (response.status === 200) {
        fetchTotalByStatus(currentPage, statusFilter, searchQuery);
        setShowEmployeeModal(false);
        setSelectedRows([]);
      } else {
        console.error("Failed to assign employee:", response.statusText);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const handleView = (item: any) => {
    router.push(`/leadmanage/${item?.by?.employeeId}/${item?._id}`);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      {checkButtonVisibility(permissions, "leadmanage", "delete") && (
        <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
      fetchTotalByStatus(page, statusFilter, searchQuery);
    }
  };

  // --- useEffect Hooks ---
  // On mount: fetch employees, leads group and totals
  useEffect(() => {
    fetchEmployees();
  }, []); 
  // When filters change, reset page and fetch totals (using debounce)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchTotalByStatus(currentPage, statusFilter, searchQuery);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, statusFilter, assigned, selectedEmployee, date, selectedLeadCategory, calledAtDate, course, pageLimit, currentPage]);

  if (loading && !searchQuery) return <Loader />;

  return (
    <div className="container">
      {/* Heading */}
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Leads Management</div>
      </div>
      {/* Lead Type Tabs */}
      <div className="flex space-x-4 mt-10 px-4 md:gap-5 items-center">
        {options.map((location) => (
          <div
            key={location.value}
            onClick={() => handleNavigation(location.value)}
            className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
              location.value === "ALL LEADS"
                ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
            }`}
          >
            <div className="flex items-center justify-start gap-2">
              <div className="flex items-center justify-center w-8 h-8 bg-white rounded-full p-1">
                <FontAwesomeIcon icon={faDatabase} className="text-green-800 h-5 w-5" />
              </div>
              <div className="lg:text-sm text-[10px] font-semibold text-center">
                {location.label}
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Status Filter Buttons */}
      <div className="flex space-x-4 overflow-x-auto p-2 mt-5 mx-4">
        {statusOptions.map((status) => {
          let statusColor = "bg-gray-300";
          if (status === "ALL") statusColor = "text-sm bg-yellow-500";
          if (status === "CONVERTED")
            statusColor = "rounded-lg bg-parrotgreen text-deepblue text-sm font-medium hover:bg-green-100 hover:text-white";
          if (status === "PAYMENT MODE")
            statusColor = "rounded-lg bg-green-800 text-green-900 text-sm font-medium hover:bg-green-400 hover:text-white";
          if (status === "INTERESTED")
            statusColor = "rounded-lg bg-green-500 text-green-900 text-sm font-medium hover:bg-green-900 hover:text-white";
          if (status === "NOT INTERESTED")
            statusColor = "rounded-lg bg-red-500 text-red-900 text-sm font-medium hover:bg-red-900 hover:text-white";
          if (status === "DNP")
            statusColor = "rounded-lg bg-orange-600 text-orange-900 text-sm font-medium hover:bg-orange-700 hover:text-white";
          if (status === "FOLLOW UP")
            statusColor = "rounded-lg bg-red-400 text-deepblue text-sm font-medium hover:bg-red-500 hover:text-white";
          if (status === "SWITCH OFF")
            statusColor = "rounded-lg bg-blue-400 text-deepblue text-sm font-medium hover:bg-blue-600 hover:text-white";
          if (status === "CALL DISCONNECTED")
            statusColor = "rounded-lg bg-purple-400 text-purple-700 text-sm font-medium hover:bg-purple-600 hover:text-white";
          if (status === "OTHERS")
            statusColor = "rounded-lg bg-teal-500 text-teal-800 text-sm font-medium hover:bg-teal-700 hover:text-white";
          if (status === "TOTAL CALLS")
            statusColor = "rounded-lg bg-green-800 text-green-200 text-sm font-medium hover:bg-green-700 hover:text-white";
          const countToShow = counts?.[status] || 0;
          return (
            <button
              key={status}
              className={`px-1 py-1 rounded-lg text-white ${statusColor} ${
                statusFilter === status ? "ring-2 ring-offset-1 ring-deepblue" : ""
              }`}
              onClick={() => handleStatusFilter(status)}
            >
              {status} ({countToShow})
            </button>
          );
        })}
      </div>
      {/* Filters */}
      <div className="my-4 flex flex-nowrap items-center gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Name or Mobile or Employee"
          className="border p-1 w-1/6 rounded-lg text-sm"
        />
        <div className="relative w-1/6">
          <select
            className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
            value={assigned || ""}
            onChange={(e) => {setAssigned(e.target.value); changePage(1)}}
          >
            <option value="" label="Assigned/Unassigned" />
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {assigned && (
            <button
              onClick={() => {setAssigned(""); changePage(1)}}
              className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
              type="button"
            >
              ✕
            </button>
          )}
        </div>
        <div className="relative w-1/6">
          <input
            type="date"
            value={date}
            onChange={(e) => {setDate(e.target.value); changePage(1)}}
            className="px-2 py-2 pr-8 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
          {date && (
            <button
              onClick={() => {setDate(""); changePage(1)}}
              className="absolute top-1/2 right-2 transform -translate-y-1/2 text-gray-500 text-lg"
              type="button"
            >
              ×
            </button>
          )}
        </div>
        <div className="relative w-1/6">
          <select
            className={`border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none ${
              selectedEmployee ? "pr-8 appearance-none" : "pr-4"
            } text-sm`}
            value={selectedEmployee || ""}
            onChange={(e) => {setSelectedEmployee(e.target.value); changePage(1)}}
          >
            <option value="" label="Select Employee" />
            {employees?.map((employee) => (
              <option key={employee.value} value={employee.value}>
                {employee.label}
              </option>
            ))}
          </select>
          {selectedEmployee && (
            <button
              onClick={() =>{ setSelectedEmployee(""); changePage(1)}}
              className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
              type="button"
            >
              ✕
            </button>
          )}
        </div>
        <div className="relative w-1/6">
          <select
            className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
            value={course || ""}
            onChange={(e) => {setCourse(e.target.value); changePage(1)}}
          >
            <option value="" label="Looking For" />
            {courses.map((course) => (
              <option key={course.value} value={course.value}>
                {course.value}
              </option>
            ))}
          </select>
          {course && (
            <button
              onClick={() => {setCourse(""); changePage(1)}}
              className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
              type="button"
            >
              ✕
            </button>
          )}
        </div>
        <div className="relative w-1/6">
          <select
            className="border border-gray-300 rounded-lg px-2 py-2 w-full focus:ring focus:ring-deepblue focus:outline-none text-sm"
            value={selectedLeadCategory || ""}
            onChange={(e) => {setSelectedLeadCategory(e.target.value); changePage(1)}}
          >
            <option value="" label="Lead Category" />
            {types.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {selectedLeadCategory && (
            <button
              onClick={() => {setSelectedLeadCategory(""); changePage(1)}}
              className="absolute right-2 top-2 text-gray-500 hover:text-red-500 text-base"
              type="button"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {/* Action Buttons */}
      <div className="flex space-x-4 items-center mb-5">
        <button
          disabled={selectedRows.length <= 0}
          className={`mx-4 py-2 px-4 rounded-lg ${
            selectedRows.length > 0 ? "bg-purple-500 text-white" : "bg-gray-200 text-gray-300"
          }`}
          onClick={openEmployeeSelectModal}
        >
          Assign to Employee
        </button>
        <button
          className="mx-4 py-2 px-4 rounded-lg bg-purple-500 text-white hover:bg-purple-800"
          onClick={() => {
            if (activeView === "leadView") {
              changeView("employeeView");
            } else {
              changeView("leadView");
            }
          }}
        >
          {activeView === "leadView" ? "Employee detailed view" : "Leads view"}
        </button>
        {activeView === "employeeView" && (
          <div className="relative w-1/6">
            <span className="text-sm">Called At Date</span>
            <input
              type="date"
              value={calledAtDate}
              onChange={(e) => {setCalledAtDate(e.target.value); changePage(1)}}
              className="px-2 py-2 pr-8 border rounded-md w-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            {calledAtDate && (
              <button
                onClick={() => {setCalledAtDate(""); changePage(1)}}
                className="absolute top-1/2 right-2 transform -translate-y-1/2 text-gray-500 text-lg"
                type="button"
              >
                ×
              </button>
            )}
          </div>
        )}
      </div>
      {/* Table & Pagination */}
      <div className="my-5">
        <Table
          data={interestedFollowClients}
          //@ts-ignore
          columns={activeView ==="employeeView" ? detailedColumns : columnsModal}
          actions={renderActions}
          handleView={handleView}
          pagination="manual"
          itemsPerPage={pageLimit}
          checkboxEnabled={true}
          db={currentPage - 1}
          //@ts-ignore
          handleSelectAll={handleSelectAll} handleRowSelect={handleRowSelect} selectedRows={selectedRows}
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageLimitChange={(limit: number) => {
            setPageLimit(limit);
            changePage(1);
          }}
          pageLimit={pageLimit}
        />
      </div>
      <DeleteModal show={showModal} onClose={() => setShowModal(false)} onDelete={handleDelete} />
      <EmployeeListModal
        show={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        handleEmployee={handleEmployee}
      />
    </div>
  );
};
const LeadsPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LeadsPageContent />
    </Suspense>
  );
};
export default LeadsPage;
