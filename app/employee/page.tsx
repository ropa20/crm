"use client";
import { useEffect, useState } from "react";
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
import { access } from "fs";
import { useEmployeeContext } from "../contexts/employeeContext";

const columns = [
  { header: "Name", accessor: "basicField.name" },
  { header: "Role", accessor: "basicField.jobRole" },
  {header:"status", accessor:"basicField.status"},
  { header: "Mobile", accessor: "basicField.phoneNumber" },
  { header: "Email", accessor: "basicField.email" },
  { header: "Gender", accessor: "basicField.gender" },
];

const options = [
  { value: "BIHAR", label: "BIHAR" },
  { value: "DEHRADUN", label: "DEHRADUN" },
];

const EmployeePage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId } = useEmployeeContext();

  const [employees, setEmployees] = useState<any[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>("BIHAR"); // Default tab

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get("api/employees");
        // Exclude current employee by employeeId
        const filtered = response.data.filter(
          (employee: any) => employee?._id !== employeeId
        );
        setEmployees(filtered);

        // Apply tab filtering logic
        const finalFilteredEmployees = filterEmployeesByTab(filtered, activeTab);

        // Do something with finalFilteredEmployees if needed
        setLoading(false);
      } catch (error: any) {
        setError(error.message);
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [employeeId, activeTab]); 

  useEffect(() => {
    filterEmployeesByTab(employees, activeTab); // Filter on tab change
  }, [activeTab, employees]);

  useEffect(() => {
    handleSearch(searchQuery); // Filter based on search query
  }, [searchQuery, activeTab, employees]);

  const filterEmployeesByTab = (allEmployees: any[], location: string) => {
    const filtered = allEmployees.filter(
      (employee) => employee?.basicField?.jobLocation === location
    );
    setFilteredEmployees(filtered);
  };

  const handleSearch = (query: string) => {
    const lowercasedQuery = query.toLowerCase();
    const filtered = employees
      .filter((employee) => employee?.basicField?.jobLocation === activeTab)
      .filter(
        (employee) =>
          employee.basicField.name.toLowerCase().includes(lowercasedQuery) ||
          employee.basicField.phoneNumber.includes(lowercasedQuery) ||
          employee.basicField.email.toLowerCase().includes(lowercasedQuery)
      );
    setFilteredEmployees(filtered);
  };

  const handleView = (item: any) => {
    setSelectedItem(item);
    router.push(`/employee/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/employees?id=${selectedItem._id}`);
        setEmployees(employees.filter((emp) => emp._id !== selectedItem._id));
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting employee:", error);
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
      {checkButtonVisibility(permissions, "employee", "delete") && (
        <button
          className="h-4 w-4 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
      {console.log(checkButtonVisibility(permissions, "employee", "delete"), permissions)
      }
    </>
  );

  if (loading) {
    return <div>Loading employees...</div>;
  }

  return (
    <RouteGuard requiredPermission="employee">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue">Employees</div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "employee", "add") && (
              <Link
                href={`/employee/add`}
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Employee
              </Link>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="mt-6 px-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, or email"
            className="w-full md:w-1/2 p-2 border border-gray-300 rounded-md focus:ring focus:ring-deepblue focus:outline-none"
          />
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 mt-10 px-4 md:gap-5">
          {options.map((location) => (
            <div
              key={location.value}
              onClick={() => setActiveTab(location.value)}
              className={`cursor-pointer px-2 py-1 md:px-3 md:pr-6 md:py-3 rounded-lg shadow-md transition-colors duration-200 ${
                activeTab === location.value
                  ? "bg-gradient-to-r from-green-900 to-parrotgreen text-white hover:bg-gradient-to-r hover:from-green-700 hover:to-parrotgreen"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
              }`}
            >
              <div className="flex items-center justify-start gap-2">
                {/* Icon */}
                <div className="flex items-center justify-center w-6 h-6 bg-white rounded-full p-1">
                  <FontAwesomeIcon icon={faHome} className="text-green-800" />
                </div>

                {/* Tab Label */}
                <div className="lg:text-sm text-[10px] font-semibold text-center">
                  {location.value}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="my-8 px-2">
          <Table
            data={filteredEmployees}
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>

        {/* Delete Modal */}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

export default EmployeePage;
