import Link from "next/link";
import React from "react";

type Task = {
  id: string;
  name: string;
  desc: string;
};

type NotificationProps = {
  message: string;
  tasks: Task[];
  onClose: () => void;
  markTasksAsSeen: () => void;
};

const Notification = ({ message, tasks, onClose, markTasksAsSeen }: NotificationProps) => {
  const handleClose = () => {
    markTasksAsSeen();
    onClose();
  };

  return (
    <div
      className="fixed top-0 left-1/2 transform -translate-x-1/2 mt-5 p-4 text-white rounded-xl shadow-lg w-11/12 max-w-lg z-50 bg-gradient-to-r from-green-900 to-parrotgreen"
      role="alert"
      aria-label="Task Notifications"
    >
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">{message}</h3>
        <button
          onClick={handleClose}
          className="ml-2 text-sm text-white bg-red-500 hover:bg-red-700 rounded-full px-3 py-1 transition duration-200"
          aria-label="Close notifications"
        >
          ✕
        </button>
      </div>

      {/* Task List */}
      <div className="mt-3">
        {tasks.map((task, index) => (
          <Link
            href={`/mytask`}
            key={`task-${index}`} // Fallback for unique keys if 'id' is unreliable
            className="block bg-white text-gray-800 rounded-lg p-3 mb-2 shadow-sm hover:shadow-md transition duration-200"
          >
            <h4 className="font-semibold text-base">{task.name}</h4>
            <p className="text-sm">{task.desc}</p>
          </Link>
        ))}
      </div>

      {/* Footer Section */}
      <div className="mt-4 flex justify-end">
        <button
          onClick={handleClose}
          className="text-sm bg-deepblue text-white rounded-lg px-4 py-2 transition duration-200"
          aria-label="Mark tasks as seen and close"
        >
          Mark All as Seen
        </button>
      </div>
    </div>
  );
};

export default Notification;
