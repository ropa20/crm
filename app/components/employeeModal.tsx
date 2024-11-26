import axios from "axios";
import React, { useState, useEffect } from "react";

interface EmployeeListModalProps {
  show: boolean;
  onClose: () => void;
  handleEmployee: (param1: any, param2: any, permissions: string[]) => void;
}

const EmployeeListModal: React.FC<EmployeeListModalProps> = ({
  show,
  onClose,
  handleEmployee,
}) => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [permissions, setPermissions] = useState<{ [key: string]: boolean }>({
    view: false,
    edit: false,
    add: false,
    delete: false,
  });

  useEffect(() => {
    if (show) {
      // Simulate API call to fetch employees
      const fetchEmployees = async () => {
        try {
          const response = await axios.get("/api/employees");
          setEmployees(response.data);
          setLoading(false);
        } catch (error: any) {
          setLoading(false);
        }
      };
      fetchEmployees();
    }
  }, [show]);

  const handleCheckboxChange = (permission: string) => {
    setPermissions((prev) => ({
      ...prev,
      [permission]: !prev[permission],
    }));
  };

  const handleEmployeeSelection = (employee: any) => {
    setSelectedEmployee(employee);
    setPermissions({ view: false, edit: false, add: false, delete: false }); // Reset permissions
  };

  const handleSubmit = () => {
    if (selectedEmployee) {
      const selectedPermissions = Object.keys(permissions).filter(
        (key) => permissions[key]
      );
      handleEmployee(
        selectedEmployee._id,
        selectedEmployee.basicField.name,
        selectedPermissions
      );
      onClose();
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg">
        <h2 className="text-lg font-semibold text-center mb-4 text-gray-800">
          Select an Employee and Assign Permissions
        </h2>

        {loading ? (
          <div className="text-center text-gray-600">Loading...</div>
        ) : !selectedEmployee ? (
          <div className="max-h-80 overflow-y-auto border rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-700 mb-4">
              Choose an Employee
            </h3>
            {employees.map((employee) => (
              <button
                key={employee._id}
                className="w-full text-left py-2 px-4 hover:bg-gray-100 rounded-lg text-gray-700 font-medium focus:outline-none focus:bg-gray-200 transition-all duration-200"
                onClick={() => handleEmployeeSelection(employee)}
              >
                {employee.basicField.name} - {employee.basicField.email}
              </button>
            ))}
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-medium text-gray-700 mb-4">
              Assign Permissions to {selectedEmployee.basicField.name}
            </h3>

            <div className="mt-4">
              {["view", "edit", "add", "delete"].map((permission) => (
                <div key={permission} className="flex items-center">
                  <input
                    type="checkbox"
                    id={permission}
                    checked={permissions[permission]}
                    onChange={() => handleCheckboxChange(permission)}
                    className="mr-2"
                  />
                  <label htmlFor={permission} className="text-gray-700">
                    {permission.charAt(0).toUpperCase() + permission.slice(1)}
                  </label>
                </div>
              ))}
            </div>

            <div className="flex justify-between mt-6">
              <button
                className="w-full py-2 px-4 rounded-lg bg-gray-300 text-gray-700 font-medium hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-all duration-200"
                onClick={onClose}
              >
                Close
              </button>
              <button
                className="w-full py-2 px-4 rounded-lg bg-blue-500 text-white font-medium hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all duration-200"
                onClick={handleSubmit}
              >
                Save Permissions
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeListModal;
