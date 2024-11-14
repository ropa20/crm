import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { faCross, faPhone, faTimes } from "@fortawesome/free-solid-svg-icons";

interface CallModalProps {
  show: boolean;
  onClose: () => void;
  onCall: () => void;
  contact: any;
}

const CallModal: React.FC<CallModalProps> = ({
  show,
  onClose,
  onCall,
  contact,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-lg font-semibold text-center mb-4">
          Do you want to call {contact?.name} ?
          <div className="text-3xl mt-2">{contact?.phoneNumber}</div>
        </h2>
        <div className="flex justify-between">
          <button
            className="bg-bloodred text-white py-2 px-4 rounded-lg"
            onClick={onClose}
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <button
            className="bg-parrotgreen text-deepblue py-3 px-4 rounded-full"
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
