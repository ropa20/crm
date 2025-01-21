"use client";
import { useEffect, useState } from "react";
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
import DatabaseModal from "../components/createdatabaseModal";
import TaskModal from "../components/createTaskModal";

interface TaskManageItem {
  _id: string;
  name: string;
  createdAt: string;
  employee?: {
    id: string;
    name?: string;
  };
}

const TaskManagePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // State Variables
  const [taskManage, setTaskManage] = useState<TaskManageItem[]>([]);
  const [taskManageName, setTaskManageName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTaskManageModal, setShowTaskManageModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);

  const [interestedFollowClients, setInterestedFollowClients] = useState<any[]>([]);
  const [showInterestedClients, setShowInterestedClients] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [counts, setCounts] = useState({
    interested: 0,
    followUp: 0,
    transfer: 0,
  });
  
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isEditing, setIsEditing] = useState(false)
  const [employees, setEmployees] = useState<any[]>([]); // Initialize as an array
  const [initialData, setInitialData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchEmployees();
  }, []);
  const fetchEmployees = async () => {
    setLoading(true); // Set loading true when fetching employees
    try {
      const response = await axios.get(`/api/employees`);
      let employeesData = response.data || [];

      // Map the data into { label, value } format
      const segmentedData = employeesData.map((employee: any) => ({
        label: employee.basicField.name,
        value: employee._id,
      }));

      setEmployees(segmentedData);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false); // Set loading to false after employee data is fetched
    }
  };
  const columns = [
    {
      label: "Name",
      name: "name",
      type: "text",
      placeholder: "Name",
    },
    {
      label: "Email",
      name: "email",
      type: "text",
      placeholder: "Email",
    },
    {
      label: "Mobile",
      name: "phoneNumber",
      type: "text",
      placeholder: "Mobile",
    },
    {
      label: "State",
      name: "state",
      type: "text",
      placeholder: "State",
    },
    {
      label: "Status",
      name: "status",
      type: "select",
      options: [
        { label: "INTERESTED", value: "INTERESTED" },
        { label: "NOT INTERESTED", value: "NOT INTERESTED" },
        { label: "DNP", value: "DNP" },
        { label: "FOLLOW UP", value: "FOLLOW UP" },
        { label: "SWITCH OFF", value: "SWITCH OFF" },
        { label: "CALL DISCONNECTED", value: "CALL DISCONNECTED" },
        { label: "OTHERS", value: "OTHERS" },
      ],
    },
    {
      label: "Looking for",
      name: "course",
      type: "select",
      options: [
        { label: "UG", value: "UG" },
        { label: "PG", value: "PG" },
      ],
    },
    {
      label: "Remark",
      name: "remark",
      type: "textarea",
      placeholder: "Remark",
    },
    {
      label: "Transfer to",
      name: "transferTo.id",
      type: "select",
      options: employees, // Ensure `employees` is an array
    },
  ];
  // Fetch taskManage
  const fetchTaskManage = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/taskManage");
      setTaskManage(response.data);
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
        const response = await axios.get(`/api/taskManage?id=${id}`);
        setTaskManageName(response.data);
      } catch (err) {
        setError("Failed to load taskManage.");
      } finally {
        setLoading(false);
      }
  };
  // Assign employee to a taskManage item
  const handleEmployee = async (id: string, name: string, permissions: []) => {
    console.log(id, name, permissions);
    
    if (selectedItem) {
      const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000); // Convert to IST
      const payload = {
        ...selectedItem,
        employee: { id, name, permissions, assignedAt: istDate },
      };
      try {
        const response = await axios.put(`/api/taskManage?id=${selectedItem._id}`, payload);
        if (response.status === 200) {
          fetchTaskManage();
          setShowEmployeeModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  // Handle actions
  const handleView = (item: any) => router.push(`/taskManage/${item._id}`);
  const handleEdit = (item: any) => {fetchTaskManageId(item._id)};
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/taskManage?id=${selectedItem._id}`);
        setTaskManage((prev) => prev.filter((db) => db._id !== selectedItem._id));
        setShowDeleteModal(false);
        fetchTaskManage();
      } catch (error) {
        console.error("Error deleting taskManage:", error);
        setError("Failed to delete taskManage.");
      }
    }
  };
  const handleAddTaskManage = async (name: string) => {
    try {
      //@ts-ignore
      if (taskManageName?._id) {
        // Update existing taskManage
        //@ts-ignore
        await axios.put(`/api/taskManage?id=${taskManageName?._id}`, { name });
      } else {
        // Create new taskManage
        await axios.post("/api/taskManage", { name });
      }
  
      // Refresh the taskManage list after the operation
      fetchTaskManage();
      setShowTaskManageModal(false);
    } catch (error) {
      console.error("Error saving taskManage:", error);
      //@ts-ignore
      setError(`Failed to ${taskManageName?._id ? "update" : "add"} taskManage.`);
    }
  };
  // Search debounce
  const handleSearch = (query: string) => {    
    setSearchQuery(query);
    if (debounceTimeout) clearTimeout(debounceTimeout);
    const timeoutId = setTimeout(() => {
    }, 500);
    setDebounceTimeout(timeoutId);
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
 
  // Conditional rendering
  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="taskManage">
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

        {/* Main Data Table */}
        <div className="my-5 px-2">
          <Table
            data={taskManage}
            //@ts-ignore
            columns={columns}
            onEmployeeSelect={openEmployeeSelectModal}
            actions={(item) => (
              <div className="flex gap-2">
                <button className="h-5 w-5" onClick={() => handleView(item)}>
                  <FontAwesomeIcon icon={faEye} />
                </button>
                {checkButtonVisibility(permissions, "taskManage", "edit") && (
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
                {checkButtonVisibility(permissions, "taskManage", "delete") && (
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
        </div>
        {/* Modals */}
        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={handleDelete}
        />
        <TaskModal
          show={showTaskManageModal}
          onClose={() => setShowTaskManageModal(false)}
          onSave={handleAddTaskManage}
          name="TaskManage"
          //@ts-ignore
          defaultValue={taskManageName?.name}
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
export default TaskManagePage;