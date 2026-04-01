"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { faPhone, faTimes } from "@fortawesome/free-solid-svg-icons";

interface CallModalProps {
  show: boolean;
  onClose: () => void;
  onCall: (number: string) => void;
  contact: any;
}

const CallModal: React.FC<CallModalProps> = ({
  show,
  onClose,
  onCall,
  contact,
}) => {
  if (!show) return null;

  // Support both old and new phone structures
  let numbers: string[] = [];

  if (Array.isArray(contact?.phoneNumbers)) {
    numbers = contact.phoneNumbers
      .map((p: any) => (typeof p === "string" ? p : p?.number))
      .filter(Boolean);
  }

  // fallback for old data
  if (!numbers.length && contact?.phoneNumber) {
    numbers = [contact.phoneNumber];
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg md:p-6 p-4 w-72">
        <div className="flex justify-between">
          <h2 className="text-lg font-semibold text-center mb-4">
            Call {contact?.name} ?
          </h2>
          <div className="flex justify-center">
            <button
              className="bg-red-500 text-white w-5 h-5 rounded-lg"
              onClick={onClose}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
        </div>

        {/* Phone Numbers */}
        <div className="flex flex-col gap-2 mb-4">
          {numbers.length === 0 ? (
            <div className="text-center text-gray-400 text-sm">
              No phone number
            </div>
          ) : (
            numbers.map((num, index) => (
              <button
                key={index}
                className="flex items-center justify-between bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg transition"
                onClick={() => onCall(num)}
              >
                <span className="text-sm font-medium">{num}</span>
                <FontAwesomeIcon icon={faPhone} className="text-green-600" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CallModal;
