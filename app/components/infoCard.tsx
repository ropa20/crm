import React from "react";

interface EmployeeInfoProps {
  name: string;
  email: string;
  role: string;
  tasksAssigned: number;
}

const InfoCard: React.FC<EmployeeInfoProps> = ({ name, email, role, tasksAssigned }) => {
  return (
    <div className="flex absolute top-1 right-4 bg-transparent w-50 gap-5">
      <div className="flex items-center space-x-4">
        {/* Profile Icon */}
        <div className="bg-deepblue text-white rounded-full h-10 w-10 flex items-center justify-center text-sm font-bold">
          {name[0].toUpperCase()}
        </div>
        {/* Employee Details */}
        <div>
          <h2 className="text-lg font-semibold text-gray-800">{name}</h2>
          <p className="text-sm text-gray-500">{email}</p>
        </div>
      </div>
      {/* Task Info */}
      <div className="text-center border-l px-2">
        <p className="text-sm text-gray-500">Tasks Assigned</p>
        <p className="text-xl font-bold text-deepblue">{tasksAssigned}</p>
      </div>
    </div>
  );
};

export default InfoCard;
