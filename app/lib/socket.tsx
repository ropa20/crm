// lib/socket.ts
import { Server } from "socket.io";

let io: Server;

export const initSocket = (server: any) => {
  if (io) return io; // Already initialized
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on("register", (employeeId) => {
      console.log(`Employee ${employeeId} registered with socket ${socket.id}`);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export { io };
