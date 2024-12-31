import React, { useState, useEffect } from "react";

interface StatusModalProps {
  show: boolean;
  onClose: () => void;
  onStatusChange: (item: string) => void;
}

const DbStatusModal: React.FC<StatusModalProps> = ({
  show,
  onClose,
  onStatusChange,
}) => {
  if (!show) return null;

  // State to hold employees data and dropdown visibility
  const [employees, setEmployees] = useState<any[]>([]); 
  const [isTransferClientOpen, setIsTransferClientOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null); // State to hold error messages

  // Fetch employees from API when modal is shown
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await fetch("/api/employees");  
        if (!response.ok) {
          // Check for a non-200 response status
          throw new Error(`Error: ${response.statusText}`);
        }

        const contentType = response.headers.get("Content-Type");
        if (contentType && contentType.includes("application/json")) {
          const data = await response.json(); // Assuming the response contains a list of employee objects
          setEmployees(data);
        } else {
          throw new Error("Expected JSON response, but received non-JSON content.");
        }
      } catch (error: any) {
        // If an error occurs, set the error state
        setError(error.message || "Error fetching employees");
        console.error("Error fetching employees:", error);
      }
    };

    if (show) {
      fetchEmployees();
    }
  }, [show]);

  const handleTransferClient = () => {
    setIsTransferClientOpen(true); // Show the employee dropdown
  };

  const handleEmployeeSelect = (employeeId: string) => {
    setSelectedEmployee(employeeId); // Set the selected employee ID
    setIsTransferClientOpen(false); // Close the dropdown after selection
    const selectedEmployee = employees.find(emp => emp._id === employeeId);
    onStatusChange(`Transferred to ${selectedEmployee?.basicField.name || "Unknown Employee"}`); // Using 'name' property
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white rounded-lg p-4 sm:p-6 w-full sm:w-96 max-w-md shadow-lg h-auto sm:h-auto max-h-[80vh] overflow-y-auto flex flex-col transition-all duration-300 ease-in-out sm:max-w-[90%]">
      <h2 className="text-lg font-semibold text-center mb-4 text-gray-800">
        Change status to:
      </h2>
      <div className="grid grid-cols-1 gap-4 mb-6 flex-1">
        {/* Action Buttons with responsive sizing */}
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-green-500 text-white text-sm sm:text-lg font-medium hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-300 transition-all duration-200 ease-in-out"
          onClick={() => onStatusChange("INTERESTED")}
        >
          INTERESTED
        </button>
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-red-500 text-white text-sm sm:text-lg font-medium hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-300 transition-all duration-200 ease-in-out"
          onClick={() => onStatusChange("NOT INTERESTED")}
        >
          NOT INTERESTED
        </button>
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-orange-600 text-white text-sm sm:text-lg font-medium hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-300 transition-all duration-200 ease-in-out"
          onClick={() => onStatusChange("DNP")}
        >
          DNP
        </button>
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-blue-500 text-white text-sm sm:text-lg font-medium hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all duration-200 ease-in-out"
          onClick={() => onStatusChange("FOLLOW UP")}
        >
          FOLLOW UP
        </button>
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-yellow-500 text-white text-sm sm:text-lg font-medium hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-300 transition-all duration-200 ease-in-out"
          onClick={() => onStatusChange("SWITCH OFF")}
        >
          SWITCH OFF
        </button>
  
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-purple-400 text-purple-700 text-sm sm:text-lg font-medium hover:bg-purple-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-300 transition-all duration-200"
          onClick={() => onStatusChange("CALL DISCONNECTED")}
        >
          CALL DISCONNECTED
        </button>

        <button
            className="w-full py-2 sm:px-3 px-4 sm:px-5 rounded-lg bg-teal-500 text-teal-800 text-sm sm:text-lg font-medium hover:bg-teal-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-teal-300 transition-all duration-200"
            onClick={() => onStatusChange("OTHERS")}
          >
            OTHERS
          </button>
        
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-teal-500 text-white text-sm sm:text-lg font-medium hover:bg-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-300 transition-all duration-200 ease-in-out"
          onClick={handleTransferClient}
        >
          TRANSFER CLIENT
        </button>
      </div>
      {isTransferClientOpen && (
        <div className="relative mt-4">
          <select
            className="w-full py-2 sm:py-3 px-4 sm:px-5 text-sm sm:text-sm rounded-lg bg-gray-100 text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 hover:bg-gray-200 transition-all duration-200 ease-in-out"
            value={selectedEmployee || ""}
            onChange={(e) => handleEmployeeSelect(e.target.value)}
          >
            <option value="" disabled>Select an employee</option>
            {employees.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.basicField.name} {/* Display employee name */}
              </option>
            ))}
          </select>
        </div>
      )}
  
      {/* Error Message Display */}
      {error && (
        <div className="text-red-500 text-center mt-4">
          <p>{error}</p>
        </div>
      )}
 
      <div className="mt-auto">
        <button
          className="w-full py-2 sm:py-3 px-4 sm:px-5 rounded-lg bg-gray-300 text-gray-700 text-sm sm:text-lg font-medium hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-all duration-200 ease-in-out"
          onClick={onClose}
        >
          CANCEL
        </button>
      </div>
    </div>
  </div>
  
  
  
  
);
};

export default DbStatusModal;
