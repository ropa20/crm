import React from "react";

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

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-4 sm:p-6 w-full sm:w-96 max-w-xs sm:max-w-md shadow-lg">
        <h2 className="text-lg font-semibold text-center mb-6 text-gray-800">
          Change status to:
        </h2>
        <div className="grid grid-cols-1 gap-4 mb-6">
          <button
            className="w-full py-2 px-4 rounded-lg bg-green-500 text-green-900 text-lg font-medium hover:bg-green-900 hover:text-white focus:outline-none focus:ring-2 focus:ring-green-300 transition-all duration-200"
            onClick={() => onStatusChange("INTERESTED")}
          >
            INTERESTED
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-red-500 text-red-900 text-lg font-medium hover:bg-red-900 hover:text-white focus:outline-none focus:ring-2 focus:ring-yellow-300 transition-all duration-200"
            onClick={() => onStatusChange("NOT INTERESTED")}
          >
            NOT INTERESTED
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-orange-600 text-orange-900 text-lg font-medium hover:bg-orange-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-300 transition-all duration-200"
            onClick={() => onStatusChange("DNP")}
          >
            DNP
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-red-200 text-bloodred text-lg font-medium hover:bg-red-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-300 transition-all duration-200"
            onClick={() => onStatusChange("FOLLOW UP")}
          >
            FOLLOW UP
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-blue-400 text-deepblue text-lg font-medium hover:bg-blue-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-gray-300 transition-all duration-200"
            onClick={() => onStatusChange("SWITCH OFF")}
          >
            SWITCH OFF
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-purple-400 text-purple-700 text-lg font-medium hover:bg-purple-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-purple-300 transition-all duration-200"
            onClick={() => onStatusChange("CALL DISCONNECTED")}
          >
            CALL DISCONNECTED
          </button>
          <button
            className="w-full py-2 px-4 rounded-lg bg-teal-500 text-teal-800 text-lg font-medium hover:bg-teal-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-teal-300 transition-all duration-200"
            onClick={() => onStatusChange("OTHERS")}
          >
            OTHERS
          </button>
        </div>
        <div className="flex justify-between">
          <button
            className="w-full py-2 px-4 rounded-lg bg-gray-300 text-gray-700 text-lg font-medium hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 transition-all duration-200"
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
