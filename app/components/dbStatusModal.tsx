import React, { useState, useEffect } from "react";

interface StatusModalProps {
  show: boolean;
  onClose: () => void;
  onStatusChange: (item: string) => void;
  onTransferClient?: (item: any) => void;
}

const DbStatusModal: React.FC<StatusModalProps> = ({
  show,
  onClose,
  onStatusChange,
  onTransferClient
}) => {
  if (!show) return null;

  const [employees, setEmployees] = useState<any[]>([]);
  const [isTransferClientOpen, setIsTransferClientOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await fetch("/api/employees");
        if (!response.ok) throw new Error(`Error: ${response.statusText}`);

        const contentType = response.headers.get("Content-Type");
        if (contentType && contentType.includes("application/json")) {
          const data = await response.json();
          setEmployees(data);
        } else {
          throw new Error("Expected JSON response, but received non-JSON content.");
        }
      } catch (error: any) {
        setError(error.message || "Error fetching employees");
        console.error("Error fetching employees:", error);
      }
    };

    if (show) fetchEmployees();
  }, [show]);

  const handleTransferClient = () => {
    setIsTransferClientOpen(true);
  };

  const handleEmployeeSelect = (employeeId: string) => {
    setSelectedEmployee(employeeId);
    setIsTransferClientOpen(false);
    const selectedEmployee = employees.find(
      (emp) => emp._id === employeeId
    );
    onStatusChange(
      `Transferred to ${selectedEmployee?.basicField.name || "Unknown Employee"}`
    );
    const payload={
      id: selectedEmployee._id,
      name: selectedEmployee?.basicField.name,
    }
    if (onTransferClient)
      onTransferClient(payload)
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-md p-3 w-72 max-w-xs shadow-lg h-auto max-h-[70vh] overflow-y-auto flex flex-col">
        {!isTransferClientOpen && <>
        <h2 className="text-base font-semibold text-center mb-2 text-gray-800">
          Change Status
        </h2>
        <div className="grid grid-cols-1 gap-2 mb-4 flex-1">
          <button
            className="w-full py-2 rounded-md bg-green-500 text-white text-sm font-medium hover:bg-green-600"
            onClick={() => onStatusChange("INTERESTED")}
          >
            INTERESTED
          </button>
          <button
            className="w-full py-2 rounded-md bg-red-500 text-white text-sm font-medium hover:bg-red-600"
            onClick={() => onStatusChange("NOT INTERESTED")}
          >
            NOT INTERESTED
          </button>
          <button
            className="w-full py-2 rounded-md bg-orange-600 text-white text-sm font-medium hover:bg-orange-700"
            onClick={() => onStatusChange("DNP")}
          >
            DNP
          </button>
          <button
            className="w-full py-2 rounded-md bg-blue-500 text-white text-sm font-medium hover:bg-blue-600"
            onClick={() => onStatusChange("FOLLOW UP")}
          >
            FOLLOW UP
          </button>
          <button
            className="w-full py-2 rounded-md bg-yellow-500 text-white text-sm font-medium hover:bg-yellow-600"
            onClick={() => onStatusChange("SWITCH OFF")}
          >
            SWITCH OFF
          </button>
          <button
            className="w-full py-2 rounded-md bg-orange-400 text-orange-700 text-sm font-medium hover:bg-orange-500 hover:text-white"
            onClick={() => onStatusChange("WRONG NUMBER")}
          >
            WRONG NUMBER
          </button>
          <button
            className="w-full py-2 rounded-md bg-purple-400 text-purple-700 text-sm font-medium hover:bg-purple-500 hover:text-white"
            onClick={() => onStatusChange("CALL DISCONNECTED")}
          >
            CALL DISCONNECTED
          </button>
          <button
            className="w-full py-2 rounded-md bg-teal-500 text-teal-800 text-sm font-medium hover:bg-teal-600 hover:text-white"
            onClick={() => onStatusChange("OTHERS")}
          >
            OTHERS
          </button>
          <button
            className="w-full py-2 rounded-md bg-parrotgreen text-white text-sm font-medium hover:bg-teal-600"
            onClick={handleTransferClient}
          >
            TRANSFER CLIENT
          </button>
        </div>
        </>}
        
        {isTransferClientOpen && (
          <div className="relative mt-3">
            <h2 className="text-base font-semibold text-center mb-2 text-gray-800">
              Transfer to :
            </h2>
            <select
              className="w-full py-2 rounded-md bg-gray-100 text-gray-700 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={selectedEmployee || ""}
              onChange={(e) => handleEmployeeSelect(e.target.value)}
            >
              <option value="" disabled>
                Select an employee
              </option>
              {employees.map((employee) => (
                <option key={employee._id} value={employee._id}>
                  {employee.basicField.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {error && (
          <div className="text-red-500 text-center mt-2 text-xs">
            <p>{error}</p>
          </div>
        )}
        <button
          className="w-full py-2 mt-4 rounded-md bg-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-400"
          onClick={onClose}
        >
          CANCEL
        </button>
      </div>
    </div>
  );
};

export default DbStatusModal;
