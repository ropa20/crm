"use client";

import React, { createContext, useContext, useEffect } from "react";
import { io } from "socket.io-client";
import { useNotification } from "./notificationContext";

const SocketContext = createContext({});

export const SocketProvider = ({
  children,
  employeeId,
}: {
  children: React.ReactNode;
  employeeId: string;
}) => {
  const { addNotification } = useNotification();

  useEffect(() => {
    if (employeeId) {
      const socket = io("http://localhost:3000");
      socket.emit("register", employeeId);
  
      // Listen for new task notifications
      socket.on("newTask", (data) => {
        console.log("New Task Notification:", data);
        addNotification({ id: data.taskId, message: data.message });
      });
  
      return () => {
        socket.disconnect();
      };
    }
  }, [employeeId, addNotification]);
  
  return <SocketContext.Provider value={{}}>{children}</SocketContext.Provider>;
};

export const useSocket = () => useContext(SocketContext);
