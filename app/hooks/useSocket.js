import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_SERVER_URL = "http://localhost:4000"; // Backend server URL

export const useSocket = (employeeId) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const newSocket = io(SOCKET_SERVER_URL);
    setSocket(newSocket);

    // Join room for the employee
    if (employeeId) {
      newSocket.emit("joinRoom", employeeId);
    }

    // Handle new task notifications
    newSocket.on("newTask", (task) => {
      setNotifications((prev) => [...prev, task]); // Append new task
    });

    return () => {
      newSocket.disconnect();
    };
  }, [employeeId]);

  return { socket, notifications };
};
