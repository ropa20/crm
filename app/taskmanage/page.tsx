"use client";
import { Suspense, use, useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit, faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";
import EmployeeListModal from "../components/employeeModal";
import Loader from "../components/loader";
import TaskModal from "../components/createTaskModal";
import RemarkModal from "../components/remarkModal";
import { useEmployeeContext } from "../contexts/employeeContext";
import Pagination from "../components/pagination";
import { usePersistentPage } from "../hooks/usePersistentPage";

const statuses = [
  "DONE",
  "PENDING",
  "PROGRESS"
];

interface TaskManageItem {
  _id: string;
  name: string;
  desc: string;
  priority: string;
  createdAt: string;
  status: string;
  employee?: {
    id: string;
    name?: string;
  };
  remark: any;
  remarkUpdatedAt?: any;
}

const TaskManagePageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();
  const { role, resetPermissions, fetchPermissions, email } = usePermissions();

  // State Variables
  const [taskManage, setTaskManage] = useState<TaskManageItem[]>([]);
  const [taskManageName, setTaskManageName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTaskManageModal, setShowTaskManageModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);
  const [selectedEmployee, setSelectedEmployee] = useState()
  const [searchQuery, setSearchQuery] = useState("");
  
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTaskManage(currentPage, searchQuery, selectedEmployee);
    }, 1000);
    return () => clearTimeout(timer);
  }, [currentPage, pageLimit, selectedEmployee, searchQuery, selectedStatus]);  

  useEffect(() => {
    fetchEmployees()
  },[])
  const fetchEmployees = async () => {
    setLoading(true); // Start loading state
    try {
      // Fetch employees from the API
      const response = await axios.get(`/api/employees`);
  
      // Validate the response data structure
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Unexpected API response format");
      }
  
      // Map employee data into label-value pairs for the dropdown
      const employeesData = response.data.map((employee: any) => {
        if (!employee.basicField?.email || !employee._id) {
          console.warn("Skipping employee with missing data:", employee);
          return null;
        }
        return {
          label: employee.basicField.email,
          value: employee._id,
        };
      }).filter(Boolean); // Remove null entries
  
      setEmployees(employeesData); // Update state with processed employees
      console.log(employeesData);
      
    } catch (error: any) {
      console.error("Error fetching employees:", error.message);
      setError(error.message || "Failed to fetch employee list.");
    } finally {
      setLoading(false); // End loading state
    }
  };
  
  const columns = [
    { header: "Task Name", accessor: "name", type: "text" },
    { header: "Assigned by", accessor: "by.employeeName", type: "text" },
    { header: "Assigned at", accessor: "employee.assignedAt", type: "dateTime" },
    { header: "Assigned to", accessor: "employee.name", type: "employee" },
    { header: "Status", accessor: "status", type: "priority" },
    { header: "Priority", accessor: "priority", type: "priority" },
    { header: "Remark", accessor: "remark", type: "remark" },
  ];
  // Fetch taskManage
  const fetchTaskManage = async (page=currentPage, search = "", empId="") => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/tasks?search=${search}&employeeId=${empId}&page=${page}&limit=${pageLimit}&status=${selectedStatus}`);
      setTaskManage(response.data?.tasks);
      setTotalPages(response.data?.totalPages)
    } catch (err) {
      setError("Failed to load taskManage.");
    } finally {
      setLoading(false);
    }
  };
  // Fetch taskManage by id
  const fetchTaskManageId = async (id:any) => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(`/api/tasks?id=${id}`);
        setTaskManageName(response.data);
      } catch (err) {
        setError("Failed to load taskManage.");
      } finally {
        setLoading(false);
      }
  };
  // Assign employee to a taskManage item
  const handleEmployee = async (id: string, name: string ) => {
    console.log(role, email, employeeEmail,employeeId)
    let payload
    if (selectedItem) {
      delete selectedItem.seen;
      console.log(selectedItem)
      
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
      const istDate = new Date(now.getTime() + istOffset);
          payload = {
          ...selectedItem,
          employee: { id, name, assignedAt: istDate},
          by: {employeeName: employeeName, employeeId: employeeId, employeeEmail :employeeEmail},
          seen : false
        };
      try {
        const response = await axios.put(`/api/tasks?id=${selectedItem._id}`, payload);
        if (response.status === 200) {
          fetchTaskManage();
          setShowEmployeeModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      setLoading(true)
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const remarkUpdatedAt = Array.isArray(selectedItem.remarkUpdatedAt)
        ? [istDate.toISOString(),...selectedItem.remarkUpdatedAt]
        : [istDate.toISOString()];

      const updatedRemark = Array.isArray(selectedItem.remark)
        ? [remark,...selectedItem.remark]
        : [remark];
        
      const payload = {
        ...selectedItem,
        remark: updatedRemark,
        remarkUpdatedAt: remarkUpdatedAt
      };
      try {
        const response = await axios.put(
          `/api/tasks?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
            fetchTaskManage();
            setShowRemarkModal(false);
            setLoading(false)
        }
      } catch (error) {
        console.error("Error updating status:", error);
        setLoading(false)
      }
    }
  };
 // Handle actions
  const handleView = (item: any) => router.push(`/taskmanage/${item._id}`);
  const handleEdit = (item: any) => {fetchTaskManageId(item._id)};
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/tasks?id=${selectedItem._id}`);
        setTaskManage((prev) => prev.filter((db) => db._id !== selectedItem._id));
        setShowDeleteModal(false);
        fetchTaskManage();
      } catch (error) {
        console.error("Error deleting taskManage:", error);
        setError("Failed to delete taskManage.");
      }
    }
  };
  const handleAddTaskManage = async (name: string, desc: string, priority: string) => {
    try {
        setLoading(true)
      //@ts-ignore
      if (taskManageName?._id) {
        // Update existing taskManage
        //@ts-ignore
        await axios.put(`/api/tasks?id=${taskManageName?._id}`, { name, desc, priority });
      } else {
        // Create new taskManage
        await axios.post("/api/tasks", {  name, desc, priority, status:"PENDING" });
      }
  
      // Refresh the taskManage list after the operation
      fetchTaskManage();
      setShowTaskManageModal(false);
      setLoading(false)
    } catch (error) {
      console.error("Error saving taskManage:", error);
      //@ts-ignore
      setError(`Failed to ${taskManageName?._id ? "update" : "add"} taskManage.`);
      setLoading(false)
    }
  };
  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page); // Update page state
    }
  };
   
  // Search debounce
  const handleSearch = (query: string) => {    
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
    }, 500);
    setDebounceTimeout(timeoutId);
    //@ts-ignore
    fetchTaskManage(1, query, selectedEmployee)
  };
  // Modal and button helpers
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };
  const openEmployeeSelectModal = (item: any) => {
    setSelectedItem(item);
    setShowEmployeeModal(true);
  };
  const openRemarkModal = (item: any) => {
    setSelectedItem(item);
    setShowRemarkModal(true);
  };

  // Conditional rendering
  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="taskmanage">
      <div className="container">
        {/* Header Section */}
        <div className="flex items-center justify-between px-4 mt-10">
          <h1 className="md:text-3xl text-lg text-deepblue">Task Manager</h1>
          {checkButtonVisibility(permissions, "taskmanage", "add") && (
            <button
              className="bg-gradient-to-r from-blue-900 to-deepblue hover:from-green-900 hover:to-parrotgreen ml-4 text-white px-6 py-2 rounded-lg"
              onClick={() => setShowTaskManageModal(true)}
            >
              + Add Task
            </button>
          )}
        </div>
        <div className="my-4 flex gap-1 mx-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)} 
          placeholder="Search by task name, employee name and email"
          className="border p-2 w-full lg:w-1/2 rounded-lg"
        />
        </div>
        {/* Filters */}
        <div className="flex mx-4 my-4 gap-2 flex-wrap">
          <div className="flex flex-col mb-4 relative w-48">
            <select
              className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedEmployee ? 'pr-8 appearance-none' : 'pr-4'}`}
              value={selectedEmployee || ""}
              onChange={(e: any) => setSelectedEmployee(e.target.value)}
            >
              <option value="" label="Select Employee" />
              {employees.map((employee) => (
                <option key={employee.value} value={employee.value}>
                  {employee.label}
                </option>
              ))}
            </select>
            {selectedEmployee && (
              <button
                className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
                //@ts-ignore
                onClick={() => setSelectedEmployee("")}
              >
                ✕
              </button>
            )}
          </div>
          <div className="flex flex-col mb-4 relative w-48">
          <select
            className={`border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring focus:ring-deepblue focus:outline-none ${selectedStatus ? 'pr-8 appearance-none' : 'pr-4'}`}
            value={selectedStatus || ""}
            onChange={(e : any) => setSelectedStatus(e.target.value)}
          >
            <option value="" label="Status" />
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {selectedStatus && (
            <button
              className="absolute right-4 top-3 text-gray-500 hover:text-red-500"
              onClick={() => setSelectedStatus("")}
            >
              ✕
            </button>
          )}
        </div>
        </div>
        {/* Main Data Table */}
        <div className="my-5 px-2">
          <Table
            data={taskManage}
            //@ts-ignore
            columns={columns}
            onEmployeeSelect={openEmployeeSelectModal}
            onRemarkChangeClick={openRemarkModal}
            itemsPerPage={pageLimit}
            pagination="manual"
            db={currentPage - 1}
            actions={(item) => (
              <div className="flex gap-2">
                <button className="h-5 w-5" onClick={() => handleView(item)}>
                  <FontAwesomeIcon icon={faEye} />
                </button>
                {checkButtonVisibility(permissions, "taskmanage", "edit") && (
                  <button
                    className="h-5 w-5 text-purple-400"
                    onClick={() => {
                      setShowTaskManageModal(true);
                      handleEdit(item);
                    }}
                  >
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                )}
                {checkButtonVisibility(permissions, "taskmanage", "delete") && (
                  <button
                    className="h-5 w-5 text-bloodred"
                    onClick={() => openDeleteModal(item)}
                  >
                    <FontAwesomeIcon icon={faTrashCan} />
                  </button>
                )}
              </div>
            )}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageLimitChange={(limit) => {
              setPageLimit(limit);
              changePage(1);
            }}
            pageLimit={pageLimit}
          />
        </div>
        {/* Modals */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
        <RemarkModal
          show={showRemarkModal}
          onClose={() => setShowRemarkModal(false)}
          onSave={handleRemark}
        />
        <TaskModal
          show={showTaskManageModal}
          onClose={() => setShowTaskManageModal(false)}
          //@ts-ignore
          onSave={handleAddTaskManage}
          name="Task"
          //@ts-ignore
          defaultValue={taskManageName?.name} defaultDesc={taskManageName?.desc} defaultPriority={taskManageName?.priority}
        />
        <EmployeeListModal
          show={showEmployeeModal}
          onClose={() => setShowEmployeeModal(false)}
          //@ts-ignore
          handleEmployee={handleEmployee}
        />
      </div>
    </RouteGuard>
  );
};
const TaskManagePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TaskManagePageContent />
    </Suspense>
  );
};

export default TaskManagePage;