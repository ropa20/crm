import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";

const View: React.FC = ({}) => {
  const item = {
    id: 1,
    name: "Jane Doe",
    mobile: "6777667788",
    email: "jane.doe@gmail.com",
    office: "Bihar",
    time: "5 pm",
    action: "Spam",
  };

  return (
    <div className="mt-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
      {/* Header with Edit Button */}
      <div className="flex justify-between items-center mb-6 float-right">
        <button className="text-blue-500 hover:text-blue-700">
          <FontAwesomeIcon icon={faEdit} className="mr-2" />
          Edit
        </button>
      </div>

      {/* Details Section */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        <div className="flex flex-col my-2">
          <label className="text-gray-400 font-medium my-2">Name</label>
          <p className="text-deepblue">{item.name}</p>
        </div>
        <div className="flex flex-col my-2">
          <label className="text-gray-400 font-medium my-2">Email</label>
          <p className="text-deepblue">{item.email}</p>
        </div>
        <div className="flex flex-col my-2">
          <label className="text-gray-400 font-medium my-2">Mobile</label>
          <p className="text-deepblue">{item.mobile}</p>
        </div>
        <div className="flex flex-col my-2">
          <label className="text-gray-400 font-medium my-2">Action taken</label>
          <p className="text-parrotgreen">Contacted</p>
        </div>
      </div>
    </div>
  );
};

export default View;
