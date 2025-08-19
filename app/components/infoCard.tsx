import { faBell } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { usePathname } from "next/navigation";
import React from "react";

interface EmployeeInfoProps {
  name: string;
  email: string;
  role: string;
  tasksAssigned: number;
  reminderCount?: number;
  onClickReminder?: any;
  onClickTask: any;
}

const InfoCard: React.FC<EmployeeInfoProps> = ({
  name,
  email,
  role,
  tasksAssigned,
  reminderCount = 0,
  onClickReminder,
  onClickTask,
}) => {
  const pathname = usePathname();
  const bellColor = pathname.includes("reminder") ? "text-parrotgreen" : "text-deepblue";

  return (
    <div className="flex absolute lg:mt-2 mt-1 right-4 bg-transparent w-50 gap-5">
      <div className="hidden sm:flex items-center space-x-2">
        {/* Profile Icon */}
        <div className="bg-deepblue text-white rounded-full h-10 w-10 flex items-center justify-center text-[10px] font-bold overflow-hidden">
          <img src="/profilepic.png" alt="Profile" className="h-full w-full object-cover" />
        </div>
        {/* Employee Details */}
        <div>
          <h2 className="text-sm font-semibold text-gray-800">{name}</h2>
          <p className="text-[10px] text-gray-500">{email}</p>
        </div>
      </div>

      {/* Task Info */}
      {role === "EMPLOYEE" && (
        <div className="text-center border-l px-2 flex gap-2 items-center">
          <div className="cursor-pointer" onClick={() => onClickTask()}>
            <p className="text-[10px] text-gray-500">Pending Tasks</p>
            <p className="text-sm md:text-lg font-bold text-deepblue">{tasksAssigned}</p>
          </div>

          {/* Bell Icon with Reminder Count */}
          <div className="relative border-l px-2 cursor-pointer" onClick={() => onClickReminder()}>
            <FontAwesomeIcon className={`h-6 w-6 ${bellColor}`} icon={faBell} />
            {reminderCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                {reminderCount}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default InfoCard;
