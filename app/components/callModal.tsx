import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { faCross, faPhone, faTimes } from "@fortawesome/free-solid-svg-icons";

interface CallModalProps {
  show: boolean;
  onClose: () => void;
  onCall: () => void;
  phoneNumber: string;
}

const CallModal: React.FC<CallModalProps> = ({
  show,
  onClose,
  onCall,
  phoneNumber,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-lg font-semibold text-center mb-4">
          Call this number?
          <div className="text-3xl mt-2">{phoneNumber}</div>
        </h2>
        <div className="flex justify-between">
          <button
            className="bg-indigo-900 text-white py-2 px-4 rounded-lg"
            onClick={onClose}
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <button
            className="bg-gray-200 text-gray-700 py-2 px-4 rounded-full"
            onClick={onCall}
          >
            <FontAwesomeIcon icon={faPhone} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CallModal;
